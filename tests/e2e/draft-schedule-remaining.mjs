/**
 * Browser E2E for AW-2026-12085: after publishing, the yellow box said 180 draft
 * shifts in 2028 were still unpublished, but not where to find them, and "Delete
 * all drafts" did not say what it would delete.
 *
 * What this proves:
 * 1. "Show the shifts in the draft" opens the week the drafts start in, on all
 *    departments, with the employees who have a shift that day at the top.
 * 2. "Delete all drafts" names the number of shifts and the dates. The script
 *    cancels it, so nothing is deleted.
 *
 * Publishes only an old, empty period (2001), so no shift goes live.
 *
 * Env:  CO_TOKEN (an Admin in Danish, with the duty schedule page), CO_DRAFT_START and
 *       CO_DRAFT_END (YYYY-MM-DD, first and last date of the company's drafts; the first
 *       must be in the future), CO_DRAFT_COUNT, CO_BASE_URL (default http://localhost:3001),
 *       CO_SHOT_DIR
 * Run:  node tests/e2e/draft-schedule-remaining.mjs (see tests/e2e/README.md)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const { CO_TOKEN: TOKEN, CO_DRAFT_START: START, CO_DRAFT_END: END, CO_DRAFT_COUNT: COUNT } = process.env
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3001').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000

if (!TOKEN || !START || !END || !COUNT) {
  console.error('CO_TOKEN, CO_DRAFT_START, CO_DRAFT_END and CO_DRAFT_COUNT are required.')
  process.exit(1)
}
fs.mkdirSync(SHOT, { recursive: true })
const dk = (d) => d.split('-').reverse().join('.')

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
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } })
  const page = await context.newPage()
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.evaluate((t) => {
    localStorage.setItem('_token', t)
    localStorage.setItem('schedulesDraftContextHidden', 'true')
  }, TOKEN)
  await page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })
  await page.goto(`${BASE}/schedules/draft`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.getByTestId('draft-toolbar').waitFor({ timeout: TIMEOUT })
  await page.waitForTimeout(2500)

  console.log('1. Delete all drafts says what it deletes')
  await page.getByTestId('draft-delete-all').click()
  const message = page.getByTestId('delete-all-message')
  await message.waitFor({ timeout: TIMEOUT })
  const text = await message.innerText()
  check('names the number of shifts', text.includes(` ${COUNT} `), text)
  check('names the first and last date', text.includes(dk(START)) && text.includes(dk(END)), text)
  await page.screenshot({ path: path.join(SHOT, 'draft-delete-all.png') })
  await page.getByRole('button', { name: 'Annuller' }).click()
  await message.waitFor({ state: 'hidden', timeout: TIMEOUT })

  console.log('2. From the yellow box to the shifts')
  await page.getByTestId('draft-date-row').getByRole('button', { name: 'Offentliggør' }).click()
  const form = page.locator('#formPublish')
  await form.waitFor({ timeout: TIMEOUT })
  await page.waitForTimeout(800)
  await page.evaluate(() => {
    const input = [...document.querySelectorAll('#formPublish input')].find((el) => el._flatpickr)
    input._flatpickr.setDate([new Date(2001, 0, 1), new Date(2001, 0, 7)], true)
  })
  await form.locator('.multiselect').first().click()
  await form.locator('.multiselect-option').first().click()
  await form.locator('button[type="submit"]').click()
  const show = page.getByTestId('show-remaining-drafts')
  await show.waitFor({ timeout: TIMEOUT })
  await page.screenshot({ path: path.join(SHOT, 'draft-remaining-box.png') })

  const week = page.waitForResponse((r) => /\/api\/user\/draft-schedules\?/.test(r.url()) && r.url().includes('sort_by_first_shift_date=' + START), { timeout: TIMEOUT })
  await show.click()
  const url = new URL((await week).url())
  check('the list covers all departments', /alle afdelinger|all departments/i.test(url.searchParams.get('department') || ''), url.searchParams.get('department'))
  const rows = (await (await week).json()).data
  const has = (row) => JSON.stringify(row).includes(`"${START}`)
  check('the employee at the top has a shift that day', rows.length > 0 && has(rows[0]))
  await page.waitForTimeout(2500)
  check('the dialog is closed', !(await show.isVisible()))
  const header = await page.locator('#fixed-header-week-view').innerText()
  check('the calendar shows the day the drafts start', header.includes(String(Number(START.slice(8)))), header.replace(/\s+/g, ' '))
  await page.screenshot({ path: path.join(SHOT, 'draft-remaining-week.png') })

  check('no page errors', problems.length === 0, problems.slice(0, 3).join(' | '))
} catch (e) {
  failures++
  console.error(`  FAIL ${e.message}`)
} finally {
  await browser.close()
}

console.log(failures ? `\n${failures} failed` : '\nAll passed')
process.exit(failures ? 1 : 0)
