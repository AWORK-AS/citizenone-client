/**
 * Browser E2E for Roadmap #251: the open-shift form says how many employees the
 * push and email will go to, and the number follows what the planner picks.
 *
 * What this proves, on the duty schedule ("Udbyd nye vagter"):
 * 1. Nothing chosen yet ("For alle medarbejdere", no department): the whole
 *    company but the planner, "Notifikation sendes til 5 medarbejdere".
 * 2. Department A: 3. "For alle" off with no job title: "Ingen får besked".
 *    Job title Sygeplejerske: 2. Specialty Diabetes: "1 medarbejder".
 * 3. The question carries every choice as a list (department_uuid[] ...), and
 *    asking is all it does: no open shift is saved, so nobody is notified.
 * 4. In the draft schedule the same line adds "(når vagtplanen offentliggøres)"
 *    (the draft starts in its department, so 3, or 5 with none).
 *
 * Needs the isolated company of the Roadmap #251 fixture (audience251-fixture.php).
 *
 * Env: CO_TOKEN, CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const TOKEN = process.env.CO_TOKEN
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000

if (!TOKEN) {
  console.error('CO_TOKEN is required.')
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
const countAsks = []
const slotWrites = []

try {
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } })
  const page = await context.newPage()
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('request', (r) => {
    const url = new URL(r.url())
    if (url.pathname.endsWith('/api/user/schedule-slots/recipient-count')) countAsks.push(url)
    if (/\/api\/user\/(draft-)?schedule-slots$/.test(url.pathname) && r.method() !== 'GET') slotWrites.push(`${r.method()} ${url.pathname}`)
  })

  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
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

  const form = () => page.locator('form', { has: page.locator('#date_time_start') }).last()
  const line = () => form().getByTestId('open-shift-recipient-count')

  // The line after the debounce and the answer: waits until it shows `count`.
  const lineFor = async (count) => {
    await page.waitForFunction(
      (want) => {
        const forms = [...document.querySelectorAll('form')].filter((f) => f.querySelector('#date_time_start'))
        const el = forms.at(-1)?.querySelector('[data-testid="open-shift-recipient-count"]')
        return el && el.getAttribute('data-count') === String(want)
      },
      count,
      { timeout: 20000 },
    ).catch(() => {})
    return {
      count: await line().getAttribute('data-count').catch(() => null),
      text: ((await line().textContent().catch(() => '')) || '').replace(/\s+/g, ' ').trim(),
    }
  }

  // Types into the list's search box and takes the match with Enter (one click
  // does not always open a list right after another one closed).
  const pick = async (field, option) => {
    const select = form().locator('.multiselect', { has: page.locator(`[id^="${field}-multiselect"]`) }).first()
    await select.click()
    const search = select.locator('input.multiselect-tags-search, input.multiselect-search').first()
    await search.fill(option)
    await select.locator('.multiselect-option', { hasText: option }).first().waitFor({ state: 'visible', timeout: 10000 })
    await search.press('Enter')
    await page.waitForTimeout(200)
  }

  const openNewOpenShift = async (dayCell) => {
    await dayCell.click()
    await page.getByRole('button', { name: 'Udbyd nye vagter' }).last().click()
    await form().waitFor({ timeout: TIMEOUT })
  }

  // ---- Duty schedule: a new open shift ---------------------------------------------------
  await page.goto(`${BASE}/schedules`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  const liveDay = page.locator('[class*="hover:bg-blue-50/50"]').first()
  await liveDay.waitFor({ timeout: TIMEOUT })
  await gotIt()
  await page.waitForTimeout(1500)
  await openNewOpenShift(liveDay)

  let seen = await lineFor(5)
  check('nothing chosen: the whole company but the planner', seen.count === '5', JSON.stringify(seen))
  check('the sentence reads "Notifikation sendes til 5 medarbejdere"', seen.text === 'Notifikation sendes til 5 medarbejdere', seen.text)
  await line().scrollIntoViewIfNeeded().catch(() => {})
  await page.screenshot({ path: path.join(SHOT, '251-1-whole-company.png') })

  await pick('departments', 'Afdeling A251')
  seen = await lineFor(3)
  check('department A, for everyone: 3', seen.count === '3', JSON.stringify(seen))

  await form().getByRole('switch').first().click()
  seen = await lineFor(0)
  check('"For alle" off and no job title: nobody', seen.count === '0', JSON.stringify(seen))
  check('it warns "Ingen får besked"', /^Ingen får besked/.test(seen.text), seen.text)
  check('the warning stands out (amber)', /text-amber-700/.test(await line().getAttribute('class') || ''))
  await line().scrollIntoViewIfNeeded().catch(() => {})
  await page.screenshot({ path: path.join(SHOT, '251-2-nobody.png') })

  await pick('job_title_uuid', 'Sygeplejerske251')
  seen = await lineFor(2)
  check('job title Sygeplejerske in A: 2', seen.count === '2', JSON.stringify(seen))
  await line().scrollIntoViewIfNeeded().catch(() => {})
  await page.screenshot({ path: path.join(SHOT, '251-3-nurses.png') })

  await pick('job_specialty_uuid', 'Diabetes251')
  seen = await lineFor(1)
  check('with the Diabetes specialty: 1', seen.count === '1', JSON.stringify(seen))
  check('singular: "Notifikation sendes til 1 medarbejder"', seen.text === 'Notifikation sendes til 1 medarbejder', seen.text)
  check('no "when published" on a live open shift', !/offentliggøres/.test(seen.text), seen.text)
  await line().scrollIntoViewIfNeeded().catch(() => {})
  await page.screenshot({ path: path.join(SHOT, '251-4-specialty.png') })

  const last = countAsks.at(-1)
  check('the question sends every choice as a list',
    last && last.searchParams.getAll('department_uuid[]').length === 1 && last.searchParams.getAll('job_title_uuid[]').length === 1
      && last.searchParams.getAll('job_specialty_uuid[]').length === 1 && last.searchParams.get('is_free_for_all') === 'false',
    last?.search)
  check('asked a handful of times, not once per keystroke', countAsks.length >= 5 && countAsks.length <= 12, `${countAsks.length} asks`)

  await form().getByRole('button', { name: /^(annuller|cancel)$/i }).click()
  await page.waitForTimeout(500)

  // ---- Draft schedule: notified when it is published -------------------------------------
  await page.goto(`${BASE}/schedules/draft`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  const draftDay = page.locator('[class*="hover:bg-gray-200"][class*="cursor-pointer"][class*="py-4"]').first()
  // The draft asks once which department's draft this is.
  const confirmContext = page.getByRole('button', { name: /^(bekræft|confirm)$/i })
  await Promise.race([
    confirmContext.first().waitFor({ timeout: TIMEOUT }).then(() => confirmContext.first().click()),
    draftDay.waitFor({ timeout: TIMEOUT }),
  ])
  await draftDay.waitFor({ timeout: TIMEOUT })
  await gotIt()
  await page.waitForTimeout(1500)
  await openNewOpenShift(draftDay)

  // The draft form may start in the draft's own department (A: 3) or with none (5).
  await line().waitFor({ timeout: 20000 }).catch(() => {})
  await page.waitForTimeout(1500)
  seen = await lineFor(await line().getAttribute('data-count').catch(() => null))
  check('draft: counted like a live open shift (A: 3, none: 5)', ['3', '5'].includes(seen.count), JSON.stringify(seen))
  check('draft: "(når vagtplanen offentliggøres)"', /^Notifikation sendes til \d+ medarbejdere \(når vagtplanen offentliggøres\)$/.test(seen.text), seen.text)
  await line().scrollIntoViewIfNeeded().catch(() => {})
  await page.screenshot({ path: path.join(SHOT, '251-5-draft.png') })

  await form().getByRole('button', { name: /^(annuller|cancel)$/i }).click()
  await page.waitForTimeout(500)

  check('no open shift was saved (nobody notified)', slotWrites.length === 0, slotWrites.join(', '))
  check('no page errors', problems.length === 0, problems.join(' | '))
} catch (error) {
  failures++
  console.error(`  FAIL unexpected: ${error.message}`)
} finally {
  await browser.close()
}

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed')
process.exit(failures ? 1 : 0)
