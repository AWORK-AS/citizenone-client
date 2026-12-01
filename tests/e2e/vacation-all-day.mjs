/**
 * Browser E2E for Roadmap #268: vacation as whole days.
 *
 * What this proves:
 * 1. In the duty schedule, a new shift for Ella with the type "Ferie" has
 *    "Tæl ikke weekender og helligdage med" ticked from the start.
 * 2. Vacation from Monday to Sunday of next week gives five blocks, Monday to
 *    Friday, each a whole day of the shift type's 9 h, and none at the weekend.
 * 3. Each block reads "Hele dagen" with its hours instead of clock times.
 * 4. Opening one shows the date-only fields with "Overskriv" unticked, and
 *    saving it unchanged keeps it a whole day.
 *
 * Needs the isolated company of the Roadmap #268 fixture (vacation268-fixture.php).
 *
 * Env: CO_TOKEN, CO_EMPLOYEE_UUID, CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const TOKEN = process.env.CO_TOKEN
const EMPLOYEE = process.env.CO_EMPLOYEE_UUID
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000
const NAME = 'Ella Ferie268'

if (!TOKEN || !EMPLOYEE) {
  console.error('CO_TOKEN and CO_EMPLOYEE_UUID are required.')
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

// Next week's Monday to Sunday, computed here rather than with the app's helpers.
const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const today = new Date()
const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + ((8 - today.getDay()) % 7 || 7))
const week = Array.from({ length: 7 }, (_, i) => iso(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)))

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

  // ---- 1. The new shift ------------------------------------------------------------
  console.log('A new vacation for Ella')
  await page.goto(`${BASE}/schedules`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  const row = () => page.locator('div.grid-cols-9', { hasText: NAME }).filter({ has: page.getByRole('button', { name: 'Ny vagt' }) }).first()
  await row().waitFor({ timeout: TIMEOUT })
  await gotIt()
  // Stays on the current week: the shift form opens on that week's Monday.
  await page.waitForTimeout(1500)

  await row().getByRole('button', { name: 'Ny vagt' }).first().click()
  const form = page.locator('#formDutySchedule')
  await form.waitFor({ timeout: 30000 })
  await form.locator('#shift_type').click()
  await page.locator('.multiselect-option:visible', { hasText: /^Ferie$/ }).first().click()
  await page.waitForTimeout(500)

  const weekend = form.locator('div.cursor-pointer', { hasText: 'Tæl ikke weekender og helligdage med' }).locator('input[type="checkbox"]')
  check('"Tæl ikke weekender og helligdage med" is ticked from the start', await weekend.isChecked())
  const override = form.locator('div.cursor-pointer', { hasText: 'Overskriv' }).locator('input[type="checkbox"]')
  check('and "Overskriv" is not', !(await override.isChecked()))

  // The end date: Sunday of the week the form opened on (the date fields are
  // flatpickrs; a Date, as their display format does not parse ISO strings).
  const opened = await page.evaluate(() => {
    const picker = (id) => {
      const field = document.querySelector(`#formDutySchedule #${id}`)
      return field?._flatpickr || field?.parentElement?.querySelector('input')?._flatpickr
    }
    const start = picker('date_time_start')?.selectedDates?.[0]
    if (!start) return null
    const sunday = new Date(start.getFullYear(), start.getMonth(), start.getDate() + ((7 - start.getDay()) % 7))
    picker('date_time_end')?.setDate(sunday, true)
    return [start.getFullYear(), start.getMonth(), start.getDate()]
  })
  check('the form opens on a Monday', !!opened && new Date(...opened).getDay() === 1, JSON.stringify(opened))
  if (opened) {
    week.splice(0, 7, ...Array.from({ length: 7 }, (_, i) => iso(new Date(opened[0], opened[1], opened[2] + i))))
  }
  await page.waitForTimeout(400)
  await page.screenshot({ path: path.join(SHOT, 'roadmap268-1-form.png') })

  const [created] = await Promise.all([
    page.waitForResponse((r) => /\/api\/user\/duty-schedules$/.test(r.url()) && r.request().method() === 'POST', { timeout: 60000 }),
    form.locator('button[type="submit"]').click(),
  ])
  const days = (await created.json().catch(() => ({})))?.data ?? []
  const dates = days.map((d) => String(d.date_time_start).slice(0, 10))

  // ---- 2. Five whole days, Monday to Friday ------------------------------------------
  console.log('Five whole days')
  check('five days, Monday to Friday, none at the weekend', JSON.stringify(dates) === JSON.stringify(week.slice(0, 5)), JSON.stringify(dates))
  check('each one a whole day', days.length === 5 && days.every((d) => d.is_all_day === true && d.is_override_vacation_hours === false))
  const minutes = days.map((d) => (new Date(String(d.date_time_end).replace(' ', 'T')) - new Date(String(d.date_time_start).replace(' ', 'T'))) / 60000)
  check('of the shift type\'s 9 h each, 45 h in all', minutes.every((m) => m === 540) && minutes.reduce((a, b) => a + b, 0) === 45 * 60, JSON.stringify(minutes))

  // ---- 3. "Hele dagen" in the schedule ------------------------------------------------
  console.log('Shown as "Hele dagen"')
  await page.waitForTimeout(3000)
  const rowText = await row().innerText()
  check('the five blocks read "Hele dagen"', (rowText.match(/Hele dagen/g) || []).length === 5, String((rowText.match(/Hele dagen/g) || []).length))
  check('with their hours and no clock times', /(^|\D)9(\D|$)/.test(rowText) && !/07:00/.test(rowText) && !/16:00/.test(rowText))
  await row().screenshot({ path: path.join(SHOT, 'roadmap268-2-row.png') })

  // ---- 4. Opening one ---------------------------------------------------------------
  console.log('Opening a whole day')
  await row().getByText('Hele dagen').first().click()
  const editForm = page.locator('#formDutySchedule:visible')
  await editForm.waitFor({ timeout: 30000 })
  await page.waitForTimeout(800)
  // The fields switch to date-only once the shift type is known; give it a moment.
  let startValue = ''
  for (let i = 0; i < 20; i++) {
    startValue = await editForm.locator('#date_time_start').inputValue().catch(() => '')
    if (startValue && !/\d{1,2}:\d{2}/.test(startValue)) break
    await page.waitForTimeout(250)
  }
  check('it opens with the date only', !/\d{1,2}:\d{2}/.test(startValue), startValue)
  check('nothing changed, so no email to the employee is suggested', !(await editForm.locator('#notify_employee').isChecked().catch(() => false)))
  check('and "Overskriv" unticked',!(await editForm.locator('div.cursor-pointer', { hasText: 'Overskriv' }).locator('input[type="checkbox"]').isChecked()))
  await page.screenshot({ path: path.join(SHOT, 'roadmap268-3-edit.png') })

  const [updated] = await Promise.all([
    page.waitForResponse((r) => /\/api\/user\/duty-schedules\/[^/]+$/.test(r.url()) && r.request().method() === 'PUT', { timeout: 60000 }),
    editForm.locator('button[type="submit"]').click(),
  ])
  const after = (await updated.json().catch(() => ({})))?.data ?? {}
  check('saved unchanged, it is still a whole day of 9 h', after.is_all_day === true && String(after.date_time_end).slice(11, 16) === '16:00', JSON.stringify({ a: after.is_all_day, e: after.date_time_end }))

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
