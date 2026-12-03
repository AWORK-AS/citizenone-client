/**
 * Browser E2E for Roadmap #553 (ticket 02): the working-time warning in the
 * shift form is a small amber triangle next to the end time, not a yellow
 * banner, and the form re-checks once the planner pauses, not on every change.
 *
 * What a planner sees, in the new-shift form on /schedules (week view):
 *   C1  a start under 11 hours after the employee's previous work shift shows
 *       the triangle, and no banner;
 *   C2  hovering the triangle opens a popover that names the 11-hour rule;
 *   C3  clicking it keeps the popover open (the tap path on a tablet), and
 *       Escape closes only the popover, not the form;
 *   C4  the triangle has an accessible label;
 *   C5  moving the start so the rest is met makes the triangle disappear;
 *   C6  a burst of quick time changes sends ONE validation request, not one
 *       per change (the debounce), and the save button stays enabled.
 *
 * Fixtures (all local, all removed by exact uuid in `finally`):
 *   - a throwaway shift type "E2E R553 <stamp>" 08:00-16:00;
 *   - one work shift for dev+colleague on day D-1, 15:00-23:00, where D is
 *     21 days from today (far from real shifts);
 *   - company 1's "11 hours of rest" switch is turned on for the run and put
 *     back to what it was. The 13-hour and 48-hour switches are not touched.
 *
 * The new-shift form is opened from the colleague's row in the current week;
 * its start and end are then set to day D through the flatpickr instance (the
 * input is read-only, so fill() can't drive it). The form validates the times
 * it holds, whatever cell it was opened from.
 *
 * Run (Nick's stack up, ONE script at a time, from the branch under test):
 *   cd client/tests/e2e
 *   CO_BASE_URL=http://localhost:3000 CO_API_URL=http://127.0.0.1:8000 \
 *     node shift-warning-triangle.mjs
 * Env: CO_ADMIN_EMAIL     (default dev+admin@awork.dk)
 *      CO_EMPLOYEE_EMAIL  (default dev+colleague@awork.dk)
 *      CO_PASSWORD        (default password)
 *      CO_PLAYWRIGHT_DIR  (optional: a folder whose node_modules has
 *                          playwright-core, e.g. the main client's tests/e2e,
 *                          when running from a worktree without one)
 *      CO_NAV_TIMEOUT     (ms, default 180000)
 * Exit 0 = every check passed, 1 = a check failed or the run could not start.
 * Prints no names.
 */
import { createRequire } from 'module'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
function loadPlaywright() {
  const dirs = [process.env.CO_PLAYWRIGHT_DIR, HERE].filter(Boolean)
  for (const dir of dirs) {
    try {
      return createRequire(path.join(dir, 'package.json'))('playwright-core')
    } catch { /* try the next one */ }
  }
  console.error('playwright-core not found. Set CO_PLAYWRIGHT_DIR to a tests/e2e folder that has it installed.')
  process.exit(1)
}
const { chromium } = loadPlaywright()

const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const API = (process.env.CO_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
const ADMIN_EMAIL = process.env.CO_ADMIN_EMAIL || 'dev+admin@awork.dk'
const EMPLOYEE_EMAIL = process.env.CO_EMPLOYEE_EMAIL || 'dev+colleague@awork.dk'
const PASSWORD = process.env.CO_PASSWORD || 'password'
const NAV_TIMEOUT = Number(process.env.CO_NAV_TIMEOUT || 180000)
const SHOT = path.join(HERE, 'screenshots')
fs.mkdirSync(SHOT, { recursive: true })
const VALIDATION_PATH = '/duty-schedules/schedule/validation'
// The form waits this long after the last change before it asks the server.
const SETTLE_MS = 1500

const isLocal = (u) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(u)
if (!isLocal(BASE) || !isLocal(API)) {
  console.error('Refusing to run: CO_BASE_URL and CO_API_URL must point at localhost or 127.0.0.1.')
  process.exit(1)
}

const results = []
const ok = (name, cond, detail = '') => {
  results.push(!!cond)
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${!cond && detail ? ` -- ${detail}` : ''}`)
}
const note = (msg) => console.log(`   ${msg}`)

async function login(email) {
  const res = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  })
  const json = await res.json().catch(() => null)
  const token = json?.data?.token
  if (!token) throw new Error(`API login failed for a test account (status ${res.status})`)
  return token
}

async function api(token, method, urlPath, body) {
  const res = await fetch(`${API}/api${urlPath}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, json: await res.json().catch(() => null) }
}

const pad = (n) => String(n).padStart(2, '0')
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const at = (day, hh, mm = 0) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hh, mm)
const fmt = (d) => `${ymd(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`

const dayD = new Date()
dayD.setHours(0, 0, 0, 0)
dayD.setDate(dayD.getDate() + 21)
const dayBefore = new Date(dayD)
dayBefore.setDate(dayBefore.getDate() - 1)

const stamp = Date.now().toString().slice(-6)
const SHIFT_TYPE_NAME = `E2E R553 ${stamp}`

let adminToken = null
let employeeToken = null
let shiftTypeUuid = null
let fixtureShiftUuid = null
let originalRestSwitch = null
let companyName = null
const browser = await chromium.launch({ channel: 'chrome', headless: !process.env.CO_HEADED })

async function setRestSwitch(value) {
  const res = await api(adminToken, 'PUT', '/user/company/update/details', { name: companyName, warning_11_hour_rest_enabled: value })
  if (res.status < 200 || res.status >= 300) throw new Error(`Could not set the 11-hour switch (status ${res.status})`)
}

async function setFormTime(page, id, date) {
  const done = await page.evaluate(({ id, iso }) => {
    const el = document.querySelector(`#formDutySchedule #${id}`)
    const fp = el && el._flatpickr
    if (!fp) return false
    fp.setDate(new Date(iso), true)
    return true
  }, { id, iso: date.toISOString() })
  if (!done) throw new Error(`No flatpickr instance on #${id}`)
}

try {
  adminToken = await login(ADMIN_EMAIL)
  employeeToken = await login(EMPLOYEE_EMAIL)

  const admin = (await api(adminToken, 'GET', '/user')).json?.data
  const employee = (await api(employeeToken, 'GET', '/user')).json?.data
  if (!admin || !employee) throw new Error('Could not read /api/user for the test accounts')
  companyName = admin.company?.name
  if (!companyName) throw new Error('Could not read the company name')
  if (admin.company?.id !== employee.company?.id) throw new Error('The two test accounts are not in the same company')
  const employeeName = `${employee.firstname ?? ''} ${employee.lastname ?? ''}`.trim()
  // A shift needs a department when the company has any; the employee's first one.
  const departmentUuid = employee.departments?.[0]?.uuid ?? null
  originalRestSwitch = admin.company?.warning_11_hour_rest_enabled !== false
  note(`11-hour switch was ${originalRestSwitch ? 'on' : 'off'}; turning it on for the run`)
  await setRestSwitch(true)

  const typeRes = await api(adminToken, 'POST', '/user/shift-types', {
    en_name: SHIFT_TYPE_NAME, dk_name: SHIFT_TYPE_NAME, color: '#34d399', time_in: '08:00', time_out: '16:00', end_time_day_offset: 0,
  })
  shiftTypeUuid = typeRes.json?.data?.uuid
  if (!shiftTypeUuid) throw new Error(`Could not create the throwaway shift type (status ${typeRes.status})`)
  note(`Created shift type ${shiftTypeUuid}`)

  const shiftRes = await api(adminToken, 'POST', '/user/duty-schedules', {
    shift_type_uuid: shiftTypeUuid,
    user_uuid: employee.uuid,
    date_time_start: fmt(at(dayBefore, 15)),
    date_time_end: fmt(at(dayBefore, 23)),
    department_uuid: departmentUuid ? [departmentUuid] : [],
    is_recurring: false,
    notify_employee: false,
  })
  const created = shiftRes.json?.data
  fixtureShiftUuid = created?.uuid ?? created?.schedule_uuid ?? (Array.isArray(created) ? created[0]?.uuid : null)
  if (!fixtureShiftUuid) throw new Error(`Could not create the fixture shift (status ${shiftRes.status}): ${JSON.stringify(shiftRes.json)?.slice(0, 200)}`)
  note(`Created fixture shift ${fixtureShiftUuid} on ${ymd(dayBefore)} 15:00-23:00`)

  // Preflight on the API, so a red UI check means the form, not the data.
  const tooSoon = await api(adminToken, 'POST', `/user${VALIDATION_PATH}`, {
    user_uuid: employee.uuid, date_time_start: fmt(at(dayD, 7)), date_time_end: fmt(at(dayD, 15)), shift_type_uuid: shiftTypeUuid,
  })
  const fine = await api(adminToken, 'POST', `/user${VALIDATION_PATH}`, {
    user_uuid: employee.uuid, date_time_start: fmt(at(dayD, 12)), date_time_end: fmt(at(dayD, 18)), shift_type_uuid: shiftTypeUuid,
  })
  const tooSoonTypes = (tooSoon.json?.data?.warnings ?? []).map((w) => w.type)
  if (!tooSoonTypes.includes('insufficient_rest')) throw new Error(`Preflight: 07:00 start gave no rest warning (${JSON.stringify(tooSoon.json)?.slice(0, 200)})`)
  if (fine.json?.data?.valid !== true) throw new Error(`Preflight: 12:00 start is not valid (${JSON.stringify(fine.json)?.slice(0, 200)})`)
  note('Preflight: the API flags 07:00 and accepts 12:00')

  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.setDefaultTimeout(30000)
  const validationRequests = []
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes(VALIDATION_PATH)) validationRequests.push(r.postData())
  })

  await page.goto(`${BASE}/overview`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), adminToken)
  await page.goto(`${BASE}/schedules`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })

  const row = page.locator('div.grid-cols-9').filter({ hasText: employeeName }).first()
  await row.waitFor({ timeout: NAV_TIMEOUT })
  await row.getByRole('button', { name: /^(New schedule|Ny vagt|Ny vakt|Nytt pass|Ny pass)$/ }).first().click()
  await page.locator('#formDutySchedule #shift_type').waitFor()

  await page.locator('#formDutySchedule #shift_type').first().click()
  const options = page.locator('#shift_type-multiselect-options')
  await options.waitFor()
  await options.getByText(SHIFT_TYPE_NAME, { exact: true }).first().click()
  await page.waitForTimeout(SETTLE_MS)

  const triangle = page.locator('#formDutySchedule [data-testid="shift-warning-triangle"]')
  const popover = page.locator('[data-testid="shift-warning-popover"]')

  // C1: start 07:00 on D, 8 hours after the 23:00 end the night before.
  await setFormTime(page, 'date_time_start', at(dayD, 7))
  await setFormTime(page, 'date_time_end', at(dayD, 15))
  await page.waitForTimeout(SETTLE_MS)
  ok('C1 the triangle shows for a start under 11 hours after the previous work shift', await triangle.isVisible())
  const bannerCount = await page.locator('.bg-yellow-50.border-yellow-200').count()
  ok('C1 no yellow banner in the form', bannerCount === 0, `${bannerCount} banner(s)`)
  await page.screenshot({ path: path.join(SHOT, 'shift-warning-triangle-01-shown.png') }).catch(() => {})

  // C4: an accessible name a screen reader can announce.
  const label = (await triangle.getAttribute('aria-label').catch(() => null)) || ''
  ok('C4 the triangle has an aria-label', label.trim().length > 0, `aria-label="${label}"`)

  // C2: hover opens the popover with the rule.
  await triangle.hover().catch(() => {})
  await page.waitForTimeout(300)
  const hoverText = (await popover.innerText().catch(() => '')) || ''
  ok('C2 hovering opens a popover that names the 11-hour rule', /11 hours of rest|11 timers hvile/i.test(hoverText), `popover="${hoverText.slice(0, 120)}"`)

  // C3: a click pins it, so leaving with the mouse does not close it.
  await page.mouse.move(0, 0)
  await page.waitForTimeout(300)
  await triangle.click().catch(() => {})
  await page.mouse.move(0, 0)
  await page.waitForTimeout(300)
  ok('C3 a click keeps the popover open after the pointer leaves', await popover.isVisible().catch(() => false))
  await page.screenshot({ path: path.join(SHOT, 'shift-warning-triangle-02-popover.png') }).catch(() => {})
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  const formStillOpen = (await page.locator('#formDutySchedule').count()) > 0
  ok('C3 Escape closes the popover and leaves the form open', !(await popover.isVisible().catch(() => false)) && formStillOpen)
  if (!formStillOpen) throw new Error('The form closed; cannot go on')

  // C6: a burst of changes (as while stepping the hour), then one request.
  const before = validationRequests.length
  for (const hh of [8, 9, 10, 11, 12]) {
    await setFormTime(page, 'date_time_start', at(dayD, hh))
    await page.waitForTimeout(60)
  }
  await setFormTime(page, 'date_time_end', at(dayD, 18))
  await page.waitForTimeout(SETTLE_MS)
  const burst = validationRequests.length - before
  ok('C6 six quick changes send one validation request', burst === 1, `${burst} requests`)

  // C5: 12:00 is 13 hours after 23:00, so the rule is met.
  ok('C5 the triangle disappears once the rest is met', !(await triangle.isVisible().catch(() => false)))

  // Never blocking: back to a warning, and the save button is still enabled.
  await setFormTime(page, 'date_time_start', at(dayD, 7))
  await setFormTime(page, 'date_time_end', at(dayD, 15))
  await page.waitForTimeout(SETTLE_MS)
  const saveButton = page.locator('#formDutySchedule button[type="submit"]').first()
  const saveEnabled = (await saveButton.count()) > 0 && await saveButton.isEnabled()
  ok('C6 the warning does not block saving (save button enabled while the triangle shows)', (await triangle.isVisible()) && saveEnabled)
  // Close without saving.
  await page.keyboard.press('Escape')
} catch (err) {
  console.error(`\nFAIL run aborted: ${err.message}`)
  results.push(false)
} finally {
  if (fixtureShiftUuid && adminToken) {
    const res = await api(adminToken, 'DELETE', `/user/duty-schedules/${fixtureShiftUuid}`, { notify_employee: false })
    note(`Cleanup: fixture shift ${fixtureShiftUuid} delete status ${res.status}`)
  }
  if (shiftTypeUuid && adminToken) {
    const res = await api(adminToken, 'DELETE', `/user/shift-types/${shiftTypeUuid}`)
    note(`Cleanup: shift type ${shiftTypeUuid} delete status ${res.status}`)
  }
  if (originalRestSwitch !== null && companyName && adminToken) {
    await setRestSwitch(originalRestSwitch).then(
      () => note(`Cleanup: 11-hour switch back ${originalRestSwitch ? 'on' : 'off'}`),
      (e) => console.error(`   cleanup: ${e.message}`),
    )
  }
  for (const token of [adminToken, employeeToken].filter(Boolean)) {
    await fetch(`${API}/api/auth/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } }).catch(() => {})
  }
  await browser.close()
}

const failed = results.filter((r) => !r).length
console.log(`\n${failed === 0 && results.length > 0 ? 'PASS all checks' : `FAIL ${failed} of ${results.length} checks`}`)
process.exit(failed === 0 && results.length > 0 ? 0 : 1)
