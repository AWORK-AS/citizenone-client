/**
 * Browser E2E: "Assign citizens" on an employee (Employees -> view details ->
 * Assigned citizens -> Assign) must not list an archived citizen next to the
 * active one it was replaced by, unless the company switch
 * "Also show archived citizens when assigning a citizen to an employee"
 * (Settings -> Company -> Other & integrations) is on.
 *
 * Needs two seeded citizens in the test company, named "<prefix> Jakobsen"
 * (archived) and "<prefix> Jacobsen" (active). The test only reads the dropdown
 * and flips the company switch; it restores the switch at the end.
 *
 * Env: CO_TOKEN (Admin on a TEST company), CO_EMPLOYEE_UUID, CO_NAME_PREFIX
 *      (default "E2E-Chris"), CO_BASE_URL (default http://localhost:3000),
 *      CO_API_URL (default http://127.0.0.1:8000)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'

const TOKEN = process.env.CO_TOKEN
const EMPLOYEE = process.env.CO_EMPLOYEE_UUID
const PREFIX = process.env.CO_NAME_PREFIX || 'E2E-Chris'
const BASE = process.env.CO_BASE_URL || 'http://localhost:3000'
const API = process.env.CO_API_URL || 'http://127.0.0.1:8000'
const SHOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const NAV_TIMEOUT = Number(process.env.CO_NAV_TIMEOUT || 180000)

if (!TOKEN || !EMPLOYEE) {
  console.error('Missing CO_TOKEN or CO_EMPLOYEE_UUID.')
  process.exit(2)
}

const SWITCH_LABEL = /Also show archived citizens|Vis også arkiverede borgere|Vis også arkiverte borgere|Visa även arkiverade borgare/i
const SECTION_OTHER = /Other & integrations|Øvrigt & integrationer|Annet & integrasjoner|Övrigt & integrationer/
const GOT_IT = /^(Got it|Forstået|Greit|Uppfattat)$/
const ASSIGNED_BUTTON = /Assigned|Tildelte|Tilordnede|Tilldelade/i
const ASSIGN_BUTTON = /^\s*(Assign|Tildel|Tilordne|Tilldela)\s/i

const results = []
const ok = (name, cond) => { results.push(cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }
const note = (m) => console.log(`   ${m}`)

async function api(method, urlPath, body) {
  const res = await fetch(`${API}/api/user${urlPath}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, json: await res.json().catch(() => null) }
}

async function offeredByApi() {
  const res = await api('GET', `/citizens/all/assignee/list?department=&user_uuid=${EMPLOYEE}`)
  return (res.json?.data || [])
    .map((c) => `${c.firstname} ${c.lastname || ''}`.trim())
    .filter((n) => n.startsWith(PREFIX))
    .sort()
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
let page
try {
  const me = (await api('GET', '')).json?.data
  if (!me) throw new Error('Could not read /api/user with CO_TOKEN')
  const startedWith = me.company?.assign_citizens_include_archived === true
  note(`Acting in company "${me.company?.name}", switch before: ${startedWith}`)
  if (startedWith) {
    throw new Error('The switch is already on; set it to off first so the test starts from the default.')
  }

  page = await browser.newPage({ viewport: { width: 1400, height: 1000 } })
  page.setDefaultTimeout(30000)
  await page.goto(`${BASE}/overview`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/api/user') && r.request().method() === 'GET', { timeout: NAV_TIMEOUT }),
    page.reload({ waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT }),
  ])

  async function dismissTour() {
    const gotIt = page.getByRole('button', { name: GOT_IT })
    await gotIt.first().waitFor({ timeout: 6000 }).then(() => gotIt.first().click()).catch(() => {})
  }

  // Opens the employee's "Assign citizens" dialog and returns the names offered
  // for the prefix, as the planner would see them after typing it.
  async function optionsInDialog(shotName) {
    await page.goto(`${BASE}/employees/${EMPLOYEE}/view-details`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
    await dismissTour()
    await page.getByRole('button', { name: ASSIGNED_BUTTON }).first().click()
    await page.getByRole('button', { name: ASSIGN_BUTTON }).first().click()
    const select = page.locator('#citizens')
    await select.waitFor()
    await page.waitForTimeout(1200) // the list is fetched when the dialog opens
    await select.click()
    await page.keyboard.type(PREFIX)
    await page.waitForTimeout(500)
    const options = page.locator('#formGroupMember ul li')
    const names = (await options.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean).sort()
    await page.screenshot({ path: `${SHOT}/assign-citizens-${shotName}.png` })
    return names
  }

  async function setSwitch(on) {
    await page.goto(`${BASE}/settings/company`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
    await dismissTour()
    const toggle = page.getByRole('switch', { name: SWITCH_LABEL })
    if (!(await toggle.first().isVisible().catch(() => false))) {
      await page.getByRole('button', { name: SECTION_OTHER }).first().click()
    }
    await toggle.first().waitFor()
    const isOn = (await toggle.first().getAttribute('aria-checked')) === 'true'
    if (isOn !== on) await toggle.first().click()
    ok(`switch is ${on ? 'on' : 'off'} in the form`, (await toggle.first().getAttribute('aria-checked')) === String(on))
    const [saveRes] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/api/user/company/update/details') && r.request().method() === 'PUT'),
      // After a change a floating "unsaved changes" bar adds a second Save button outside the form;
      // the one inside the form is the real submit.
      page.locator('form').getByRole('button', { name: /^(Save|Gem|Lagre|Spara)$/ }).first().click(),
    ])
    const body = await saveRes.json().catch(() => null)
    ok(`saving works and the response says ${on}`, saveRes.status() === 200 && body?.data?.assign_citizens_include_archived === on)
  }

  // 1. Default (off): the API and the dialog both offer only the active citizen.
  const apiOff = await offeredByApi()
  note(`API, switch off: ${JSON.stringify(apiOff)}`)
  ok('API, switch off: only the active citizen is offered', apiOff.length === 1 && apiOff[0].endsWith('Jacobsen'))

  const uiOff = await optionsInDialog('1-off')
  note(`dialog, switch off: ${JSON.stringify(uiOff)}`)
  ok('dialog, switch off: exactly one option, the active citizen', uiOff.length === 1 && uiOff[0].endsWith('Jacobsen'))

  // 2. Switch on in Settings -> Company: both are offered again.
  await setSwitch(true)
  const apiOn = await offeredByApi()
  ok('API, switch on: both citizens are offered', apiOn.length === 2)
  const uiOn = await optionsInDialog('2-on')
  note(`dialog, switch on: ${JSON.stringify(uiOn)}`)
  ok('dialog, switch on: both Jakobsen and Jacobsen are offered', uiOn.length === 2 && uiOn.some((n) => n.endsWith('Jakobsen')) && uiOn.some((n) => n.endsWith('Jacobsen')))

  // 3. Back off: the choice is saved, shown after a reload, and takes effect.
  await setSwitch(false)
  await page.reload({ waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
  await dismissTour()
  const toggle = page.getByRole('switch', { name: SWITCH_LABEL })
  if (!(await toggle.first().isVisible().catch(() => false))) {
    await page.getByRole('button', { name: SECTION_OTHER }).first().click()
  }
  await toggle.first().waitFor()
  ok('after a reload the switch still shows off', (await toggle.first().getAttribute('aria-checked')) === 'false')
  const uiOffAgain = await optionsInDialog('3-off-again')
  ok('dialog, switch off again: exactly one option', uiOffAgain.length === 1)
} catch (err) {
  console.error('\n❌ Run aborted:', err.message)
  results.push(false)
  if (page) await page.screenshot({ path: `${SHOT}/assign-citizens-aborted.png`, fullPage: true }).catch(() => {})
} finally {
  // Leave the company as it was: the switch off.
  const after = (await api('GET', '')).json?.data
  if (after?.company?.assign_citizens_include_archived === true) {
    await api('PUT', '/company/update/details', { name: after.company.name, assign_citizens_include_archived: false })
    note('cleanup: switch put back to off')
  }
  await browser.close()
}

const failed = results.filter((r) => !r).length
console.log(`\n${failed === 0 ? '✅ all checks passed' : `❌ ${failed} of ${results.length} checks failed`}`)
process.exit(failed === 0 ? 0 : 1)
