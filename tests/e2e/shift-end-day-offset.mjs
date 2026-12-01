/**
 * Browser E2E: "Standard sluttidspunkt (dag-offset)" on a shift type must make a
 * new shift end that many days after the start day, even when the type's clock
 * times do not cross midnight (e.g. 08:00 -> 08:00 with offset 1, a 24h shift).
 *
 * Before the fix, form-shift.vue only rolled the end date over when
 * time_out < time_in, so 08:00 -> 08:00 ended the same day.
 *
 * The test creates its OWN throwaway shift types through the API, reads the
 * end-date field in the new-shift dialog BEFORE saving (nothing is saved), and
 * deletes the shift types by exact uuid at the end.
 *
 * Env: CO_TOKEN (required, Admin/Manager on a TEST company)
 *      CO_EMPLOYEE_NAME (required, a name on that company's roster)
 *      CO_BASE_URL (default http://localhost:3000)
 *      CO_API_URL  (default http://127.0.0.1:8000)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'

const TOKEN = process.env.CO_TOKEN
const EMPLOYEE_NAME = process.env.CO_EMPLOYEE_NAME
const BASE = process.env.CO_BASE_URL || 'http://localhost:3000'
const API = process.env.CO_API_URL || 'http://127.0.0.1:8000'
const SHOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const NAV_TIMEOUT = Number(process.env.CO_NAV_TIMEOUT || 180000)

if (!TOKEN || !EMPLOYEE_NAME) {
  console.error('Missing CO_TOKEN or CO_EMPLOYEE_NAME. See tests/e2e/README.md.')
  process.exit(2)
}

const results = []
const ok = (name, cond) => { results.push(cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }
const note = (msg) => console.log(`   ${msg}`)

async function api(method, urlPath, body) {
  const res = await fetch(`${API}/api/user${urlPath}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, json: await res.json().catch(() => null) }
}

const NEW_SHIFT_BUTTON = /^(New schedule|Ny vagt|Ny vakt|Ny pass)$/

async function authAs(page) {
  await page.goto(`${BASE}/overview`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/api/user') && r.request().method() === 'GET', { timeout: NAV_TIMEOUT }),
    page.reload({ waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT }),
  ])
}

function parseFlatpickr(value) {
  const m = /^(\d{1,2})\.\s*(\S+)\s+(\d{4})\s+(\d{2}):(\d{2})$/.exec((value || '').trim())
  return m ? { day: Number(m[1]), monthName: m[2], year: Number(m[3]), hhmm: `${m[4]}:${m[5]}` } : null
}

async function readField(page, id) {
  const el = page.locator(`#formDutySchedule #${id}`).first()
  const raw = await el.inputValue()
  return { raw, parsed: parseFlatpickr(raw) }
}

async function openNewShiftDialog(page) {
  const row = page.locator('div.grid-cols-9').filter({ hasText: EMPLOYEE_NAME })
  await row.first().waitFor()
  await row.getByRole('button', { name: NEW_SHIFT_BUTTON }).first().click()
  await page.locator('#formDutySchedule #shift_type').waitFor()
}

async function selectShiftType(page, label) {
  await page.locator('#formDutySchedule #shift_type').first().click()
  const options = page.locator('#shift_type-multiselect-options')
  await options.waitFor()
  const option = options.getByText(label, { exact: true }).first()
  await option.waitFor()
  await option.click()
  await page.waitForTimeout(600)
}

async function readAfterPicking(page, label, shotName) {
  await page.goto(`${BASE}/schedules`, { waitUntil: 'domcontentloaded' })
  await openNewShiftDialog(page)
  await selectShiftType(page, label)
  const start = await readField(page, 'date_time_start')
  const end = await readField(page, 'date_time_end')
  await page.screenshot({ path: `${SHOT}/${shotName}.png`, fullPage: true })
  await page.keyboard.press('Escape')
  return { start, end }
}

// The day difference is computed from real dates so a month boundary does not
// break the comparison.
const MONTHS = { januar: 0, februar: 1, marts: 2, april: 3, maj: 4, juni: 5, juli: 6, august: 7, september: 8, oktober: 9, november: 10, december: 11,
  january: 0, february: 1, march: 2, may: 4, june: 5, july: 6, october: 9 }
function dayNumber(p) {
  const month = MONTHS[p.monthName.toLowerCase()]
  return month === undefined ? null : Math.round(Date.UTC(p.year, month, p.day) / 86400000)
}

const stamp = Date.now().toString().slice(-6)
const TYPES = {
  offset1: { name: `E2E 24h offset1 ${stamp}`, time_in: '08:00', time_out: '08:00', end_time_day_offset: 1 },
  offset2: { name: `E2E 24h offset2 ${stamp}`, time_in: '08:00', time_out: '08:00', end_time_day_offset: 2 },
  offset0: { name: `E2E same-day ${stamp}`, time_in: '08:00', time_out: '16:00', end_time_day_offset: 0 },
  equal0: { name: `E2E 08-08 offset0 ${stamp}`, time_in: '08:00', time_out: '08:00', end_time_day_offset: 0 },
}
const createdTypeUuids = []
const browser = await chromium.launch({ channel: 'chrome', headless: true })

try {
  const me = (await api('GET', '')).json?.data
  if (!me) throw new Error('Could not read /api/user with CO_TOKEN')
  note(`Acting as ${me.firstname} ${me.lastname} (company: ${me.company?.name || '?'})`)

  for (const t of Object.values(TYPES)) {
    const res = await api('POST', '/shift-types', {
      en_name: t.name, dk_name: t.name, color: '#34d399',
      time_in: t.time_in, time_out: t.time_out, end_time_day_offset: t.end_time_day_offset,
    })
    const uuid = res.json?.data?.uuid
    if (!uuid) throw new Error(`Could not create shift type "${t.name}" (status ${res.status}): ${JSON.stringify(res.json)?.slice(0, 300)}`)
    createdTypeUuids.push(uuid)
  }
  note(`Created ${createdTypeUuids.length} throwaway shift types`)

  const page = await browser.newPage()
  page.setDefaultTimeout(30000)
  await authAs(page)

  const gap = (r) => (r.start.parsed && r.end.parsed ? dayNumber(r.end.parsed) - dayNumber(r.start.parsed) : null)

  const a = await readAfterPicking(page, TYPES.offset1.name, 'shift-offset-01-offset1')
  note(`08:00-08:00 offset 1: start="${a.start.raw}" end="${a.end.raw}"`)
  ok('offset 1 (08:00 -> 08:00): the shift ends 1 day after the start', gap(a) === 1)
  ok('offset 1: the end time is 08:00', a.end.parsed?.hhmm === '08:00')

  const b = await readAfterPicking(page, TYPES.offset2.name, 'shift-offset-02-offset2')
  note(`08:00-08:00 offset 2: start="${b.start.raw}" end="${b.end.raw}"`)
  ok('offset 2: the shift ends 2 days after the start', gap(b) === 2)

  const c = await readAfterPicking(page, TYPES.offset0.name, 'shift-offset-03-sameday')
  note(`08:00-16:00 offset 0: start="${c.start.raw}" end="${c.end.raw}"`)
  ok('offset 0 (08:00 -> 16:00): the shift stays on the same day', gap(c) === 0)

  const d = await readAfterPicking(page, TYPES.equal0.name, 'shift-offset-04-equal-times')
  note(`08:00-08:00 offset 0: start="${d.start.raw}" end="${d.end.raw}"`)
  ok('offset 0 with equal times: stays on the same day (unchanged behaviour)', gap(d) === 0)
} catch (err) {
  console.error('\n❌ Run aborted:', err.message)
  results.push(false)
} finally {
  for (const uuid of createdTypeUuids) {
    const res = await api('DELETE', `/shift-types/${uuid}`)
    if (res.status < 200 || res.status >= 300) console.warn(`   cleanup: could not delete shift type ${uuid} (status ${res.status})`)
  }
  note(`Cleanup: removed ${createdTypeUuids.length} throwaway shift types`)
  await browser.close()
}

const failed = results.filter((r) => !r).length
console.log(`\n${failed === 0 ? '✅ all checks passed' : `❌ ${failed} of ${results.length} checks failed`}`)
process.exit(failed === 0 ? 0 : 1)
