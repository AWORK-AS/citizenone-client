/**
 * Browser E2E: deleting a recurring shift asks "Only this shift" or "This and
 * all future recurring shifts"; a shift that is not recurring is deleted with
 * no such question. One phase per run so the caller can read the database in
 * between:
 *
 *   CO_PHASE=only-this   week of occurrence 2: X -> Delete shift -> the series
 *                        dialog appears -> Back works -> "Only this shift"
 *   CO_PHASE=future      week of occurrence 3: X -> Delete shift ->
 *                        "This and all future recurring shifts"
 *   CO_PHASE=single      the non-recurring shift: no series dialog; then the
 *                        month view shows the same dialog for a recurring one
 *
 * Needs a seeded weekly series (occurrences on 7, 14, 21 and 28 Dec 2026) and a
 * single shift on 8 Dec 2026 for one employee in a TEST company.
 *
 * Env: CO_TOKEN, CO_PHASE, CO_BASE_URL (default http://localhost:3000)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'

const TOKEN = process.env.CO_TOKEN
const PHASE = process.env.CO_PHASE
const BASE = process.env.CO_BASE_URL || 'http://localhost:3000'
const SHOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const NAV_TIMEOUT = Number(process.env.CO_NAV_TIMEOUT || 240000)

if (!TOKEN || !['only-this', 'future', 'single'].includes(PHASE)) {
  console.error('Missing CO_TOKEN, or CO_PHASE is not only-this|future|single.')
  process.exit(2)
}

// The week of 30 Nov 2026 is the one that opens today; weeks to click forward.
const WEEKS_AHEAD = { 7: 1, 14: 2, 21: 3, 28: 4 }

const REASON_TITLE = /Remove shift|Fjern vagt|Fjern vakt|Ta bort pass/
const REASON_DELETE = /^(Delete shift|Slet vagt|Slett vakt|Ta bort pass)$/
const SERIES_QUESTION = /part of a recurring series|del af en gentagende serie|del av en gjentakende serie|del av en återkommande serie/
const ONLY_THIS = /^(Only this shift|Kun denne vagt|Bare denne vakten|Bara det här passet)$/
const THIS_AND_FUTURE = /^(This and all future recurring shifts|Denne og alle fremtidige gentagende vagter|Denne og alle fremtidige gjentakende vakter|Det här och alla framtida återkommande pass)$/
const BACK = /^(Back|Tilbage|Tilbake|Tillbaka)$/
const CANCEL = /^(Cancel|Annuller|Avbryt)$/
const GOT_IT = /^(Got it|Forstået|Greit|Uppfattat)$/

const results = []
const ok = (name, cond) => { results.push(cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }
const note = (m) => console.log(`   ${m}`)

const browser = await chromium.launch({ channel: 'chrome', headless: true })
let page
try {
  page = await browser.newPage({ viewport: { width: 1500, height: 1000 } })
  page.setDefaultTimeout(30000)
  await page.goto(`${BASE}/overview`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
  await Promise.all([
    page.waitForResponse((r) => r.url().endsWith('/api/user') && r.request().method() === 'GET', { timeout: NAV_TIMEOUT }),
    page.reload({ waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT }),
  ])

  async function dismissTour() {
    for (let i = 0; i < 2; i++) {
      const gotIt = page.getByRole('button', { name: GOT_IT })
      await gotIt.first().waitFor({ timeout: 4000 }).then(() => gotIt.first().click()).catch(() => {})
    }
  }

  async function openSchedule(view) {
    await page.goto(`${BASE}/schedules`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
    await page.getByRole('button', { name: /^Week view$/ }).first().waitFor({ timeout: 200000 })
    await dismissTour()
    if (view === 'month') {
      await page.getByRole('button', { name: /^Month view$/ }).first().click()
    }
  }

  async function weekForward(n) {
    const next = page.locator('#schedule-date-picker-target button').nth(1)
    for (let i = 0; i < n; i++) {
      await next.click()
      await page.waitForTimeout(1500)
    }
  }

  // The small red X on a shift card.
  const deleteButtons = () => page.locator('button[style*="254, 242, 242"]')

  async function openDeleteDialog(index) {
    await deleteButtons().nth(index).waitFor()
    await deleteButtons().nth(index).click()
    await page.getByText(REASON_TITLE).first().waitFor()
  }

  const seriesQuestion = () => page.getByText(SERIES_QUESTION).first()
  const visible = async (locator) => locator.isVisible().catch(() => false)

  if (PHASE === 'only-this') {
    await openSchedule('week')
    await weekForward(WEEKS_AHEAD[14])
    ok('week of 14 Dec shows exactly one shift to delete', (await deleteButtons().count()) === 1)
    await openDeleteDialog(0)
    await page.getByRole('button', { name: REASON_DELETE }).click()
    await seriesQuestion().waitFor()
    ok('Delete on a recurring shift asks about the series', await visible(seriesQuestion()))
    ok('the dialog offers "Only this shift", "This and all future recurring shifts" and Back',
      await visible(page.getByRole('button', { name: ONLY_THIS })) &&
      await visible(page.getByRole('button', { name: THIS_AND_FUTURE })) &&
      await visible(page.getByRole('button', { name: BACK })))
    await page.screenshot({ path: `${SHOT}/recurring-delete-1-series-dialog.png` })

    await page.getByRole('button', { name: BACK }).click()
    await page.getByText(REASON_DELETE).first().waitFor()
    ok('Back returns to the first dialog without deleting anything', !(await visible(seriesQuestion())))
    await page.getByRole('button', { name: CANCEL }).first().click()
    await page.waitForTimeout(800)
    ok('Cancel closes the dialog', !(await visible(page.getByText(REASON_TITLE).first())))

    await openDeleteDialog(0)
    await page.getByRole('button', { name: REASON_DELETE }).click()
    await seriesQuestion().waitFor()
    const [req] = await Promise.all([
      page.waitForRequest((r) => r.method() === 'DELETE' && /\/api\/user\/duty-schedules\//.test(r.url())),
      page.getByRole('button', { name: ONLY_THIS }).click(),
    ])
    const sent = `${req.url()} ${req.postData() || ''}`
    ok('"Only this shift" sends no delete_this_and_following', !sent.includes('delete_this_and_following'))
    const res = await req.response()
    ok('the delete succeeded', res?.status() === 200)
  }

  if (PHASE === 'future') {
    await openSchedule('week')
    await weekForward(WEEKS_AHEAD[21])
    ok('week of 21 Dec shows exactly one shift to delete', (await deleteButtons().count()) === 1)
    await openDeleteDialog(0)
    await page.getByRole('button', { name: REASON_DELETE }).click()
    await seriesQuestion().waitFor()
    const [req] = await Promise.all([
      page.waitForRequest((r) => r.method() === 'DELETE' && /\/api\/user\/duty-schedules\//.test(r.url())),
      page.getByRole('button', { name: THIS_AND_FUTURE }).click(),
    ])
    const sent = `${decodeURIComponent(req.url())} ${req.postData() || ''}`
    note(`DELETE sent: ${sent.replace(/https?:\/\/[^/]+/, '').slice(0, 160)}`)
    ok('"This and all future" sends delete_this_and_following', sent.includes('delete_this_and_following'))
    const res = await req.response()
    ok('the delete succeeded', res?.status() === 200)
    await page.waitForTimeout(1500)
    await page.screenshot({ path: `${SHOT}/recurring-delete-2-after-future.png` })
  }

  if (PHASE === 'single') {
    await openSchedule('week')
    await weekForward(WEEKS_AHEAD[7])
    const count = await deleteButtons().count()
    ok('week of 7 Dec shows the recurring shift and the single shift', count === 2)
    // Order follows the days: Mon 7 (recurring), Tue 8 (single).
    await openDeleteDialog(1)
    const deleteSent = page.waitForRequest((r) => r.method() === 'DELETE' && /\/api\/user\/duty-schedules\//.test(r.url()))
    await page.getByRole('button', { name: REASON_DELETE }).click()
    const req = await deleteSent
    ok('a shift that is not recurring is deleted straight away', true)
    const res = await req.response()
    ok('the delete succeeded', res?.status() === 200)
    ok('no series question was shown for it', !(await visible(seriesQuestion())))

    // Month view: the same question for a recurring shift (then cancelled).
    await openSchedule('month')
    await page.waitForTimeout(2500)
    ok('month view has a shift to delete', (await deleteButtons().count()) >= 1)
    await page.screenshot({ path: `${SHOT}/recurring-delete-3-month.png` })
    await deleteButtons().first().click()
    await page.getByText(REASON_TITLE).first().waitFor()
    await page.getByRole('button', { name: REASON_DELETE }).click()
    await seriesQuestion().waitFor()
    ok('month view: Delete on a recurring shift asks about the series', await visible(seriesQuestion()))
    await page.getByRole('button', { name: BACK }).click()
    await page.getByRole('button', { name: CANCEL }).first().click()
  }
} catch (err) {
  console.error('\n❌ Run aborted:', err.message)
  results.push(false)
  if (page) await page.screenshot({ path: `${SHOT}/recurring-delete-${PHASE}-aborted.png` }).catch(() => {})
} finally {
  await browser.close()
}

const failed = results.filter((r) => !r).length
console.log(`\n${failed === 0 ? '✅ all checks passed' : `❌ ${failed} of ${results.length} checks failed`}`)
process.exit(failed === 0 ? 0 : 1)
