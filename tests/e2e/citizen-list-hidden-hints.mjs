/**
 * Browser E2E for TKT-000254: citizens looked missing from the list.
 *
 * What this proves:
 * 1. A search for an archived citizen shows "Fundet i arkivet" with the name,
 *    the date and who archived them, and a banner saying how many citizens
 *    the search hides.
 * 2. "Genaktivér" puts the citizen back on the list and the archive box goes.
 * 3. The archive confirmation names the citizen and says where they go;
 *    confirming archives them again, so the script restores itself.
 * 4. The archive list names who archived each citizen.
 *
 * Env:  CO_TOKEN (an Admin), CO_ARCHIVED_CITIZEN (uuid of an archived citizen
 *       whose first name is CO_ARCHIVED_NAME), CO_BASE_URL (default
 *       http://localhost:3001), CO_SHOT_DIR
 * Run:  node tests/e2e/citizen-list-hidden-hints.mjs (see tests/e2e/README.md)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const { CO_TOKEN: TOKEN, CO_ARCHIVED_CITIZEN: CITIZEN, CO_ARCHIVED_NAME: NAME } = process.env
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3001').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000

if (!TOKEN || !CITIZEN || !NAME) {
  console.error('CO_TOKEN, CO_ARCHIVED_CITIZEN and CO_ARCHIVED_NAME are required.')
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
  const context = await browser.newContext({ viewport: { width: 1500, height: 950 } })
  const page = await context.newPage()
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
  await Promise.all([
    page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
    page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
  ])
  await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })

  const listResponse = () => page.waitForResponse((r) => /\/api\/user\/citizens(\?|$)/.test(r.url()) && r.request().method() === 'GET', { timeout: TIMEOUT })

  console.log('1. Search for an archived citizen')
  await Promise.all([listResponse(), page.goto(`${BASE}/citizens`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })])
  await page.waitForTimeout(800)
  const search = page.locator('main input[type="text"]').first()
  await Promise.all([
    page.waitForResponse((r) => /\/api\/user\/citizens\?/.test(r.url()) && r.url().includes(encodeURIComponent(NAME)), { timeout: TIMEOUT }),
    search.fill(NAME),
  ])
  const box = page.getByTestId('citizen-list-archived-matches')
  await box.waitFor({ timeout: TIMEOUT })
  const boxText = await box.innerText()
  check('the archive box names the citizen', boxText.includes(NAME), JSON.stringify(boxText))
  check('it says when and by whom', /Arkiveret .+ af .+/.test(boxText), JSON.stringify(boxText))
  check('it links to the archive', (await box.getByRole('link').count()) === 1)
  const banner = page.getByTestId('citizen-list-hidden-banner')
  check('a banner says the search hides citizens', (await banner.count()) === 1 && /Viser 0 af \d+/.test(await banner.innerText()),
    (await banner.count()) ? JSON.stringify(await banner.innerText()) : 'no banner')
  await page.waitForTimeout(1200)
  await page.screenshot({ path: path.join(SHOT, 'tkt254-1-archived-match.png') })

  console.log('2. Reactivate from the list')
  await Promise.all([listResponse(), box.getByTestId('archived-match-unarchive').first().click()])
  await page.waitForTimeout(800)
  check('the archive box is gone', (await page.getByTestId('citizen-list-archived-matches').count()) === 0)
  check('the citizen is back on the list', (await page.locator('main').getByText(NAME, { exact: false }).count()) > 0)
  await page.screenshot({ path: path.join(SHOT, 'tkt254-2-reactivated.png') })

  console.log('3. The archive confirmation names the citizen')
  await page.goto(`${BASE}/citizens/${CITIZEN}/view-edit`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  const archiveButton = page.getByRole('button', { name: /arkivér|arkiver/i }).first()
  await archiveButton.waitFor({ timeout: TIMEOUT })
  await page.waitForTimeout(1500)
  await archiveButton.click()
  // The headless UI dialog wrapper has no size of its own; read the portal.
  const portal = page.locator('#headlessui-portal-root')
  await portal.getByText('Indstillinger > Arkiveret', { exact: false }).first().waitFor({ timeout: 20000 }).catch(() => {})
  const dialogText = await portal.innerText().catch(() => '')
  check('the dialog names the citizen', dialogText.includes(NAME), JSON.stringify(dialogText))
  check('the dialog says where they go', dialogText.includes('Indstillinger > Arkiveret'), JSON.stringify(dialogText))
  await page.screenshot({ path: path.join(SHOT, 'tkt254-3-confirm.png') })

  // Confirm, so the citizen is archived again (the script restores itself).
  await Promise.all([
    page.waitForResponse((r) => r.url().includes(`/citizens/${CITIZEN}/archive`) && r.request().method() === 'PUT', { timeout: TIMEOUT }),
    portal.getByRole('button', { name: /^(bekræft|confirm)$/i }).click(),
  ])

  console.log('4. The archive list names who archived')
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/citizens/archived/list') && r.request().method() === 'GET', { timeout: TIMEOUT }),
    page.goto(`${BASE}/settings/archived/citizens`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
  ])
  await page.waitForTimeout(800)
  const gotIt = page.locator('#headlessui-portal-root').getByRole('button', { name: /^(got it|forstået|forstått|uppfattat|ok)$/i })
  if (await gotIt.count()) {
    await gotIt.first().click()
    await page.waitForTimeout(300)
  }
  const row = page.locator('tr', { hasText: NAME }).first()
  await row.waitFor({ timeout: TIMEOUT })
  const by = (await row.getByTestId('archived-by').innerText()).trim()
  check('the "Arkiveret af" column names someone', by.length > 1 && by !== '–', JSON.stringify(by))
  check('the column header is there', (await page.locator('th', { hasText: 'Arkiveret af' }).count()) === 1)
  await page.screenshot({ path: path.join(SHOT, 'tkt254-4-archive-list.png') })
  await context.close()
} catch (error) {
  failures++
  console.error(`  FAIL ${error.message}`)
}

check('no page errors', problems.length === 0, problems.join('; '))
await browser.close()
console.log(failures ? `\n${failures} failed` : '\nAll passed')
process.exit(failures ? 1 : 0)
