/**
 * Browser E2E for Roadmap #271: one way to post a shift as an open shift.
 *
 * What this proves:
 * 1. "Fjern vagt" → "Medarbejderen er syg" asks "Skal vagten slås op som
 *    ledig?" with "Ja, til alle" chosen.
 * 2. Confirming marks the shift sick and posts ONE open shift for that day
 *    (the day's open-shift badge reads 1), and says so.
 * 3. Editing the shift back to a normal shift withdraws the open shift
 *    (the badge is gone), and says so.
 *
 * Needs the isolated company of the Roadmap #271 fixture (release271-fixture.php).
 *
 * Env: CO_TOKEN, CO_SHIFT_DATE (YYYY-MM-DD), CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const TOKEN = process.env.CO_TOKEN
const SHIFT_DATE = process.env.CO_SHIFT_DATE
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000
const NAME = 'Ella Syg271'

if (!TOKEN || !SHIFT_DATE) {
  console.error('CO_TOKEN and CO_SHIFT_DATE are required.')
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
  const badges = () => page.locator('.slot-badge')
  const row = () => page.locator('div.grid-cols-9', { hasText: NAME }).filter({ has: page.getByRole('button', { name: 'Ny vagt' }) }).first()

  await page.goto(`${BASE}/schedules`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await row().waitFor({ timeout: TIMEOUT })
  await gotIt()
  // Tomorrow is in next week when today is Sunday.
  if (new Date().getDay() === 0) {
    await page.locator('#schedule-date-picker-target button').nth(1).click()
    await page.waitForTimeout(3000)
    await row().waitFor({ timeout: TIMEOUT })
  }
  await page.waitForTimeout(1500)
  check('no open shift before', (await badges().count()) === 0, String(await badges().count()))

  // ---- 1. "Fjern vagt" → sick → the question ---------------------------------------
  console.log('"Fjern vagt" as sick')
  const shiftBlock = row().getByText('08:00').first()
  await shiftBlock.hover()
  await row().locator('button[class*="-right-1"][class*="-top-2"]').first().click({ force: true })
  const dialog = page.locator('#headlessui-portal-root').last()
  await dialog.getByRole('button', { name: 'Medarbejderen er syg' }).click()
  const question = page.getByTestId('remove-shift-release')
  await question.waitFor({ timeout: 15000 })
  check('it asks "Skal vagten slås op som ledig?"', await question.getByText('Skal vagten slås op som ledig?').isVisible())
  check('with "Ja, til alle" chosen', (await question.innerText()).includes('Ja, til alle'))
  await page.screenshot({ path: path.join(SHOT, 'roadmap271-1-question.png') })

  const [absence] = await Promise.all([
    page.waitForResponse((r) => /\/mark-absence$/.test(r.url()) && r.request().method() === 'POST', { timeout: 60000 }),
    page.getByTestId('remove-shift-confirm').click(),
  ])
  const sent = JSON.parse(absence.request().postData() || '{}')
  const body = await absence.json().catch(() => ({}))
  check('sent: sick, to everyone', sent.reason === 'sick-leave' && sent.release?.audience_type === 'everyone', JSON.stringify(sent))
  check('the server posted it', body?.release?.result === 'released', JSON.stringify(body?.release))

  // ---- 2. One open shift on that day -------------------------------------------------
  console.log('One open shift')
  await page.waitForTimeout(3000)
  check('the day shows one open shift', (await badges().count()) === 1 && (await badges().first().innerText()).trim() === '1', `${await badges().count()} badge(s)`)
  check('and the manager is told', await page.getByText('Vagten er slået op som ledig').first().isVisible().catch(() => false))
  await page.screenshot({ path: path.join(SHOT, 'roadmap271-2-posted.png') })

  // ---- 3. Back to a normal shift: withdrawn -------------------------------------------
  console.log('Changed back to Dagvagt')
  // Not the times: those open the quick time editor.
  await row().getByText('Afdeling 271').filter({ visible: true }).first().click()
  const form = page.locator('#formDutySchedule:visible')
  await form.waitFor({ timeout: 30000 })
  await form.locator('#shift_type').click()
  await page.locator('.multiselect-option:visible', { hasText: /^Dagvagt$/ }).first().click()
  await page.waitForTimeout(500)
  check('no question when it becomes a normal shift', (await page.getByTestId('edit-shift-release').count()) === 0)
  const [updated] = await Promise.all([
    page.waitForResponse((r) => /\/api\/user\/duty-schedules\/[^/]+$/.test(r.url()) && r.request().method() === 'PUT', { timeout: 60000 }),
    form.locator('button[type="submit"]').click(),
  ])
  const after = await updated.json().catch(() => ({}))
  check('the server withdrew it', after?.release?.result === 'withdrawn', JSON.stringify(after?.release))
  await page.waitForTimeout(3000)
  check('the open shift is gone from the day', (await badges().count()) === 0, String(await badges().count()))
  check('and the manager is told', await page.getByText('Den ledige vagt er trukket tilbage').first().isVisible().catch(() => false))
  await page.screenshot({ path: path.join(SHOT, 'roadmap271-3-withdrawn.png') })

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
