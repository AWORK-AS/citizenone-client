/**
 * Browser E2E for Roadmap #190: download and print the calendar for a period.
 *
 * What this proves:
 * 1. "Download / Print" sits in the calendar's header and opens on the week on screen.
 * 2. Print: a PDF (application/pdf) opens in a new tab.
 * 3. Download as PDF, Excel and calendar file: the files are what they say (%PDF, an xlsx zip,
 *    BEGIN:VCALENDAR), and the calendar file holds my events and a colleague's public one but
 *    not the colleague's private one; "Inkludér beskrivelse" adds the description.
 * 4. A PDF over more than 93 days is refused in the window, Excel takes it.
 *
 * Needs the Roadmap #190 fixture (an admin and events this week, see the fixture's output).
 * Env:  CO_TOKEN, CO_FIXTURE (the fixture's JSON), CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 * Run:  node tests/e2e/calendar-export.mjs (see tests/e2e/README.md)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const TOKEN = process.env.CO_TOKEN
const FIXTURE = JSON.parse(process.env.CO_FIXTURE || '{}')
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000

if (!TOKEN || !FIXTURE.week) {
    console.error('CO_TOKEN and CO_FIXTURE are required.')
    process.exit(1)
}
fs.mkdirSync(SHOT, { recursive: true })

let failures = 0
function check(label, condition, detail = '') {
    if (condition) {
        console.log(`  ok   ${label}`)
    } else {
        failures++
        console.error(`  FAIL ${label}${detail ? ` - ${detail}` : ''}`)
    }
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const problems = []

try {
    const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, acceptDownloads: true })
    const page = await context.newPage()
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))

    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
    await Promise.all([
        page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
        page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
    ])
    await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })

    const listLoaded = () => page.waitForResponse((r) => /\/api\/user\/my-calendars\?/.test(r.url()) && r.request().method() === 'GET', { timeout: TIMEOUT })
    await Promise.all([listLoaded(), page.goto(`${BASE}/calendar`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })])
    await page.waitForTimeout(800)
    const gotIt = page.locator('#headlessui-portal-root').getByRole('button', { name: /^(got it|forstået|forstått|uppfattat|ok)$/i })
    if (await gotIt.count()) await gotIt.first().click()

    // The week view, so the window opens on this week.
    await Promise.all([listLoaded(), page.getByRole('button', { name: 'Uge', exact: true }).first().click()])
    await page.waitForTimeout(500)

    const modal = page.getByTestId('calendar-export-modal')
    const open = async () => {
        await page.getByTestId('calendar-export-open').click()
        await modal.waitFor({ timeout: TIMEOUT })
        await page.waitForTimeout(300)
    }
    const dateOf = (id) => modal.locator(`#${id}`).evaluate((el) => {
        const d = el._flatpickr?.selectedDates?.[0]
        const pad = (n) => String(n).padStart(2, '0')
        return d ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : ''
    })
    const setDate = (id, value) => modal.locator(`#${id}`).evaluate((el, v) => el._flatpickr.setDate(new Date(v), true), value)
    const exportResponse = () => page.waitForResponse((r) => /\/api\/user\/my-calendars\/export\/period\?/.test(r.url()), { timeout: TIMEOUT })
    const download = async () => {
        const [file, response] = await Promise.all([page.waitForEvent('download', { timeout: TIMEOUT }), exportResponse(), modal.getByTestId('calendar-export-download').click()])
        const bytes = fs.readFileSync(await file.path())
        return { name: file.suggestedFilename(), bytes, response }
    }

    // ---- 1. The button and the period ----------------------------------------------------
    console.log('The window')
    check('"Download / Print" is in the header', (await page.getByTestId('calendar-export-open').innerText()).includes('Download / Print'))
    await open()
    const period = [await dateOf('export_start_date'), await dateOf('export_end_date')]
    check('it opens on the week on screen', period.join() === FIXTURE.week.join(), `${period} vs ${FIXTURE.week}`)
    check('with no filters on: "all events you can see"', (await modal.getByTestId('calendar-export-filters').innerText()).includes('Alle aftaler'))
    check('PDF is chosen, Print is offered', await modal.getByTestId('calendar-export-format-pdf').isChecked() && await modal.getByTestId('calendar-export-print').isVisible())
    await page.screenshot({ path: path.join(SHOT, 'roadmap190-1-window.png') })

    // ---- 2. Print --------------------------------------------------------------------------
    console.log('Print')
    const [popup, printResponse] = await Promise.all([
        context.waitForEvent('page', { timeout: TIMEOUT }),
        exportResponse(),
        modal.getByTestId('calendar-export-print').click(),
    ])
    const printUrl = new URL(printResponse.url())
    check('the PDF comes back as application/pdf', printResponse.status() === 200 && printResponse.headers()['content-type'] === 'application/pdf',
        `${printResponse.status()} ${printResponse.headers()['content-type']}`)
    check('for the week, with the calendar\'s department filter',
        printUrl.searchParams.get('start_date') === FIXTURE.week[0] && printUrl.searchParams.get('end_date') === FIXTURE.week[1]
        && printUrl.searchParams.get('format') === 'pdf' && printUrl.searchParams.has('department'), printUrl.search)
    await popup.waitForURL(/^blob:/, { timeout: TIMEOUT }).catch(() => {})
    check('it opens in a new tab', popup.url().startsWith('blob:'), popup.url())
    await popup.close()

    // ---- 3. Downloads ---------------------------------------------------------------------
    console.log('Download')
    await open()
    const pdf = await download()
    check('PDF: a .pdf file that is a PDF', pdf.name.endsWith('.pdf') && pdf.bytes.subarray(0, 4).toString() === '%PDF', pdf.name)

    await open()
    await modal.getByTestId('calendar-export-format-xlsx').check()
    check('Excel and .ics have no Print button', (await modal.getByTestId('calendar-export-print').count()) === 0)
    const xlsx = await download()
    check('Excel: an .xlsx file (a zip)', xlsx.name.endsWith('.xlsx') && xlsx.bytes.subarray(0, 2).toString() === 'PK'
        && xlsx.response.headers()['content-type'].includes('spreadsheetml'), xlsx.name)

    await open()
    await modal.getByTestId('calendar-export-format-ics').check()
    await modal.getByTestId('calendar-export-description').check()
    const ics = await download()
    const text = ics.bytes.toString('utf8')
    check('calendar file: an .ics file', ics.name.endsWith('.ics') && text.startsWith('BEGIN:VCALENDAR'), ics.name)
    check('with my events and the colleague\'s public one', [FIXTURE.own, FIXTURE.allDay, FIXTURE.public].every((title) => text.includes(`SUMMARY:${title}`)))
    check('but not the colleague\'s private event', !text.includes(FIXTURE.private))
    check('"Inkludér beskrivelse" adds the description', text.includes('DESCRIPTION:Husk nøgle'))

    // ---- 4. The limit ---------------------------------------------------------------------
    console.log('The limit')
    await open()
    // The window keeps the last format chosen (.ics above), so PDF is picked again.
    await modal.getByTestId('calendar-export-format-pdf').check()
    await setDate('export_start_date', '2026-01-01')
    await page.waitForTimeout(300)
    check('a PDF over more than 93 days is refused', (await modal.getByTestId('calendar-export-period-error').innerText()).includes('93')
        && await modal.getByTestId('calendar-export-download').isDisabled())
    await page.screenshot({ path: path.join(SHOT, 'roadmap190-2-limit.png') })
    await modal.getByTestId('calendar-export-format-xlsx').check()
    await page.waitForTimeout(200)
    check('Excel takes up to a year', (await modal.getByTestId('calendar-export-period-error').count()) === 0
        && await modal.getByTestId('calendar-export-download').isEnabled())

    check('no page errors', problems.length === 0, problems.join(' | '))
    await context.close()
} catch (error) {
    failures++
    console.error('  FAIL', error.message)
} finally {
    await browser.close()
}

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed')
process.exit(failures ? 1 : 0)
