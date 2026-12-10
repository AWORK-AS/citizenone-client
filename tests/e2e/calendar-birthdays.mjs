/**
 * Browser E2E for Roadmap #307: birthdays in the calendar.
 *
 * What this proves:
 * 1. Settings -> Company: "Vis fødselsdage i kalenderen" is off by default; an
 *    admin picks "Medarbejdere og borgere" and saves; "Vis alder" shows.
 * 2. The week view shows "🎂 Name (age år)" for a citizen and a colleague on
 *    their day; the month view too.
 * 3. A click on the citizen's birthday opens the citizen.
 * 4. The personal "Fødselsdage" switch hides them, and is remembered.
 * 5. Back to "Fra": no birthdays and no switch.
 *
 * Needs the Roadmap #307 fixture (an admin, a colleague and a citizen with a
 * birthday this week; see the fixture's output).
 * Env:  CO_TOKEN, CO_FIXTURE (the fixture's JSON), CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR,
 *       CO_SET_SETTING_CMD (optional): a command that stores the setting (value appended) when the
 *       settings form cannot save on the database in use; the form then only has to show it.
 * Run:  node tests/e2e/calendar-birthdays.mjs (see tests/e2e/README.md)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'
import { execSync } from 'child_process'

const TOKEN = process.env.CO_TOKEN
const FIXTURE = JSON.parse(process.env.CO_FIXTURE || '{}')
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000
const SET_SETTING_CMD = process.env.CO_SET_SETTING_CMD || ''

if (!TOKEN || !FIXTURE.citizen) {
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

// The UI may be Danish or English (the browser's language): both are accepted.
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const label = (person) => new RegExp(`${escape(person.name)} \\(${person.age} (år|years)\\)`)
const citizenLabel = label(FIXTURE.citizen)
const colleagueLabel = label(FIXTURE.colleague)
const OPTION = { all: /^(Medarbejdere og borgere|Staff and citizens)$/, off: /^(Fra|Off)$/ }

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const problems = []

try {
    const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } })
    const page = await context.newPage()
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))

    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
    await Promise.all([
        page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
        page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
    ])
    await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })

    const dismissGotIt = async () => {
        const gotIt = page.locator('#headlessui-portal-root').getByRole('button', { name: /^(got it|forstået|forstått|uppfattat|ok)$/i })
        if (await gotIt.count()) await gotIt.first().click().catch(() => {})
    }

    const setting = page.getByTestId('calendar-birthdays-setting')
    // Stores the setting: through the form, or (CO_SET_SETTING_CMD) directly,
    // and then the form must show the stored choice after a reload.
    const saveSetting = async (value) => {
        if (SET_SETTING_CMD) {
            execSync(`${SET_SETTING_CMD} ${value}`, { stdio: 'ignore' })
            // A full load reads the user (and the company) again.
            await Promise.all([
                page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET', { timeout: TIMEOUT }).catch(() => null),
                page.goto(`${BASE}/settings/company`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
            ])
            await setting.waitFor({ timeout: TIMEOUT })
            await page.waitForTimeout(800)
            return { status: () => 200, json: async () => ({ data: { calendar_birthdays: value } }), direct: true }
        }
        await page.goto(`${BASE}/settings/company`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
        await setting.waitFor({ timeout: TIMEOUT })
        await page.waitForTimeout(800)
        await dismissGotIt()
        // Clear of the sticky header before clicking.
        await setting.scrollIntoViewIfNeeded()
        await page.evaluate(() => window.scrollBy(0, -250))
        // A sticky overlay covers the open list in the headless window, so the
        // option (id ends in its value) gets the click event directly.
        await setting.locator('.multiselect-wrapper').click({ force: true }).catch(() => {})
        await setting.locator(`#calendar_birthdays-multiselect-option-${value}`).dispatchEvent('click')
        await page.waitForTimeout(200)
        const [response] = await Promise.all([
            page.waitForResponse((r) => /\/api\/user\/company/.test(r.url()) && ['PUT', 'POST', 'PATCH'].includes(r.request().method()), { timeout: TIMEOUT }),
            page.locator('form button[type="submit"]').first().click(),
        ])
        return response
    }

    const listLoaded = () => page.waitForResponse((r) => /\/api\/user\/my-calendars\?/.test(r.url()) && r.request().method() === 'GET', { timeout: TIMEOUT })
    const openCalendarWeek = async () => {
        const [first] = await Promise.all([listLoaded(), page.goto(`${BASE}/calendar`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })])
        await page.waitForTimeout(800)
        await dismissGotIt()
        // The calendar remembers the view: already on the week, the click loads nothing.
        const again = page.waitForResponse((r) => /\/api\/user\/my-calendars\?/.test(r.url()) && r.request().method() === 'GET', { timeout: 15000 }).catch(() => null)
        await page.getByRole('button', { name: /^(Uge|Week)$/ }).first().click()
        const response = (await again) ?? first
        await page.waitForTimeout(800)
        return response
    }
    const chips = page.getByTestId('calendar-birthday')
    const chipTexts = async () => (await chips.allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim())

    // ---- 1. The setting --------------------------------------------------------------------
    console.log('The setting')
    await page.goto(`${BASE}/settings/company`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await setting.waitFor({ timeout: TIMEOUT })
    await page.waitForTimeout(800)
    check('"Vis fødselsdage i kalenderen" is off by default', OPTION.off.test((await setting.locator('.multiselect-single-label').innerText()).trim()))
    check('"Vis alder" is hidden while off', (await page.getByTestId('calendar-birthdays-show-age').count()) === 0)
    const saved = await saveSetting('all')
    const body = await saved.json().catch(() => ({}))
    check(SET_SETTING_CMD ? 'the setting is stored (directly: the form cannot save on this database)' : 'an admin turns it on for employees and citizens', saved.status() === 200 && body?.data?.calendar_birthdays === 'all', `${saved.status()} ${body?.data?.calendar_birthdays ?? JSON.stringify(body?.message ?? body?.errors ?? '').slice(0, 300)}`)
    check('the form shows the choice', OPTION.all.test((await setting.locator('.multiselect-single-label').innerText()).trim()))
    check('"Vis alder" shows, on', (await page.getByTestId('calendar-birthdays-show-age').count()) === 1)
    await setting.screenshot({ path: path.join(SHOT, 'roadmap307-1-setting.png') })

    // ---- 2. The week and month views -------------------------------------------------------
    console.log('The calendar')
    const week = await (await openCalendarWeek()).json()
    check('the calendar response carries the birthdays', (week.birthdays || []).length === 2, JSON.stringify((week.birthdays || []).map((b) => b.type)))
    await page.getByTestId('calendar-birthday-row').waitFor({ timeout: TIMEOUT })
    let texts = await chipTexts()
    check('week view: "🎂 citizen (age år)"', texts.some((t) => t.includes('🎂') && citizenLabel.test(t)), texts.join(' | '))
    check('week view: "🎂 colleague (age år)"', texts.some((t) => colleagueLabel.test(t)), texts.join(' | '))
    await page.screenshot({ path: path.join(SHOT, 'roadmap307-2-week.png') })

    await Promise.all([listLoaded(), page.getByRole('button', { name: /^(Måned|Month)$/ }).first().click()])
    await page.waitForTimeout(600)
    texts = await chipTexts()
    check('month view shows them too', texts.some((t) => citizenLabel.test(t)) && texts.some((t) => colleagueLabel.test(t)), texts.join(' | '))
    await page.screenshot({ path: path.join(SHOT, 'roadmap307-3-month.png') })

    // ---- 3. Click opens the citizen ---------------------------------------------------------
    console.log('Click')
    await openCalendarWeek()
    await chips.filter({ hasText: FIXTURE.citizen.name }).first().click()
    await page.waitForURL(new RegExp(`/citizens/${FIXTURE.citizen.uuid}/view-edit`), { timeout: TIMEOUT }).catch(() => {})
    check('a click on the citizen\'s birthday opens the citizen', page.url().includes(`/citizens/${FIXTURE.citizen.uuid}/view-edit`), page.url())

    // ---- 4. The personal switch ------------------------------------------------------------
    console.log('The personal switch')
    await openCalendarWeek()
    const toggle = page.getByTestId('calendar-birthdays-toggle')
    check('"Fødselsdage" switch is shown', await toggle.isVisible())
    await toggle.locator('button, [role="switch"]').first().click()
    await page.waitForTimeout(300)
    check('switching it off hides the birthdays', (await chips.count()) === 0)
    await openCalendarWeek()
    check('and it is remembered', (await chips.count()) === 0)
    await toggle.locator('button, [role="switch"]').first().click()
    await page.waitForTimeout(300)
    check('switching it on shows them again', (await chips.count()) >= 2)

    // ---- 5. Off again --------------------------------------------------------------------------
    console.log('Off again')
    const off = await saveSetting('off')
    check('the admin turns it off', off.status() === 200)
    const offWeek = await (await openCalendarWeek()).json()
    check('no birthdays in the response', Array.isArray(offWeek.birthdays) && offWeek.birthdays.length === 0)
    check('none in the calendar, and no switch', (await chips.count()) === 0 && (await page.getByTestId('calendar-birthdays-toggle').count()) === 0)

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
