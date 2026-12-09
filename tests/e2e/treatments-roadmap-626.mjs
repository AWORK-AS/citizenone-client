/**
 * Browser E2E for Roadmap #626 (Behandlinger: skabeloner og forbedringer).
 *
 *  1. Treatment templates carry default values (title, care area, score) next
 *     to their required/optional settings; picking the template prefills them
 *     and a required field is enforced.
 *  2. The citizen's treatment list shows clear Active / Overdue / Completed
 *     badges, with status tabs + counts.
 *  3. The nursing-area overview links each open treatment, offers "See
 *     treatments" (filtered by area) and "New treatment" (area preselected).
 *  4. The dashboard's "Active treatments" card opens /treatments, a list of
 *     every citizen's treatments whose counts match the card.
 *  5. Edge: a user without create permission gets no "New treatment" button.
 *
 * Self-restoring: the template and treatments it creates are deleted by uuid.
 * Runs on Playwright's bundled Chromium (not system Chrome).
 *
 * Env: CO_TOKEN (admin), CO_TOKEN_LIMITED (user without create_citizen_health),
 *      CO_CITIZEN_UUID, CO_BASE_URL (default http://localhost:3000),
 *      CO_API_URL (default http://127.0.0.1:8000)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'

const TOKEN = process.env.CO_TOKEN
const TOKEN_LIMITED = process.env.CO_TOKEN_LIMITED
const CITIZEN_UUID = process.env.CO_CITIZEN_UUID
const BASE = process.env.CO_BASE_URL || 'http://localhost:3000'
const API = process.env.CO_API_URL || 'http://127.0.0.1:8000'
const SHOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')

if (!TOKEN || !CITIZEN_UUID) {
  console.error('Missing CO_TOKEN and/or CO_CITIZEN_UUID.')
  process.exit(2)
}

const results = []
const ok = (name, cond) => { results.push(!!cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }

async function api(method, urlPath, body, token = TOKEN) {
  const res = await fetch(`${API}/api/user${urlPath}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, json: await res.json().catch(() => null) }
}

const day = (offset) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

const NUTRITION = /Ernæring|Nutrition|Näring/i
const SLEEP = /Søvn|Sleep|Sömn/i
const MARK = `E2E626-${Date.now()}`
const created = { template: null, treatments: [] }

const browser = await chromium.launch({ headless: true })
const consoleErrors = []

async function newPage(token) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.setDefaultTimeout(20000)
  page.on('pageerror', (err) => consoleErrors.push('pageerror: ' + err.message))
  await page.goto(`${BASE}/settings/profile`, { waitUntil: 'domcontentloaded' })
  await page.evaluate((t) => localStorage.setItem('_token', t), token)
  return page
}

// In-app navigation (deep links can bounce on a cold boot): load a page that
// boots the app, then push the route through the Nuxt router.
async function goto(page, url) {
  await page.evaluate((u) => window.useNuxtApp ? window.useNuxtApp().$router.push(u) : null, url).catch(() => null)
  if (!page.url().endsWith(url)) {
    const nuxtPushed = await page.evaluate(async (u) => {
      const app = document.querySelector('#__nuxt')?.__vue_app__
      if (!app) return false
      await app.config.globalProperties.$router.push(u)
      return true
    }, url)
    if (!nuxtPushed) await page.goto(`${BASE}${url}`, { waitUntil: 'domcontentloaded' })
  }
  await page.waitForLoadState('networkidle').catch(() => null)
}

// FormSelect is a vueform Multiselect: find it by its FormLabel's `for`.
const msel = (scope, id) => scope.locator(`div.space-y-1:has(label[for="${id}"]) .multiselect`).first()
const mselText = async (scope, id) => ((await msel(scope, id).locator('.multiselect-single-label').innerText().catch(() => '')) || '').trim()
async function mselPick(scope, id, label) {
  await msel(scope, id).click()
  await msel(scope, id).locator('.multiselect-option', { hasText: label }).first().click()
}
// Click a status tab and wait for the list request it triggers.
async function clickAndWaitList(page, locator) {
  await Promise.all([
    page.waitForResponse((r) => /\/user\/treatments(\/company\/list)?\?/.test(r.url()) && r.request().method() === 'GET'),
    locator.click(),
  ])
  await page.waitForTimeout(400)
}

try {
  // ---- Setup via API -------------------------------------------------------
  const tpl = await api('POST', '/treatment-templates', {
    name: `${MARK} template`,
    title: 'required', area_type: 'optional', completion_date: 'optional', score: 'optional', description: 'optional',
    default_name: `${MARK} default title`, default_area_type: 'nutrition', default_score: 3,
  })
  created.template = tpl.json?.data?.uuid
  ok('Template with default values saved via API', tpl.status < 300 && tpl.json?.data?.default_area_type === 'nutrition')

  const mk = async (body) => {
    const r = await api('POST', '/treatments', { citizen_uuid: CITIZEN_UUID, ...body })
    if (r.json?.data?.uuid) created.treatments.push(r.json.data.uuid)
    return r.json?.data
  }
  const active = await mk({ name: `${MARK} active`, area_type: 'sleep_and_rest', completion_date: day(10) })
  const overdue = await mk({ name: `${MARK} overdue`, area_type: 'nutrition', completion_date: day(-5) })
  const done = await mk({ name: `${MARK} done`, area_type: 'nutrition', completion_date: day(-20) })
  await api('PUT', `/treatments/${done.uuid}`, { name: done.name, area_type: 'nutrition', completion_date: day(-20), is_completed: true, date_completed: day(-1) })
  ok('Three setup treatments created (active, overdue, completed)', !!(active && overdue && done))

  const page = await newPage(TOKEN)

  // ---- 1. Template settings show the defaults -----------------------------
  await goto(page, `/settings/treatment-templates/${created.template}/edit`)
  await page.getByTestId('template-defaults').waitFor()
  ok('Template edit page shows the default title', await page.locator('#default_name').inputValue() === `${MARK} default title`)
  await page.keyboard.press('Escape') // close any app popup over the page
  await page.waitForTimeout(500)
  await page.getByTestId('template-defaults').scrollIntoViewIfNeeded()
  await page.screenshot({ path: `${SHOT}/t626-01-template-defaults.png` })

  // ---- 2. Citizen list: tabs, badges --------------------------------------
  await goto(page, `/citizens/${CITIZEN_UUID}/timeline`)
  await goto(page, `/citizens/${CITIZEN_UUID}/nursing-areas?open=treatments`)
  const tabs = page.getByTestId('treatment-status-tabs')
  await tabs.waitFor()
  const card = (uuid) => page.locator(`[data-treatment-uuid="${uuid}"]`)
  await card(overdue.uuid).waitFor()
  ok('Overdue treatment has a red "overdue" badge', await card(overdue.uuid).locator('[data-state="overdue"]').count() === 1)
  ok('Active treatment has an "active" badge', await card(active.uuid).locator('[data-state="active"]').count() === 1)
  ok('Completed treatment has a "completed" badge', await card(done.uuid).locator('[data-state="completed"]').count() === 1)
  await page.screenshot({ path: `${SHOT}/t626-02-list-all.png`, fullPage: true })

  await clickAndWaitList(page, tabs.locator('[data-status="overdue"]'))
  const overdueStates = await page.locator('[data-treatment-uuid] [data-state]').evaluateAll((els) => els.map((e) => e.dataset.state))
  ok('"Overdue" tab lists only overdue treatments', overdueStates.length > 0 && overdueStates.every((s) => s === 'overdue') && await card(overdue.uuid).count() === 1)
  await clickAndWaitList(page, tabs.locator('[data-status="completed"]'))
  const doneStates = await page.locator('[data-treatment-uuid] [data-state]').evaluateAll((els) => els.map((e) => e.dataset.state))
  ok('"Completed" tab lists only completed treatments', doneStates.length > 0 && doneStates.every((s) => s === 'completed'))
  const apiCounts = (await api('GET', `/treatments?citizen_uuid=${CITIZEN_UUID}`)).json?.counts
  const tabOverdue = (await tabs.locator('[data-status="overdue"]').innerText()).match(/\d+/)?.[0]
  ok('Tab count matches the API count', apiCounts && Number(tabOverdue) === apiCounts.overdue)
  await page.screenshot({ path: `${SHOT}/t626-03-list-completed-tab.png`, fullPage: true })

  // "Markér som afsluttet" label in the edit form (user language)
  await clickAndWaitList(page, tabs.locator('[data-status="active"]'))
  await card(overdue.uuid).locator('button').nth(1).click()
  const completedLabel = await page.getByText(/Mark as completed|Markér som afsluttet|Markér som avsluttet|Markera som avslutad/).count()
  ok('Edit form shows the "Mark as completed" label', completedLabel > 0)
  await page.screenshot({ path: `${SHOT}/t626-04-edit-mark-completed.png`, fullPage: true })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)

  // ---- 3. New treatment from a template -----------------------------------
  await clickAndWaitList(page, tabs.locator('[data-status="all"]'))
  await page.locator('#treatments-disclosure button', { hasText: /New treatment|Ny behandling/ }).first().click()
  const dialog = page.getByRole('dialog')
  await msel(dialog, 'template_uuid').waitFor()
  await mselPick(dialog, 'template_uuid', `${MARK} template`)
  await page.waitForTimeout(400)
  ok('Template prefills the default title', await dialog.locator('#name').inputValue() === `${MARK} default title`)
  ok('Template prefills the default care area', NUTRITION.test(await mselText(dialog, 'area_type')))
  ok('Template prefills the default score', (await dialog.locator('.multiselect-single-label').allInnerTexts()).some((x) => /^\s*3\./.test(x)))
  await page.screenshot({ path: `${SHOT}/t626-05-new-from-template.png` })

  await dialog.locator('#name').fill('')
  let posted = false
  const onReq = (r) => { if (r.url().endsWith('/user/treatments') && r.method() === 'POST') posted = true }
  page.on('request', onReq)
  await dialog.getByRole('button', { name: /^(Save|Gem|Lagre|Spara)$/ }).click()
  await page.waitForTimeout(800)
  ok('Required title (from template) blocks saving when empty', !posted)
  page.off('request', onReq)

  await dialog.locator('#name').fill(`${MARK} from template`)
  const [resp] = await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/user/treatments') && r.request().method() === 'POST'),
    dialog.getByRole('button', { name: /^(Save|Gem|Lagre|Spara)$/ }).click(),
  ])
  const newJson = await resp.json().catch(() => null)
  if (newJson?.data?.uuid) created.treatments.push(newJson.data.uuid)
  ok('Treatment created from template (2xx, template linked, area from default)',
    resp.status() < 300 && newJson?.data?.template_id && newJson?.data?.area_type === 'nutrition')

  // ---- 4. Nursing-area overview links -------------------------------------
  await goto(page, `/citizens/${CITIZEN_UUID}/nursing-areas`)
  const nutrition = page.locator('[data-area="nutrition"]')
  await nutrition.waitFor()
  await nutrition.click()
  await nutrition.getByTestId('area-treatment-link').filter({ hasText: overdue.name }).click()
  await page.waitForURL(/treatment=/)
  await page.waitForTimeout(1500)
  ok('Clicking a treatment in an area opens its statuses', await page.getByRole('dialog').count() > 0 && /treatment=/.test(page.url()))
  await page.screenshot({ path: `${SHOT}/t626-06-area-treatment-link.png`, fullPage: true })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)

  await Promise.all([
    page.waitForResponse((r) => /\/user\/treatments\?.*area_type=nutrition/.test(r.url())),
    page.locator('[data-area="nutrition"]').getByTestId('area-view-treatments').click(),
  ])
  await page.getByTestId('treatment-area-filter').waitFor()
  await page.waitForTimeout(500)
  const listed = await page.locator('#treatments-disclosure [data-treatment-uuid]').evaluateAll((els) => els.map((e) => e.dataset.treatmentUuid))
  ok('"See treatments" filters the list to the area', listed.includes(overdue.uuid) && !listed.includes(active.uuid))
  await page.screenshot({ path: `${SHOT}/t626-07-area-filtered.png`, fullPage: true })

  await page.locator('[data-area="sleep_and_rest"]').getByTestId('area-new-treatment').click()
  await msel(page.getByRole('dialog'), 'area_type').waitFor()
  await page.waitForTimeout(400)
  ok('"New treatment" from an area preselects that area', SLEEP.test(await mselText(page.getByRole('dialog'), 'area_type')))
  await page.screenshot({ path: `${SHOT}/t626-08-area-new-treatment.png` })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)

  // ---- 5. Dashboard card -> /treatments -----------------------------------
  await goto(page, '/overview')
  await page.waitForTimeout(1500)
  const companyCounts = (await api('GET', '/treatments/company/list?status=active&per_page=1')).json?.counts
  const dashCard = page.getByTestId('active-treatments-card')
  if (await dashCard.count()) {
    // CountUp animates the number in; wait for it to settle on the API count.
    const settled = await page.waitForFunction(
      ([sel, n]) => document.querySelector(sel)?.innerText.match(/\d+/)?.[0] === String(n),
      ['[data-testid="active-treatments-card"]', companyCounts.active], { timeout: 8000 },
    ).then(() => true).catch(() => false)
    ok('Dashboard card shows the company-wide active count', settled)
    await dashCard.screenshot({ path: `${SHOT}/t626-09-dashboard-card.png` })
    await dashCard.click()
    await page.waitForURL(/\/treatments\?status=active/)
    ok('Clicking the card opens /treatments filtered to active', true)
  } else {
    console.log('ℹ️  "Treatments" box is hidden on this user\'s dashboard layout; opening /treatments directly')
    await goto(page, '/treatments?status=active')
  }
  const summary = page.getByTestId('treatments-summary')
  await summary.waitFor()
  await page.waitForResponse((r) => r.url().includes('/treatments/company/list')).catch(() => null)
  await page.locator('tbody [data-state]').first().waitFor().catch(() => null)
  const summaryActive = await summary.locator('[data-status="active"] [data-testid="summary-count"]').innerText()
  ok('/treatments summary matches API counts', Number(summaryActive) === companyCounts.active)
  const rowStates = await page.locator('tbody [data-state]').evaluateAll((els) => els.map((e) => e.dataset.state))
  ok('/treatments (active) lists only open treatments', rowStates.length > 0 && rowStates.every((s) => s === 'active' || s === 'overdue'))
  await page.screenshot({ path: `${SHOT}/t626-10-treatments-page.png`, fullPage: true })

  await clickAndWaitList(page, summary.locator('[data-status="overdue"]'))
  const overdueRows = await page.locator('tbody [data-state]').evaluateAll((els) => els.map((e) => e.dataset.state))
  ok('/treatments overdue filter', overdueRows.length > 0 && overdueRows.every((s) => s === 'overdue'))
  await page.locator(`tbody [data-treatment-uuid="${overdue.uuid}"]`).click()
  await page.waitForURL(new RegExp(`/citizens/${CITIZEN_UUID}/nursing-areas.*treatment=${overdue.uuid}`))
  ok('Row click lands on the citizen\'s treatment', true)
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `${SHOT}/t626-11-row-click.png`, fullPage: true })

  // ---- 6. Edge: user without create permission ----------------------------
  if (TOKEN_LIMITED) {
    const limited = await newPage(TOKEN_LIMITED)
    const visible = await api('GET', `/treatments?citizen_uuid=${CITIZEN_UUID}`, null, TOKEN_LIMITED)
    await goto(limited, '/overview')
    await goto(limited, `/citizens/${CITIZEN_UUID}/nursing-areas`)
    await limited.waitForTimeout(2500)
    ok('Limited user sees no "New treatment" in area cards', await limited.getByTestId('area-new-treatment').count() === 0)
    ok('Limited user sees no "New treatment" in the list',
      await limited.locator('#treatments-disclosure button', { hasText: /New treatment|Ny behandling/ }).count() === 0)
    const forbiddenCreate = await api('POST', '/treatments', { citizen_uuid: CITIZEN_UUID, name: `${MARK} limited`, completion_date: day(1) }, TOKEN_LIMITED)
    if (forbiddenCreate.json?.data?.uuid) created.treatments.push(forbiddenCreate.json.data.uuid)
    // Pre-existing, outside Roadmap #626: the API checks the generic "create"
    // permission while the UI hides the button behind create_citizen_health.
    console.log(`ℹ️  limited user API create status: ${forbiddenCreate.status} (backend checks can('create'), not create_citizen_health)`)
    console.log(`ℹ️  limited user citizen-list status: ${visible.status}`)
    await limited.screenshot({ path: `${SHOT}/t626-12-limited-user.png`, fullPage: true })
  }
} catch (err) {
  console.error('Test error:', err)
  results.push(false)
} finally {
  for (const uuid of created.treatments) await api('DELETE', `/treatments/${uuid}`)
  if (created.template) await api('DELETE', `/treatment-templates/${created.template}`)
  console.log(`🧹 cleaned up ${created.treatments.length} treatments + template`)
  await browser.close()
}

if (consoleErrors.length) console.log('Page errors:\n' + consoleErrors.join('\n'))
const failed = results.filter((r) => !r).length
console.log(`\n${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
