/**
 * Browser E2E for Roadmap #610: filter a citizen's medication by time of day.
 *
 * What this proves, on a citizen with medicine A (08:00 + 20:00), B (12:00)
 * and C (PN):
 * 1. The page opens on "Alle": all times and all three medicines.
 * 2. "Aften" shows only the 20:00 dose (A), hides B and the PN medicine, and
 *    says so in a banner. "Vis PN" brings the PN medicine back.
 * 3. The exact time 08:00 shows only the 08:00 dose.
 * 4. The choice is kept when switching view and back; clearing goes to "Alle".
 *
 * Needs the Roadmap #610 fixture (medicine610-fixture.php).
 *
 * Env: CO_TOKEN, CO_CITIZEN_UUID, CO_MED_A, CO_MED_B, CO_MED_PN, CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const { CO_TOKEN: TOKEN, CO_CITIZEN_UUID: CITIZEN, CO_MED_A: MED_A, CO_MED_B: MED_B, CO_MED_PN: MED_PN } = process.env
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000

if (!TOKEN || !CITIZEN || !MED_A || !MED_B || !MED_PN) {
  console.error('CO_TOKEN, CO_CITIZEN_UUID, CO_MED_A, CO_MED_B and CO_MED_PN are required.')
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
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } })
  const page = await context.newPage()
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))

  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
  // As after a login: the user (and their pages) in the persisted user store.
  await Promise.all([
    page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
    page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
  ])
  await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })

  const gotIt = async () => {
    const button = page.locator('#headlessui-portal-root').getByRole('button', { name: /^(got it|forstået|forstått|uppfattat|ok)$/i })
    if (await button.count()) {
      await button.first().click()
      await page.waitForTimeout(300)
    }
  }
  const filter = page.getByTestId('medicine-time-filter')
  // The day view's time columns (the header row of the dose grid).
  const columns = async () => (await page.locator('div.bg-gray-50.border-b').first().locator(':scope > div.border-l').allInnerTexts()).map((s) => s.trim())
  // In the medicine rows - not the overdue / due-soon alarms at the top, which deliberately ignore the filter.
  const visible = async (name) => (await page.locator('[data-uuid]', { hasText: name }).filter({ visible: true }).count()) > 0

  await page.goto(`${BASE}/citizens/${CITIZEN}/medicine-journals`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await filter.waitFor({ timeout: TIMEOUT })
  await gotIt()
  await page.getByText(MED_A, { exact: false }).first().waitFor({ timeout: TIMEOUT })
  await page.waitForTimeout(1000)

  // ---- 1. "Alle" ---------------------------------------------------------------------
  console.log('Opens on "Alle"')
  check('"Alle" is chosen', (await page.getByTestId('time-slot-all').getAttribute('aria-pressed')) === 'true')
  check('the slot it is now is highlighted', (await page.getByTestId('time-slot-now').count()) === 1)
  check('every time is shown', JSON.stringify(await columns()) === JSON.stringify(['08:00', '12:00', '20:00']), JSON.stringify(await columns()))
  check('and every medicine', (await visible(MED_A)) && (await visible(MED_B)) && (await visible(MED_PN)))
  await page.screenshot({ path: path.join(SHOT, 'roadmap610-1-all.png') })

  // ---- 2. "Aften" --------------------------------------------------------------------
  console.log('"Aften"')
  await page.getByTestId('time-slot-evening').click()
  await page.waitForTimeout(500)
  check('only the 20:00 dose', JSON.stringify(await columns()) === JSON.stringify(['20:00']), JSON.stringify(await columns()))
  check('medicine A stays, B and the PN medicine go', (await visible(MED_A)) && !(await visible(MED_B)) && !(await visible(MED_PN)),
    JSON.stringify({ a: await visible(MED_A), b: await visible(MED_B), pn: await visible(MED_PN) }))
  const banner = page.getByTestId('time-filter-banner')
  check('the banner says "Viser: Aften 17-22"', (await banner.innerText()).includes('Aften 17-22'), await banner.innerText().catch(() => ''))
  check('with "1 dosis i dag" (singular)', (await banner.innerText()).includes('1 dosis i dag'), await banner.innerText().catch(() => ''))
  await page.screenshot({ path: path.join(SHOT, 'roadmap610-2-evening.png') })

  await page.getByTestId('time-filter-show-pn').click()
  await page.waitForTimeout(300)
  check('"Vis PN" brings the PN medicine back', await visible(MED_PN))

  // ---- 3. Exact 08:00 ------------------------------------------------------------------
  console.log('Exact time 08:00')
  await filter.locator('#medicine_time_exact').click()
  await page.locator('.multiselect-option:visible', { hasText: /^08:00$/ }).first().click()
  await page.waitForTimeout(500)
  check('only the 08:00 dose', JSON.stringify(await columns()) === JSON.stringify(['08:00']), JSON.stringify(await columns()))
  check('no slot is chosen with an exact time', (await page.getByTestId('time-slot-evening').getAttribute('aria-pressed')) === 'false')
  check('the banner says 08:00', (await banner.innerText()).includes('08:00'))
  await page.screenshot({ path: path.join(SHOT, 'roadmap610-3-exact.png') })

  // ---- 4. Kept while on the page, cleared to "Alle" -----------------------------------
  console.log('Kept, then cleared')
  await page.getByRole('button', { name: /^Uge$/ }).first().click().catch(() => {})
  await page.waitForTimeout(1500)
  await page.getByRole('button', { name: /^Dag$/ }).first().click().catch(() => {})
  await page.waitForTimeout(1500)
  check('still 08:00 after switching view', JSON.stringify(await columns()) === JSON.stringify(['08:00']), JSON.stringify(await columns()))
  await page.getByTestId('time-filter-clear').click()
  await page.waitForTimeout(500)
  check('cleared: every time again', JSON.stringify(await columns()) === JSON.stringify(['08:00', '12:00', '20:00']), JSON.stringify(await columns()))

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
