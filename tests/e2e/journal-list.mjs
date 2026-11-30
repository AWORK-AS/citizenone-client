/**
 * Browser E2E for Roadmap #270: the journal list sends a slim author and
 * citizen. The web must show exactly what it showed before.
 *
 * What this proves:
 * 1. The citizen's journal shows each note's author with their job title
 *    ("Bo Forfatter270 (Pædagog270)") and the other author's name.
 * 2. The list response is slim: the author has no roles or permissions, and a
 *    page of notes is small.
 * 3. Scrolling to the end loads the next page (the web keeps 10 per page).
 * 4. "Journalnotater" (all notes) links each note to its citizen by name.
 *
 * Needs the isolated company of the Roadmap #270 fixture (journal270-fixture.php):
 * an admin, a second author with a job title, a citizen with 30 notes.
 *
 * Env: CO_TOKEN, CO_CITIZEN_UUID, CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const TOKEN = process.env.CO_TOKEN
const CITIZEN = process.env.CO_CITIZEN_UUID
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 60000

if (!TOKEN || !CITIZEN) {
  console.error('CO_TOKEN and CO_CITIZEN_UUID are required.')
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
  const context = await browser.newContext({ viewport: { width: 1400, height: 950 } })
  const page = await context.newPage()
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
  // A login also saves the user (and their pages) in the persisted user store.
  // With only a token, the citizen tabs are built from an empty user and send
  // the page to the timeline, so load the user once first, as after a login.
  await Promise.all([
    page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT * 2 }),
    page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
  ])
  await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })

  const isList = (r) => /\/api\/user\/citizen-journals\?/.test(r.url()) && r.request().method() === 'GET'
  const gotIt = async () => {
    const button = page.locator('#headlessui-portal-root').getByRole('button', { name: /^(got it|forstået|forstått|uppfattat|ok)$/i })
    if (await button.count()) {
      await button.first().click()
      await page.waitForTimeout(400)
    }
  }

  // ---- 1 + 2. The citizen's journal ----------------------------------------------
  console.log('The citizen\'s journal')
  const [first] = await Promise.all([
    page.waitForResponse(isList, { timeout: TIMEOUT * 2 }),
    page.goto(`${BASE}/citizens/${CITIZEN}/journals`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
  ])
  const raw = await first.text()
  const body = JSON.parse(raw)
  const note = body?.data?.[0] ?? {}
  check('the list answers with 10 notes', body?.data?.length === 10, String(body?.data?.length))
  check('the author is slim: no roles or permissions', note.user && !('roles' in note.user) && !('permissions' in note.user), JSON.stringify(Object.keys(note.user ?? {})))
  check('the citizen is slim: uuid, name and image', note.citizen?.uuid === CITIZEN && Object.keys(note.citizen).length <= 5, JSON.stringify(Object.keys(note.citizen ?? {})))
  check('a page of 10 notes is under 40 KB', raw.length < 40 * 1024, `${Math.round(raw.length / 1024)} KB`)

  await page.waitForTimeout(2500)
  await gotIt()
  await page.getByText('Bo Forfatter270').first().waitFor({ timeout: TIMEOUT })
  const text = await page.locator('body').innerText()
  check('the author\'s job title is shown with their name', /Bo\s+Forfatter270\s*\(Pædagog270\)/.test(text))
  check('the other author\'s name is shown', /Anna\s+Admin270/.test(text))
  await page.screenshot({ path: path.join(SHOT, 'roadmap270-1-journal.png') })

  // ---- 3. The next page -------------------------------------------------------------
  console.log('Next loads the second page')
  check('the page says 1 to 10 of 30', /1\s+til\s+10\s+af\s+30|1\s+to\s+10\s+of\s+30/i.test(text))
  const [second] = await Promise.all([
    page.waitForResponse(isList, { timeout: TIMEOUT * 2 }),
    page.getByRole('button', { name: /^(Næste|Next)$/ }).first().click(),
  ])
  const secondBody = await second.json().catch(() => ({}))
  check('the second page arrives with the next 10 notes, still 10 a page for the web', secondBody?.data?.length === 10 && secondBody?.meta?.current_page === 2 && secondBody?.meta?.per_page === 10, JSON.stringify(secondBody?.meta ?? {}))
  await page.getByText('E2E note 12', { exact: true }).first().waitFor({ timeout: 15000 })
  check('and its notes are shown with their authors', /11\s+til\s+20\s+af\s+30|11\s+to\s+20\s+of\s+30/i.test(await page.locator('body').innerText())
    && (await page.getByText(/Bo\s+Forfatter270\s*\(Pædagog270\)/).count()) >= 1)
  await page.screenshot({ path: path.join(SHOT, 'roadmap270-2-next-page.png') })

  // ---- 4. All journal notes ----------------------------------------------------------
  console.log('All journal notes link to the citizen')
  await Promise.all([
    page.waitForResponse((r) => /citizen-journals\/all\/overview/.test(r.url()), { timeout: TIMEOUT }).catch(() => null),
    page.goto(`${BASE}/journal-notes`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
  ])
  await page.waitForTimeout(2500)
  await gotIt()
  const link = page.locator(`a[href="/citizens/${CITIZEN}/journals"]`, { hasText: 'Carl Borger270' })
  await link.first().waitFor({ timeout: TIMEOUT }).catch(() => {})
  check('a note links to its citizen by name', (await link.count()) >= 1)
  await page.screenshot({ path: path.join(SHOT, 'roadmap270-3-all-notes.png') })
  await context.close()
} catch (error) {
  failures++
  console.error('  FAIL unexpected:', error.message)
} finally {
  await browser.close()
}

for (const problem of problems) {
  failures++
  console.error(`  FAIL ${problem}`)
}
console.log(failures ? `\n${failures} failure(s)` : '\nAll checks passed')
process.exit(failures ? 1 : 0)
