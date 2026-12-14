/**
 * Browser E2E for Roadmap #172: attach files from the citizen's documents.
 *
 * What this proves:
 * 1. Journal note: the attach button offers "Fra computer" (opens the file
 *    chooser, as before) and "Fra borgerens dokumenter".
 * 2. The picker shows the citizen's documents and folders, not archived ones;
 *    a folder opens; the search finds a file in a folder; several files are
 *    ticked and attached with one request each, sending citizen_file_uuid and
 *    never a file.
 * 3. The note gets a link per attached file; a file that fails is named in an
 *    error, and the others are still attached.
 * 4. Incident: the same, from the description's attach button.
 * 5. Use of force: a report missing its form takes one document.
 *
 * The attach requests are answered by the test (page.route): the dev file disk
 * is a real remote drive, and the copying itself is covered by the backend's
 * AttachFromCitizenDocumentsTest. The document list is the real one.
 *
 * Needs the Roadmap #172 fixture (an admin; a citizen with a folder, two files
 * and an archived file; a use-of-force report without its form).
 * Env:  CO_TOKEN, CO_FIXTURE (the fixture's JSON), CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 * Run:  node tests/e2e/attach-from-documents.mjs (see tests/e2e/README.md)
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

// The UI may be Danish or English: both are accepted.
const TEXT = {
    newNote: /^\s*(Nyt notat|New note)\s*$/,
    report: /^\s*(Rapportér|Report)\s*$/,
    reportIncident: /(Rapporter hændelse|Report incident)/,
    previousForce: /(Se tidligere magtanvendelse|See previous use of force)/,
    twoChosen: /2 (valgt|selected)/,
    failed: /(Kunne ikke vedhæfte|Could not attach)/,
}

/** Answers the attach requests; records what was sent. `fail` names files to refuse. */
async function stubAttach(page, pattern, { fail = [] } = {}) {
    const sent = []
    await page.route(pattern, async (route) => {
        const request = route.request()
        if (request.method() !== 'POST') return route.continue()
        const body = request.postData() || ''
        const uuid = /name="citizen_file_uuid"\r\n\r\n([^\r\n]+)/.exec(body)?.[1] || null
        const hasFile = /name="file"; filename=/.test(body)
        sent.push({ uuid, hasFile, citizen: /name="citizen_uuid"\r\n\r\n([^\r\n]+)/.exec(body)?.[1] || null })
        const doc = [FIXTURE.plan, FIXTURE.consent].find((d) => d.uuid === uuid)
        if (doc && fail.includes(doc.uuid)) {
            return route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ message: 'Stubbed refusal (Roadmap 172 e2e).' }) })
        }
        return route.fulfill({
            status: 200, contentType: 'application/json',
            body: JSON.stringify({ data: { uuid: `copy-${uuid}`, file_url: `https://example.test/e2e-172/copy-${uuid}.pdf`, file_name: doc?.name ?? 'x.pdf' } }),
        })
    })
    return sent
}

const picker = (page) => page.locator('[data-testid="citizen-document-picker"]').last()
const item = (page, name) => picker(page).locator('[data-testid="citizen-document-item"]', { hasText: name })

async function waitForList(page) {
    await page.waitForResponse((r) => r.url().includes('/api/user/citizen-file-folders') && r.request().method() === 'GET', { timeout: TIMEOUT })
    await page.waitForTimeout(300)
}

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

    // --- 1-3. Journal note -------------------------------------------------
    console.log('Journal note')
    const journalSent = await stubAttach(page, '**/api/user/journal-attachments', { fail: [FIXTURE.consent.uuid] })
    await page.goto(`${BASE}/citizens/${FIXTURE.citizen.uuid}/journals`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.getByRole('button', { name: TEXT.newNote }).first().click({ timeout: TIMEOUT })
    const attachButton = page.locator('[data-testid="journal-content-attach"]')
    await attachButton.waitFor({ timeout: TIMEOUT })
    await attachButton.click()
    check('the attach button offers a choice', await page.locator('[data-testid="attach-from-documents"]').isVisible()
        && await page.locator('[data-testid="attach-from-computer"]').isVisible())

    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser', { timeout: 10000 }).catch(() => null),
        page.locator('[data-testid="attach-from-computer"]').click(),
    ])
    check('"From computer" opens the file chooser, as before', !!chooser)

    await attachButton.click()
    await Promise.all([waitForList(page), page.locator('[data-testid="attach-from-documents"]').click()])
    await picker(page).waitFor({ timeout: TIMEOUT })
    check('the picker lists the folder', await item(page, FIXTURE.folder.name).count() === 1)
    check('the picker lists a file', await item(page, FIXTURE.plan.name).count() === 1)
    check('archived documents are not offered', await item(page, FIXTURE.archived.name).count() === 0)
    check('a file in a folder is not in the root', await item(page, FIXTURE.consent.name).count() === 0)

    await Promise.all([waitForList(page), item(page, FIXTURE.folder.name).click()])
    check('a folder opens', await item(page, FIXTURE.consent.name).count() === 1)
    await page.screenshot({ path: path.join(SHOT, '172-picker-folder.png') })

    await Promise.all([waitForList(page), picker(page).locator('button', { hasText: /^(Dokumenter|Documents)$/ }).first().click()])
    await Promise.all([waitForList(page), picker(page).locator('[data-testid="citizen-document-search"]').fill('Samtykke')])
    check('the search finds the file in the folder', await item(page, FIXTURE.consent.name).count() === 1
        && await item(page, FIXTURE.plan.name).count() === 0)
    await item(page, FIXTURE.consent.name).locator('input[type="checkbox"]').check()
    await Promise.all([waitForList(page), picker(page).locator('[data-testid="citizen-document-search"]').fill('')])
    await item(page, FIXTURE.plan.name).locator('input[type="checkbox"]').check()
    check('the count shows two chosen', TEXT.twoChosen.test(await picker(page).innerText()))
    await page.screenshot({ path: path.join(SHOT, '172-picker-chosen.png') })

    await picker(page).locator('[data-testid="citizen-document-attach"]').click()
    await page.waitForFunction((n) => document.body.innerText.includes(n), FIXTURE.plan.name, { timeout: 20000 }).catch(() => {})
    await page.waitForTimeout(800)
    check('one request per document', journalSent.length === 2, JSON.stringify(journalSent))
    check('each sends citizen_file_uuid and the citizen, never a file',
        journalSent.every((s) => s.uuid && !s.hasFile && s.citizen === FIXTURE.citizen.uuid))
    check('both chosen documents were sent', new Set(journalSent.map((s) => s.uuid)).size === 2
        && journalSent.some((s) => s.uuid === FIXTURE.plan.uuid) && journalSent.some((s) => s.uuid === FIXTURE.consent.uuid))
    const editorHtml = await page.locator('.ck-content').first().innerHTML()
    check('the note links the attached copy', editorHtml.includes(`copy-${FIXTURE.plan.uuid}.pdf`) && editorHtml.includes(FIXTURE.plan.name))
    check('the refused one is not linked', !editorHtml.includes(`copy-${FIXTURE.consent.uuid}.pdf`))
    const bodyText = await page.locator('body').innerText()
    check('the refused one is named in an error', TEXT.failed.test(bodyText) && bodyText.includes(FIXTURE.consent.name))
    await page.screenshot({ path: path.join(SHOT, '172-journal-attached.png') })

    // --- 4. Incident -------------------------------------------------------
    console.log('Incident')
    const incidentSent = await stubAttach(page, '**/api/user/incident-attachments')
    await page.goto(`${BASE}/citizens/${FIXTURE.citizen.uuid}/journals`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.getByRole('button', { name: TEXT.report }).first().click({ timeout: TIMEOUT })
    await page.getByRole('menuitem', { name: TEXT.reportIncident }).first().click()
    const incidentAttach = page.locator('[data-testid="incident-description-attach"]')
    await incidentAttach.waitFor({ timeout: TIMEOUT })
    await incidentAttach.click()
    await Promise.all([waitForList(page), page.locator('[data-testid="attach-from-documents"]').click()])
    await item(page, FIXTURE.plan.name).locator('input[type="checkbox"]').check()
    await picker(page).locator('[data-testid="citizen-document-attach"]').click()
    await page.waitForTimeout(1500)
    check('the incident sends the document', incidentSent.length === 1 && incidentSent[0].uuid === FIXTURE.plan.uuid && !incidentSent[0].hasFile,
        JSON.stringify(incidentSent))
    const incidentHtml = await page.locator('.ck-content').first().innerHTML()
    check('the description links the copy', incidentHtml.includes(`copy-${FIXTURE.plan.uuid}.pdf`))
    await page.screenshot({ path: path.join(SHOT, '172-incident-attached.png') })

    // --- 5. Use of force ---------------------------------------------------
    console.log('Use of force')
    const forceSent = await stubAttach(page, `**/api/user/citizen-use-of-force/${FIXTURE.force}/upload-attachment`)
    await page.goto(`${BASE}/citizens/${FIXTURE.citizen.uuid}/journals`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.getByRole('button', { name: TEXT.report }).first().click({ timeout: TIMEOUT })
    await page.getByRole('menuitem', { name: TEXT.previousForce }).first().click()
    const forceAttach = page.locator('[data-testid="use-of-force-attach"]').first()
    await forceAttach.waitFor({ timeout: TIMEOUT })
    await forceAttach.click()
    await Promise.all([waitForList(page), page.locator('[data-testid="attach-from-documents"]').last().click()])
    check('one document: no ticking, no attach button', await picker(page).locator('input[type="checkbox"]').count() === 0
        && await picker(page).locator('[data-testid="citizen-document-attach"]').count() === 0)
    await item(page, FIXTURE.plan.name).click()
    await page.waitForTimeout(1500)
    check('the report gets the document', forceSent.length === 1 && forceSent[0].uuid === FIXTURE.plan.uuid && !forceSent[0].hasFile,
        JSON.stringify(forceSent))
    await page.screenshot({ path: path.join(SHOT, '172-use-of-force.png') })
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
