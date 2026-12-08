/**
 * Browser E2E for Roadmap #443: a reminder with a custom repeat and an end date.
 *
 * What this proves:
 * 1. "Brugerdefineret" shows Frekvens + Hver and a summary ("Hver 2. uge fra kl. 08:00");
 *    "Stop gentagelse: På dato" shows Slutdato. An empty "Hver" stops Save with a message.
 * 2. Saving sends the rule and the end date; the list says "Hver 2. uge · til 31.03.2027".
 * 3. Editing fills the fields in again; switching back to "Ugentligt" sends the custom rule empty
 *    and keeps the end date: "Ugentligt · til 31.03.2027".
 * 4. A reminder past its end date is listed as "Afsluttet", and "Skjul afsluttede" hides it.
 *
 * Needs the Roadmap #443 fixture (an admin, and an ended reminder titled CO_ENDED_TITLE).
 * Env:  CO_TOKEN, CO_ENDED_TITLE, CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 * Run:  node tests/e2e/reminder-custom-repeat.mjs (see tests/e2e/README.md)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const { CO_TOKEN: TOKEN, CO_ENDED_TITLE: ENDED } = process.env
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000
const TITLE = `Skift bandage ${Date.now()}`

if (!TOKEN || !ENDED) {
  console.error('CO_TOKEN and CO_ENDED_TITLE are required.')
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

try {
  const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } })
  const page = await context.newPage()
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))

  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
  await Promise.all([
    page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
    page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
  ])
  await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })

  const modal = page.locator('#headlessui-portal-root')
  const pick = async (id, label) => {
    await modal.locator(`#${id}`).click()
    await page.locator('.multiselect-option:visible', { hasText: new RegExp(`^${label}$`) }).first().click()
    await page.waitForTimeout(200)
  }
  const setDate = async (id, date) => {
    await modal.locator(`#${id}`).evaluate((el, value) => el._flatpickr.setDate(new Date(value), true), date)
    await page.waitForTimeout(200)
  }
  // The chosen option, as the select shows it (the field's own text, minus its heading).
  const selected = async (id) => (await modal.locator(`div.space-y-1:has(> #${id}), div.space-y-1:has(#${id})`).last().locator('.multiselect-single-label, .multiselect-single-label-text').first().innerText().catch(() => '')).trim()
  const remindersLoaded = () => page.waitForResponse((r) => /\/api\/user\/reminders(\?|$)/.test(r.url()) && r.request().method() === 'GET', { timeout: TIMEOUT })

  await Promise.all([remindersLoaded(), page.goto(`${BASE}/reminders`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })])
  await page.waitForTimeout(800)
  const gotIt = page.locator('#headlessui-portal-root').getByRole('button', { name: /^(got it|forstået|forstått|uppfattat|ok)$/i })
  if (await gotIt.count()) await gotIt.first().click()

  // ---- 1. The new fields ------------------------------------------------------------------
  console.log('New reminder: custom repeat and end date')
  await page.getByRole('button', { name: /Ny påmindelse/i }).first().click()
  await modal.locator('#title').waitFor({ timeout: TIMEOUT })
  await modal.locator('#title').fill(TITLE)
  const today = new Date()
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 8, 0)
  await setDate('date_time', start.toISOString())
  await modal.locator('.ck-editor__editable').first().click()
  await page.keyboard.type('Ved sengen')

  check('no custom fields or end repeat before a repeat is chosen',
    (await modal.getByTestId('reminder-custom-repeat').count()) === 0 && (await modal.getByTestId('reminder-end-repeat').count()) === 0)
  await pick('repeat', 'Brugerdefineret')
  check('"Brugerdefineret" shows Frekvens and Hver', (await modal.getByTestId('reminder-custom-repeat').count()) === 1)
  check('and "Stop gentagelse"', (await modal.getByTestId('reminder-end-repeat').count()) === 1)
  await pick('repeat_frequency', 'Ugentligt')

  let posted = 0
  page.on('request', (r) => { if (/\/api\/user\/reminders$/.test(r.url()) && r.method() === 'POST') posted++ })
  await modal.getByRole('button', { name: /^Gem$/ }).click()
  await page.waitForTimeout(500)
  check('an empty "Hver" stops Save with a message', posted === 0 && (await modal.getByTestId('reminder-repeat-interval').innerText()).includes('påkrævet'),
    await modal.getByTestId('reminder-repeat-interval').innerText())

  await modal.locator('input[name="repeat_interval"]').fill('2')
  const summary = (await modal.getByTestId('reminder-repeat-summary').innerText()).trim()
  check('the summary says "Hver 2. uge fra kl. 08:00"', summary === 'Hver 2. uge fra kl. 08:00', summary)

  await pick('end_repeat', 'På dato')
  check('"På dato" shows Slutdato', (await modal.locator('#repeat_until').count()) === 1)
  await setDate('repeat_until', new Date(2027, 2, 31).toISOString())
  await page.screenshot({ path: path.join(SHOT, 'roadmap443-1-form.png') })

  // ---- 2. Saved and listed -----------------------------------------------------------------
  const [request] = await Promise.all([
    page.waitForRequest((r) => /\/api\/user\/reminders$/.test(r.url()) && r.method() === 'POST', { timeout: TIMEOUT }),
    remindersLoaded(),
    modal.getByRole('button', { name: /^Gem$/ }).click(),
  ])
  const body = request.postDataJSON()
  check('Save sends the rule and the end date',
    body.repeat === 'custom' && body.repeat_frequency === 'weekly' && body.repeat_interval === 2 && body.repeat_until === '2027-03-31',
    JSON.stringify({ repeat: body.repeat, f: body.repeat_frequency, i: body.repeat_interval, u: body.repeat_until }))
  await page.waitForTimeout(800)

  const row = page.locator('div.flex.items-start.gap-4', { hasText: TITLE }).first()
  const label = (await row.getByTestId('reminder-repeat-label').innerText()).trim()
  check('the list says "Hver 2. uge · til 31.03.2027"', label === 'Hver 2. uge · til 31.03.2027', label)
  await page.screenshot({ path: path.join(SHOT, 'roadmap443-2-list.png') })

  // ---- 3. Edit ----------------------------------------------------------------------------
  console.log('Edit')
  await row.getByRole('button', { name: 'Rediger' }).click()
  await modal.locator('#title').waitFor({ timeout: TIMEOUT })
  await page.waitForTimeout(500)
  check('the fields are filled in again',
    (await selected('repeat')) === 'Brugerdefineret' && (await selected('repeat_frequency')) === 'Ugentligt'
    && (await modal.locator('input[name="repeat_interval"]').inputValue()) === '2' && (await selected('end_repeat')) === 'På dato'
    && (await modal.locator('#repeat_until').inputValue()).startsWith('31. marts 2027'),
    JSON.stringify({ r: await selected('repeat'), f: await selected('repeat_frequency'), e: await selected('end_repeat'), u: await modal.locator('#repeat_until').inputValue() }))

  await pick('repeat', 'Ugentligt')
  check('back to "Ugentligt": the custom fields go, the end date stays',
    (await modal.getByTestId('reminder-custom-repeat').count()) === 0 && (await modal.locator('#repeat_until').count()) === 1)
  const [update] = await Promise.all([
    page.waitForRequest((r) => /\/api\/user\/reminders\/[\w-]+$/.test(r.url()) && r.method() === 'PUT', { timeout: TIMEOUT }),
    remindersLoaded(),
    modal.getByRole('button', { name: /^Opdater$/ }).click(),
  ])
  const updated = update.postDataJSON()
  check('the custom rule is sent empty, the end date kept',
    updated.repeat === 'weekly' && updated.repeat_frequency === null && updated.repeat_interval === null && updated.repeat_until === '2027-03-31',
    JSON.stringify({ repeat: updated.repeat, f: updated.repeat_frequency, i: updated.repeat_interval, u: updated.repeat_until }))
  await page.waitForTimeout(800)
  const label2 = (await page.locator('div.flex.items-start.gap-4', { hasText: TITLE }).first().getByTestId('reminder-repeat-label').innerText()).trim()
  check('the list says "Ugentligt · til 31.03.2027"', label2 === 'Ugentligt · til 31.03.2027', label2)

  // ---- 4. Ended ---------------------------------------------------------------------------
  console.log('Ended reminder')
  const endedRow = page.locator('div.flex.items-start.gap-4', { hasText: ENDED }).first()
  check('a reminder past its end date shows "Afsluttet"', (await endedRow.getByTestId('reminder-ended').count()) === 1
    || (await page.locator('div', { hasText: ENDED }).getByText('Afsluttet').count()) > 0)
  await page.getByTestId('reminders-hide-ended').check()
  await page.waitForTimeout(300)
  check('"Skjul afsluttede" hides it', (await page.getByText(ENDED).count()) === 0)
  check('and keeps the others', (await page.getByText(TITLE).count()) === 1)
  await page.screenshot({ path: path.join(SHOT, 'roadmap443-3-ended-hidden.png') })

  check('no page errors', problems.length === 0, problems.join(' | '))
  await context.close()
} catch (error) {
  failures++
  console.error('  FAIL', error.message)
} finally {
  await browser.close()
}

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed')
process.exit(failures ? 1 : 0)
