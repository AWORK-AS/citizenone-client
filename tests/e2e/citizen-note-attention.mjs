/**
 * Browser E2E for Roadmap #403: "Opmærksomhed" on the citizen's note.
 *
 * What this proves:
 * 1. Editing a citizen: write a note, tick "Opmærksomhed", save.
 * 2. The citizen list shows the orange sign next to the name, with the note
 *    as its tooltip.
 * 3. The profile shows the note in the orange box with the details closed.
 * 4. Unticking it: no box and no sign; the note is back inside the details.
 *
 * Needs the Roadmap #403 fixture (an admin; a citizen without a note).
 * Env:  CO_TOKEN, CO_FIXTURE (the fixture's JSON), CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 * Run:  node tests/e2e/citizen-note-attention.mjs (see tests/e2e/README.md)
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
const NOTE = 'Allergisk over for nødder (Roadmap 403 e2e)'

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

const uuid = FIXTURE.citizen.uuid

async function openEdit(page) {
    // The form fills in when the citizen arrives: wait for it before touching anything.
    await Promise.all([
        page.waitForResponse((r) => r.url().endsWith(`/api/user/citizens/${uuid}`) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
        page.goto(`${BASE}/citizens/${uuid}/edit`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
    ])
    await page.locator('[data-testid="note-attention"]').waitFor({ timeout: TIMEOUT })
    await page.waitForTimeout(1000)
}

async function save(page) {
    const [response] = await Promise.all([
        page.waitForResponse((r) => r.url().includes(`/api/user/citizens/${uuid}`) && ['POST', 'PUT'].includes(r.request().method()), { timeout: TIMEOUT }),
        // A floating panel can cover the button at this window size; submit the form itself.
        page.locator('form button[type="submit"]').last().evaluate((button) => button.closest('form').requestSubmit(button)),
    ])
    const sent = response.request().postData() || ''
    return { status: response.status(), sent }
}

/** The value a multipart body carries for a field. */
const field = (body, name) => new RegExp(`name="${name}"\\r\\n\\r\\n([^\\r\\n]*)`).exec(body)?.[1]

async function openProfile(page) {
    await page.goto(`${BASE}/citizens/${uuid}/journals`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.waitForResponse((r) => r.url().endsWith(`/api/user/citizens/${uuid}`) && r.request().method() === 'GET', { timeout: TIMEOUT }).catch(() => {})
    await page.waitForTimeout(1500)
}

async function openList(page) {
    await page.goto(`${BASE}/citizens`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    // The list has a phone layout (hidden here) and the table: use what is on screen.
    await page.locator(`text=${FIXTURE.citizen.name} >> visible=true`).first().waitFor({ timeout: TIMEOUT })
    await page.waitForTimeout(800)
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const problems = []

try {
    const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } })
    const page = await context.newPage()
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))

    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    // Details collapsed, as on a first visit.
    await page.evaluate((t) => { localStorage.setItem('_token', t); localStorage.setItem('citizenHeader.showDetails', '0') }, TOKEN)
    await Promise.all([
        page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
        page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
    ])
    await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })

    // --- 1. Write a note and mark it ---------------------------------------
    console.log('Mark the note')
    await openEdit(page)
    const box = page.locator('#note_attention')
    check('the checkbox is next to the note, unticked', await box.count() === 1 && !(await box.isChecked()))
    const editor = page.locator('[data-testid="note-attention"]').locator('xpath=ancestor::div[contains(@class,"space-y-1")][1]').locator('.ck-content')
    await editor.click()
    await page.keyboard.type(NOTE, { delay: 20 })
    // The editor hands its text to the form after a short pause.
    await page.waitForTimeout(1000)
    await page.locator('[data-testid="note-attention"]').click()
    check('a click ticks it', await box.isChecked())
    await page.screenshot({ path: path.join(SHOT, '403-form.png') })
    const first = await save(page)
    check('the save succeeds', first.status < 300, `status ${first.status}`)
    check('the save sends note_attention=true', field(first.sent, 'note_attention') === 'true', field(first.sent, 'note_attention'))
    check('the save sends the typed note', (field(first.sent, 'note') || '').includes(NOTE), field(first.sent, 'note'))

    // --- 2. The list -------------------------------------------------------
    console.log('Citizen list')
    await openList(page)
    const sign = page.locator('[data-testid="note-attention-sign"] >> visible=true').first()
    check('the list shows the sign', await sign.isVisible())
    check('its tooltip is the note as text', (await sign.getAttribute('title')) === NOTE, await sign.getAttribute('title'))
    await page.screenshot({ path: path.join(SHOT, '403-list.png') })

    // --- 3. The profile ----------------------------------------------------
    console.log('Profile')
    await openProfile(page)
    const attention = page.locator('[data-testid="note-attention-box"]')
    check('the orange box shows with the details closed', await attention.isVisible())
    check('it carries the note', (await attention.innerText()).includes(NOTE))
    check('it says what it is', /(Opmærksomhed|Attention)/.test(await attention.innerText()))
    check('it is orange', /border-l-orange-500/.test(await attention.getAttribute('class')))
    await page.screenshot({ path: path.join(SHOT, '403-profile.png') })

    // --- 4. Unmark ---------------------------------------------------------
    console.log('Unmark')
    await openEdit(page)
    check('the edit form loads it ticked', await box.isChecked())
    await page.locator('[data-testid="note-attention"]').click()
    const second = await save(page)
    check('the save sends note_attention=false', second.status < 300 && field(second.sent, 'note_attention') === 'false')
    await openList(page)
    check('the list has no sign', await page.locator('[data-testid="note-attention-sign"]').count() === 0)
    await openProfile(page)
    check('the profile has no orange box', await page.locator('[data-testid="note-attention-box"]').count() === 0)
    check('the note is not shown with the details closed', !(await page.locator('body').innerText()).includes(NOTE))
    await page.getByRole('button', { name: /(Vis detaljer|Show details)/ }).first().click()
    await page.waitForTimeout(600)
    check('the note is back inside the details', (await page.locator('body').innerText()).includes(NOTE))
    await page.screenshot({ path: path.join(SHOT, '403-unmarked.png') })
} catch (error) {
    failures++
    console.error(`  FAIL ${error.message}`)
} finally {
    await browser.close()
}

for (const problem of problems) console.error(`  page: ${problem}`)
check('no page errors', problems.length === 0)
console.log(failures ? `\n${failures} failed` : '\nall passed')
process.exit(failures ? 1 : 0)
