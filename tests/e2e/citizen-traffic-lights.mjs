/**
 * Browser E2E for Roadmap #560: the citizen's traffic lights, read-only from
 * the master record.
 *
 * What this proves:
 * 1. A citizen with green and red written (yellow only spaces) and a latest
 *    note saying "acute increased risk": the "Trafiklys" button shows; it opens
 *    two cards, red first and marked as the current risk, then green; no
 *    yellow. The window is read-only, and someone who may edit the citizen gets
 *    "Rediger", which opens the edit form.
 * 2. A citizen with nothing written: no button.
 * 3. A user without update_citizen: the button and cards, no "Rediger".
 * 4. The company hides the traffic lights on its citizen form: no button.
 *    (The script calls CO_HIDE_CMD / CO_SHOW_CMD to switch the setting.)
 *
 * Env:  CO_EDITOR_TOKEN (has update_citizen), CO_READER_TOKEN (has not),
 *       CO_LIT_CITIZEN (green + red), CO_DARK_CITIZEN (nothing written),
 *       CO_HIDE_CMD (optional: a shell command that hides the fields),
 *       CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 * Run:  node tests/e2e/citizen-traffic-lights.mjs (see tests/e2e/README.md)
 */
import { chromium } from 'playwright-core'
import { execSync } from 'child_process'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const {
  CO_EDITOR_TOKEN: EDITOR, CO_READER_TOKEN: READER,
  CO_LIT_CITIZEN: LIT, CO_DARK_CITIZEN: DARK, CO_HIDE_CMD: HIDE_CMD,
} = process.env
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000

if (!EDITOR || !READER || !LIT || !DARK) {
  console.error('CO_EDITOR_TOKEN, CO_READER_TOKEN, CO_LIT_CITIZEN and CO_DARK_CITIZEN are required.')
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

// A fresh browser per user, signed in as after a login (user and pages in the persisted store).
async function signIn(token) {
  const context = await browser.newContext({ viewport: { width: 1500, height: 950 } })
  const page = await context.newPage()
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), token)
  await Promise.all([
    page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
    page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
  ])
  await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })
  return { context, page }
}

// The master record header, once the citizen and the company's form settings have loaded.
async function openCitizen(page, uuid) {
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/form-field-configs') && r.request().method() === 'GET', { timeout: TIMEOUT }),
    page.waitForResponse((r) => new RegExp(`/citizens/${uuid}(\\?|$)`).test(r.url()) && r.request().method() === 'GET', { timeout: TIMEOUT }),
    page.goto(`${BASE}/citizens/${uuid}/journals`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
  ])
  await page.locator('h1', { hasText: 'Borger' }).first().waitFor({ timeout: TIMEOUT })
  await page.waitForTimeout(800)
  const gotIt = page.locator('#headlessui-portal-root').getByRole('button', { name: /^(got it|forstået|forstått|uppfattat|ok)$/i })
  if (await gotIt.count()) {
    await gotIt.first().click()
    await page.waitForTimeout(300)
  }
}

const button = (page) => page.getByTestId('traffic-lights-button')
const cards = async (page) => page.getByTestId('traffic-lights-view').locator('[data-testid^="traffic-light-"]')
  .evaluateAll((els) => els.map((el) => ({ light: el.dataset.testid.replace('traffic-light-', ''), active: el.dataset.active === 'true', text: el.innerText })))

try {
  // ---- 1. Someone who may edit, on a citizen with green and red ------------------------
  console.log('Editor, citizen with green and red')
  {
    const { context, page } = await signIn(EDITOR)
    await openCitizen(page, LIT)
    check('the "Trafiklys" button shows', (await button(page).count()) === 1)
    await button(page).click()
    await page.getByTestId('traffic-lights-view').waitFor({ timeout: TIMEOUT })
    const shown = await cards(page)
    check('two cards: red (the current risk) first, then green; no yellow',
      JSON.stringify(shown.map((c) => c.light)) === JSON.stringify(['red', 'green']), JSON.stringify(shown.map((c) => c.light)))
    check('red is marked as the current risk', shown[0]?.active === true && shown[1]?.active === false)
    check('the texts are shown, line breaks kept', shown[1]?.text.includes('Rolig og glad.\nSpiser selv.'), JSON.stringify(shown[1]?.text))
    check('read-only: no text fields in the window',
      (await page.getByTestId('traffic-lights-view').locator('textarea, input').count()) === 0)
    check('"Rediger" is offered', (await page.getByTestId('traffic-lights-edit').count()) === 1)
    await page.screenshot({ path: path.join(SHOT, 'roadmap560-1-editor.png') })
    await page.getByTestId('traffic-lights-edit').click()
    await page.waitForURL(`**/citizens/${LIT}/view-edit`, { timeout: TIMEOUT })
    check('"Rediger" opens the edit form', page.url().endsWith(`/citizens/${LIT}/view-edit`))
    await page.locator('#yellow').waitFor({ timeout: TIMEOUT })
    check('the yellow field now has its own name', (await page.locator('#yellow').getAttribute('name')) === 'yellow')

    // ---- 2. A citizen with nothing written -------------------------------------------------
    console.log('Citizen with nothing written')
    await openCitizen(page, DARK)
    check('no "Trafiklys" button', (await button(page).count()) === 0)
    await page.screenshot({ path: path.join(SHOT, 'roadmap560-2-none.png') })
    await context.close()
  }

  // ---- 3. Someone who may not edit -------------------------------------------------------
  console.log('User without update_citizen')
  {
    const { context, page } = await signIn(READER)
    await openCitizen(page, LIT)
    check('the button shows', (await button(page).count()) === 1)
    await button(page).click()
    await page.getByTestId('traffic-lights-view').waitFor({ timeout: TIMEOUT })
    check('the same two cards', (await cards(page)).length === 2)
    check('no "Rediger"', (await page.getByTestId('traffic-lights-edit').count()) === 0)
    await page.screenshot({ path: path.join(SHOT, 'roadmap560-3-reader.png') })
    await context.close()
  }

  // ---- 4. The company hides the traffic lights ------------------------------------------
  if (HIDE_CMD) {
    console.log('Company hides the traffic lights')
    execSync(HIDE_CMD, { stdio: 'ignore' })
    const { context, page } = await signIn(EDITOR)
    await openCitizen(page, LIT)
    check('no "Trafiklys" button', (await button(page).count()) === 0)
    await page.screenshot({ path: path.join(SHOT, 'roadmap560-4-hidden.png') })
    await context.close()
  } else {
    console.log('  skip the company setting (CO_HIDE_CMD not set)')
  }

  check('no page errors', problems.length === 0, problems.join(' | '))
} catch (error) {
  failures++
  console.error('  FAIL', error.message)
} finally {
  await browser.close()
}

console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed')
process.exit(failures ? 1 : 0)
