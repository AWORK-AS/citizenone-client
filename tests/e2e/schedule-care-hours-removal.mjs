/**
 * Browser E2E: turning off "Borger på en vagt giver indsatstimer" (Settings ->
 * Company -> Øvrigt & integrationer) asks for confirmation first, then also
 * removes the intervention hours the duty schedule already made.
 *
 * One phase per run, so the caller can look at the database in between:
 *   CO_PHASE=cancel   switch off -> Save -> dialog appears -> Cancel; nothing saved
 *   CO_PHASE=confirm  switch off -> Save -> dialog appears -> Confirm; saved, and
 *                     a message says how many hours were removed and kept
 *
 * Env: CO_TOKEN (required, Admin on a TEST company)
 *      CO_PHASE  (cancel | confirm, required)
 *      CO_BASE_URL (default http://localhost:3000)
 *      CO_API_URL  (default http://127.0.0.1:8000)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'

const TOKEN = process.env.CO_TOKEN
const PHASE = process.env.CO_PHASE
const BASE = process.env.CO_BASE_URL || 'http://localhost:3000'
const API = process.env.CO_API_URL || 'http://127.0.0.1:8000'
const SHOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const NAV_TIMEOUT = Number(process.env.CO_NAV_TIMEOUT || 180000)

if (!TOKEN || !['cancel', 'confirm'].includes(PHASE)) {
  console.error('Missing CO_TOKEN, or CO_PHASE is not cancel|confirm. See tests/e2e/README.md.')
  process.exit(2)
}

const SWITCH_LABEL = /Borger på en vagt giver indsatstimer|Citizens on a shift give intervention hours|Borger på en vakt gir tiltakstimer|Borgare på ett pass ger insatstimmar/
const DIALOG_TITLE = /Fjern indsatstimer fra vagtplanen\?|Remove intervention hours from the duty schedule\?|Fjerne tiltakstimer fra vaktplanen\?|Ta bort insatstimmar från schemat\?/
const CANCEL = /^(Cancel|Annuller|Avbryt)$/
const CONFIRM = /^(Confirm|Bekræft|Bekreft|Bekräfta)$/
const SECTION_OTHER = /Øvrigt & integrationer|Other & integrations|Annet og integrasjoner|Övrigt och integrationer|Övrigt & integrationer/

const results = []
const ok = (name, cond) => { results.push(cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }
const note = (msg) => console.log(`   ${msg}`)

async function me() {
  const res = await fetch(`${API}/api/user`, { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' } })
  return (await res.json())?.data
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
let page
try {
  const before = await me()
  note(`Acting as company "${before?.company?.name}", switch before: ${before?.company?.schedule_registers_care_hours_enabled}`)

  page = await browser.newPage({ viewport: { width: 1400, height: 1000 } })
  page.setDefaultTimeout(30000)
  await page.goto(`${BASE}/overview`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/api/user') && r.request().method() === 'GET', { timeout: NAV_TIMEOUT }),
    page.reload({ waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT }),
  ])
  await page.goto(`${BASE}/settings/company`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })

  // A one-off "We have tidied up here" tour popup covers the page for a user who
  // has not dismissed it; it hides everything behind it from the accessibility tree.
  const gotIt = page.getByRole('button', { name: /^(Got it|Forstået|Greit|Uppfattat)$/ })
  await gotIt.first().waitFor({ timeout: 8000 }).then(() => gotIt.first().click()).catch(() => {})

  const toggle = page.getByRole('switch', { name: SWITCH_LABEL })
  if (!(await toggle.first().isVisible().catch(() => false))) {
    await page.getByRole('button', { name: SECTION_OTHER }).first().click()
  }
  await toggle.first().waitFor()
  ok('the switch is on to begin with', (await toggle.first().getAttribute('aria-checked')) === 'true')

  await toggle.first().click()
  ok('the switch is now off', (await toggle.first().getAttribute('aria-checked')) === 'false')

  // The page has two Save buttons (company settings, then Modules); the first one saves this form.
  const saveButton = page.getByRole('button', { name: /^(Save|Gem|Lagre|Spara)$/ }).first()
  await saveButton.click()
  const dialogTitle = page.getByText(DIALOG_TITLE).first()
  await dialogTitle.waitFor()
  ok('saving with the switch off asks for confirmation first', await dialogTitle.isVisible())
  await page.screenshot({ path: `${SHOT}/care-hours-removal-${PHASE}-dialog.png`, fullPage: true })

  if (PHASE === 'cancel') {
    await page.getByRole('button', { name: CANCEL }).last().click()
    await page.waitForTimeout(1500)
    const after = await me()
    ok('Cancel: nothing was saved (switch still on)', after?.company?.schedule_registers_care_hours_enabled !== false)
  } else {
    const [saveRes] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/api/user/company/update/details') && r.request().method() === 'PUT'),
      page.getByRole('button', { name: CONFIRM }).last().click(),
    ])
    ok('Confirm: the save went through', saveRes.status() >= 200 && saveRes.status() < 300)
    const body = await saveRes.json().catch(() => null)
    note(`care_hours_removal in response: ${JSON.stringify(body?.care_hours_removal)}`)
    ok('Confirm: the response says how many hours were removed and kept',
      Number.isInteger(body?.care_hours_removal?.removed) && Number.isInteger(body?.care_hours_removal?.kept))
    await page.waitForTimeout(1200)
    await page.screenshot({ path: `${SHOT}/care-hours-removal-${PHASE}-result.png`, fullPage: true })
    const after = await me()
    ok('Confirm: the switch is saved as off', after?.company?.schedule_registers_care_hours_enabled === false)
  }
} catch (err) {
  console.error('\n❌ Run aborted:', err.message)
  results.push(false)
  if (page) {
    await page.screenshot({ path: `${SHOT}/care-hours-removal-${PHASE}-aborted.png`, fullPage: true }).catch(() => {})
    console.error(`   url: ${page.url()}`)
    console.error(`   buttons: ${JSON.stringify(await page.getByRole('button').allInnerTexts().then((t) => t.map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 25)).catch(() => []))}`)
  }
} finally {
  await browser.close()
}

const failed = results.filter((r) => !r).length
console.log(`\n${failed === 0 ? '✅ all checks passed' : `❌ ${failed} of ${results.length} checks failed`}`)
process.exit(failed === 0 ? 0 : 1)
