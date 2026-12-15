/**
 * Browser E2E for the Nordbasen wish (Tim Thomsen): "Er det muligt at man i
 * kalender kan se hvilken borger man skal møde ved?". The month grid showed a
 * shift only as its type ("Døgn") and start time; it now also shows the
 * citizens on the shift ("Døgn · Anna Jensen"), and so does the tooltip.
 *
 * In Kalender (/calendar), Måned, with "Vis vagter" on:
 *   C1 the chip of a shift with a citizen shows the shift type and the citizen's name
 *   C2 its tooltip names the citizen too
 *
 * Setup and cleanup go through the API: one shift today for the token's own
 * user (the calendar shows your own shifts), linked to one citizen and not
 * registering care hours, deleted again at the end.
 *
 * Run:  see tests/e2e/README.md
 * Env:  CO_TOKEN (required, an Admin)
 *       CO_BASE_URL (default http://localhost:3000)
 *       CO_API_URL (default http://127.0.0.1:8000)
 *       CO_NAV_TIMEOUT (optional, ms; default 180000)
 */
import { chromium } from 'playwright-core'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import path from 'path'

const TOKEN = process.env.CO_TOKEN
const BASE = process.env.CO_BASE_URL || 'http://localhost:3000'
const API = process.env.CO_API_URL || 'http://127.0.0.1:8000'
const NAV_TIMEOUT = Number(process.env.CO_NAV_TIMEOUT || 180000)
const HERE = path.dirname(fileURLToPath(import.meta.url))
const SHOT = path.join(HERE, 'screenshots')

if (!TOKEN) {
  console.error('Missing CO_TOKEN. See tests/e2e/README.md.')
  process.exit(2)
}

const results = []
const ok = (name, cond) => { results.push(cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }
const note = (msg) => console.log(`   ${msg}`)

// Labels in all four languages, so the user's locale does not matter.
const LANGS = ['dk', 'en', 'no', 'sv'].map((l) => JSON.parse(readFileSync(path.join(HERE, `../../lang/${l}.json`), 'utf8')))
const texts = (key) => LANGS.map((j) => key.split('.').reduce((o, k) => o?.[k], j)).filter(Boolean)
const MONTH = texts('calendar.view.month')
const SHOW_SHIFTS = texts('events.showShifts')

async function api(method, urlPath, body) {
  const url = new URL(`${API}/api/user${urlPath}`)
  if (method === 'GET' && body) for (const [k, v] of Object.entries(body)) url.searchParams.set(k, v)
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: method !== 'GET' && body ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, json: await res.json().catch(() => null) }
}

const pad = (n) => String(n).padStart(2, '0')
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const created = []
let browser
let currentPage

try {
  // --- Setup: me, a citizen, a shift type, and one shift today -----------------
  const meRes = await api('GET', '')
  const me = meRes.json?.data ?? meRes.json
  if (!me?.uuid) throw new Error(`current user: ${meRes.status} ${JSON.stringify(meRes.json)?.slice(0, 200)}`)

  const citizensRes = await api('GET', '/citizens', { page: 1, page_length: 10 })
  const citizen = (citizensRes.json?.data ?? []).find((c) => c?.uuid && c?.firstname)
  if (!citizen) throw new Error(`no citizen: ${citizensRes.status}`)
  const citizenName = `${citizen.firstname} ${citizen.lastname ?? ''}`.trim()

  const types = await api('GET', '/shift-types', { page: 1, page_length: 50 })
  const shiftType = (types.json?.data ?? []).find((t) => t.time_in && t.time_out && t.time_in < t.time_out) ?? types.json?.data?.[0]
  if (!shiftType) throw new Error('No shift type found.')

  const today = ymd(new Date())
  const departmentUuid = me.departments?.[0]?.uuid ?? citizen.departments?.[0]?.uuid
  const make = await api('POST', '/duty-schedules', {
    user_uuid: me.uuid,
    shift_type_uuid: shiftType.uuid,
    date_time_start: `${today} 08:00`,
    date_time_end: `${today} 16:00`,
    department_uuid: departmentUuid ? [departmentUuid] : [],
    citizen_uuid: [citizen.uuid],
    registers_care_hours: false,
  })
  if (make.status !== 200) throw new Error(`create shift: ${make.status} ${JSON.stringify(make.json)?.slice(0, 300)}`)
  for (const s of make.json?.data ?? []) if (s?.uuid) created.push(s.uuid)
  note(`shift ${created.join(', ')} on ${today} for ${me.firstname ?? me.uuid}, citizen "${citizenName}"`)

  // --- Browser ----------------------------------------------------------------
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } })
  currentPage = page

  await page.goto(`${BASE}/overview`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
  await page.goto(`${BASE}/calendar`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })

  await page.getByRole('button', { name: new RegExp(`^(${MONTH.join('|')})$`) }).first().click({ timeout: NAV_TIMEOUT })
  const shiftsSwitch = page.locator('div.flex.items-center.gap-x-2', { hasText: new RegExp(SHOW_SHIFTS.join('|')) }).getByRole('switch').first()
  await shiftsSwitch.click({ timeout: 30000 })

  const chip = page.locator('[data-testid="shift-chip-label"]', { hasText: citizenName }).first()
  await chip.waitFor({ state: 'visible', timeout: 30000 }).catch(() => {})

  const chipText = (await chip.textContent().catch(() => '')) ?? ''
  ok(`C1 the chip shows the shift type and the citizen: "${chipText.replace(/\s+/g, ' ').trim()}"`,
    chipText.includes(citizenName) && chipText.includes('·'))

  const tooltip = (await chip.locator('xpath=..').getAttribute('title').catch(() => '')) ?? ''
  ok(`C2 the tooltip names the citizen: "${tooltip}"`, tooltip.includes(citizenName))
} catch (error) {
  console.error(`❌ ${error.message}`)
  results.push(false)
  await currentPage?.screenshot({ path: path.join(SHOT, 'calendar-shift-citizen-failed.png'), fullPage: true }).catch(() => {})
} finally {
  await browser?.close()
  for (const uuid of created) {
    const del = await api('DELETE', `/duty-schedules/${uuid}`, {})
    note(`cleanup ${uuid}: ${del.status}`)
  }
}

const passed = results.filter(Boolean).length
console.log(`\n${passed}/${results.length} passed`)
process.exit(results.length > 0 && passed === results.length ? 0 : 1)
