/**
 * Browser E2E for Roadmap #187: the citizen's recent journal notes beside a
 * status report and a "Rapport".
 *
 * What this proves:
 * 1. Writing a plan status report: the notes panel opens beside it, its
 *    period starts at the previous report on the same plan and form, drafts
 *    are left out and the newest note is first.
 * 2. "Indsæt" puts the note into the text field last used, as plain text with
 *    date and author; a one-line field gets it on one line; it is what is saved.
 * 3. Search and a wider period; a pinned note is not lifted to the top.
 * 4. The panel can be closed and brought back, and stacks below the report
 *    on a small screen.
 * 5. A new "Rapport": the note goes into the text as a quote and is sent on
 *    save; with a template chosen the panel explains why it cannot insert.
 *
 * Saves are answered by the test itself, so nothing is written.
 * Needs the Roadmap #187 fixture (an admin; a citizen with a plan, a report
 * form, an earlier report and journal notes).
 * Env:  CO_TOKEN, CO_FIXTURE (the fixture's JSON), CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 * Run:  node tests/e2e/recent-notes.mjs (see tests/e2e/README.md)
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
const dmy = (iso) => iso.split('-').reverse().join('-')
const daysAgo = (n) => {
    const d = new Date()
    d.setDate(d.getDate() - n)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const source = (n) => `${dmy(daysAgo(n))} – ${FIXTURE.author}`

const panel = (page) => page.locator('[data-testid="recent-notes-panel"] >> visible=true').first()
const titles = async (page) => (await panel(page).locator('[data-testid="recent-note"] p.font-semibold').allInnerTexts()).map((t) => t.trim())
const noteCard = (page, title) => panel(page).locator('[data-testid="recent-note"]', { hasText: title }).first()

/** Waits for the panel's next list answer while doing something. */
async function listAfter(page, action) {
    await Promise.all([
        page.waitForResponse((r) => r.url().includes(`/citizens/${uuid}/recent-notes?`) && r.status() === 200, { timeout: TIMEOUT }),
        action(),
    ])
    await page.waitForTimeout(300)
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const problems = []

try {
    const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } })
    const page = await context.newPage()
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))

    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.evaluate((t) => { localStorage.setItem('_token', t) }, TOKEN)
    await Promise.all([
        page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
        page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
    ])
    await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })

    // --- 1. A plan status report opens with the notes beside it -------------
    console.log('Plan status report')
    await page.goto(`${BASE}/citizens/${uuid}/plans-and-goals/active`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.locator('button', { hasText: /Opret rapport|Create report/ }).first().click({ timeout: TIMEOUT })
    await page.locator('#form').first().waitFor({ timeout: TIMEOUT })
    await page.waitForTimeout(1500)
    await page.locator('#form').first().click()
    await page.locator(`#form-multiselect-option-${FIXTURE.form.uuid}`).click()
    await page.locator('#journal_note_plan').first().click()
    await page.locator(`#journal_note_plan-multiselect-option-${FIXTURE.plan}`).click()
    const sinceAnswer = page.waitForResponse((r) => r.url().includes(`/citizens/${uuid}/recent-notes/since`), { timeout: TIMEOUT })
    await listAfter(page, () => page.locator('#formStatusTemplate button[type="submit"]').click())
    const since = await (await sinceAnswer).json()
    await page.locator('textarea[name="textarea_2"]').waitFor({ timeout: TIMEOUT })

    check('the previous report is found', since?.data?.date === FIXTURE.last_report, JSON.stringify(since))
    check('the panel says since when', (await panel(page).locator('[data-testid="recent-notes-since"]').innerText()).includes(dmy(FIXTURE.last_report)))
    check('the period starts at the previous report', await panel(page).locator('[data-testid="recent-notes-start"]').inputValue() === FIXTURE.last_report)
    check('the period ends today', await panel(page).locator('[data-testid="recent-notes-end"]').inputValue() === daysAgo(0))
    const first = await titles(page)
    check('newest first, no draft, nothing from before the report', JSON.stringify(first) === JSON.stringify(['Gåtur', 'Tandlægebesøg']), JSON.stringify(first))
    check('each note shows date and author', (await noteCard(page, 'Gåtur').locator('[data-testid="recent-note-source"]').innerText()).trim() === source(2))
    const form = await page.locator('textarea[name="textarea_2"]').boundingBox()
    const side = await panel(page).boundingBox()
    check('the panel is beside the report', !!form && !!side && side.x > form.x + form.width - 5)
    await page.screenshot({ path: path.join(SHOT, '187-plan-report.png') })

    // --- 2. Insert into the field last used ---------------------------------
    console.log('Insert')
    await page.locator('textarea[name="textarea_2"]').click()
    await noteCard(page, 'Gåtur').locator('[data-testid="recent-note-insert"]').click()
    const quote1 = `[${source(2)}]\nGik en tur & sov godt`
    check('the note goes into the text field last used', await page.locator('textarea[name="textarea_2"]').inputValue() === quote1, JSON.stringify(await page.locator('textarea[name="textarea_2"]').inputValue()))
    check('the other text area is untouched', await page.locator('textarea[name="textarea_1"]').inputValue() === '')
    await noteCard(page, 'Tandlægebesøg').locator('[data-testid="recent-note-insert"]').click()
    const quote2 = `[${source(5)}]\nVar hos tandlægen.\nAlt fint.`
    check('a second note comes after it, with an empty line between', await page.locator('textarea[name="textarea_2"]').inputValue() === `${quote1}\n\n${quote2}`)
    await page.locator('input[name="text_field_0"]').click()
    await noteCard(page, 'Gåtur').locator('[data-testid="recent-note-insert"]').click()
    check('a one-line field gets the note on one line', await page.locator('input[name="text_field_0"]').inputValue() === `[${source(2)}] Gik en tur & sov godt`)

    // --- 3. Search and period -----------------------------------------------
    console.log('Search and period')
    await listAfter(page, () => panel(page).locator('[data-testid="recent-notes-search"]').fill('tandlæge'))
    check('search finds by text', JSON.stringify(await titles(page)) === JSON.stringify(['Tandlægebesøg']), JSON.stringify(await titles(page)))
    await listAfter(page, () => panel(page).locator('[data-testid="recent-notes-search"]').fill(''))
    await listAfter(page, () => panel(page).locator('[data-testid="recent-notes-start"]').fill(daysAgo(30)))
    const wide = await titles(page)
    check('a wider period, by date; the pinned note is not lifted', JSON.stringify(wide) === JSON.stringify(['Gåtur', 'Tandlægebesøg', 'Fastgjort gammel', 'Før rapporten']), JSON.stringify(wide))

    // --- 4. Close, bring back, small screen ---------------------------------
    console.log('Close and small screen')
    await page.locator('h3', { hasText: /Seneste notater|Recent notes/ }).locator('xpath=following-sibling::button[1]').click()
    await page.waitForTimeout(500)
    check('the panel can be closed', await page.locator('[data-testid="recent-notes-panel"] >> visible=true').count() === 0)
    await page.locator('[data-testid="recent-notes-show"]').click()
    await page.waitForTimeout(800)
    check('and brought back', await page.locator('[data-testid="recent-notes-panel"] >> visible=true').count() === 1)
    await page.setViewportSize({ width: 600, height: 900 })
    await page.waitForTimeout(800)
    const smallForm = await page.locator('textarea[name="textarea_2"]').boundingBox()
    const smallPanel = await panel(page).boundingBox()
    check('on a small screen the panel is below the report', !!smallForm && !!smallPanel && smallPanel.y > smallForm.y, JSON.stringify({ smallForm, smallPanel }))
    await page.screenshot({ path: path.join(SHOT, '187-plan-report-small.png'), fullPage: true })
    await page.setViewportSize({ width: 1600, height: 1000 })
    await page.waitForTimeout(500)

    // Saving: answered here, so nothing is written; the quote is what is sent.
    let sent = ''
    await page.route('**/api/user/field-responses', async (route) => {
        sent = route.request().postData() || ''
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { uuid: 'e2e' } }) })
    })
    await page.locator('button', { hasText: /^\s*(Gem|Save)\s*$/ }).last().click()
    await page.waitForTimeout(1500)
    check('the saved report carries the quote', sent.includes('Gik en tur & sov godt') && sent.includes(`[${source(5)}]`))
    await page.unroute('**/api/user/field-responses')

    // --- 5. A new "Rapport" --------------------------------------------------
    console.log('Rapport')
    await listAfter(page, () => page.goto(`${BASE}/reports/new?citizen_uuid=${uuid}`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }))
    await page.locator('.ck-content').first().waitFor({ timeout: TIMEOUT })
    check('the notes are beside the report', await page.locator('[data-testid="report-recent-notes"]').count() === 1)
    check('no earlier Rapport: the last 30 days', /30/.test(await panel(page).locator('[data-testid="recent-notes-since"]').innerText()))
    await page.locator('#title').fill('E2E 187 rapport')
    await noteCard(page, 'Gåtur').locator('[data-testid="recent-note-insert"]').click()
    await page.waitForTimeout(1200)
    const quoted = await page.locator('.ck-content blockquote').first().innerText().catch(() => '')
    check('the note goes into the text as a quote with date and author', quoted.includes(source(2)) && quoted.includes('Gik en tur & sov godt'), JSON.stringify(quoted))
    let reportBody = null
    await page.route('**/api/user/reports', async (route) => {
        if (route.request().method() !== 'POST') return route.continue()
        reportBody = JSON.parse(route.request().postData() || '{}')
        await route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ message: 'e2e: not saved' }) })
    })
    await page.locator('form button[type="submit"]').last().evaluate((button) => button.closest('form').requestSubmit(button))
    await page.waitForTimeout(1500)
    check('the quote is sent with the report', !!reportBody?.body && reportBody.body.includes('<blockquote>') && reportBody.body.includes('Gik en tur &amp; sov godt'), JSON.stringify(reportBody?.body ?? null))
    await page.unroute('**/api/user/reports')
    await page.screenshot({ path: path.join(SHOT, '187-rapport.png'), fullPage: true })

    await page.goto(`${BASE}/reports/new?citizen_uuid=${uuid}`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.locator('#report_template_uuid').first().waitFor({ timeout: TIMEOUT })
    await page.waitForTimeout(1500)
    await page.locator('#report_template_uuid').first().click()
    await page.locator(`#report_template_uuid-multiselect-option-${FIXTURE.template.uuid}`).click()
    await page.waitForTimeout(800)
    check('with a template the panel explains why notes wait', await panel(page).locator('[data-testid="recent-notes-notice"]').count() === 1)
    check('and offers no insert', await panel(page).locator('[data-testid="recent-note-insert"]').count() === 0)
    await page.screenshot({ path: path.join(SHOT, '187-rapport-template.png'), fullPage: true })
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
