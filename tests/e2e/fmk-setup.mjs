/**
 * Browser E2E for buying FMK's setup and the guide "Get started with FMK".
 *
 * 1. Card customer: the app page shows the setup price, the dialog shows only
 *    the setup (no licences), and the purchase is sent. Nexi is stubbed.
 * 2. Invoice customer: ordering opens the guide. Answering no hides the form;
 *    yes shows the steps, and "sent" is locked until we open for it.
 * 3. Superadmin: the list shows the customer and what it answered, and "Bestil
 *    FMK" on a card customer leaves it waiting for payment.
 *
 * Writes to the database: use a test database with two new companies.
 * Env: CO_TOKENS (a JSON file: card, invoice, super tokens, cardCompany and
 *      invoiceCompany uuids), CO_BASE_URL, CO_SHOT_DIR
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import fs from 'fs'
import path from 'path'

const T = JSON.parse(fs.readFileSync(process.env.CO_TOKENS, 'utf8'))
const BASE = process.env.CO_BASE_URL || 'http://localhost:3001'
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
let failures = 0
function check(label, ok, detail = '') {
  if (ok) return console.log(`  ok   ${label}`)
  failures++
  console.error(`  FAIL ${label}${detail ? ` - ${detail}` : ''}`)
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const problems = []
async function as(token, viewport = { width: 1440, height: 1000 }) {
  const context = await browser.newContext({ viewport })
  const page = await context.newPage()
  page.setDefaultTimeout(60000)
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('console', (m) => { if (/i18n|fmkSetup|fmkOrder|Not found '/i.test(m.text())) problems.push(m.text().slice(0, 200)) })
  // The one-time notice about the new settings menu.
  await page.addLocatorHandler(page.getByRole('button', { name: 'Forstået' }), (button) => button.click())
  await page.goto(`${BASE}/auth/login`, { waitUntil: 'domcontentloaded', timeout: 180000 })
  await page.evaluate((t) => localStorage.setItem('_token', t), token)
  return page
}
const shot = (page, name) => page.screenshot({ path: path.join(SHOT, `fmk-setup-${name}.png`), fullPage: true })

// 1. Card customer
{
  const page = await as(T.card)
  await page.goto(`${BASE}/apps/fmk`)
  const buy = page.getByRole('button', { name: 'Bestil og betal' })
  await buy.waitFor()
  check('setup price on the app page', /4\.995/.test(await page.locator('dl', { hasText: 'Opsætning, én gang' }).first().innerText()))
  await shot(page, 'card-app')
  let sent = null
  await page.route('**/purchase', (route) => { sent = route.request().postDataJSON(); return route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ message: 'stub' }) }) })
  await buy.click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Opsætning af FMK').waitFor()
  const text = await dialog.innerText()
  check('dialog sells only the setup', /4\.995/.test(text) && !/licens/i.test(text), text)
  await page.waitForTimeout(600)
  await shot(page, 'card-dialog')
  await dialog.getByText('Jeg har læst').click()
  await dialog.getByRole('button', { name: 'Bekræft' }).click()
  await page.getByText('stub').waitFor()
  check('one setup is sent', sent && String(sent.quantity) === '1' && !sent.terms, JSON.stringify(sent))
  await page.goto(`${BASE}/settings/fmk-setup`)
  await page.getByText('Guiden åbner, når I har bestilt FMK.').waitFor()
  check('guide is closed before the order', true)
}

// 2. Invoice customer
{
  const page = await as(T.invoice)
  await page.goto(`${BASE}/apps/fmk`)
  await page.getByRole('button', { name: 'Bestil på faktura' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Jeg har læst').click()
  await dialog.getByRole('button', { name: 'Bekræft' }).click()
  await page.waitForURL('**/settings/fmk-setup')
  await page.getByText('Skal medarbejdere uden egen autorisation bruge FMK?').waitFor()
  check('ordering by invoice opens the guide', true)
  await page.getByText('Nej, alle har deres egen autorisation').click()
  await page.getByText('Jeres del er på plads').waitFor()
  check('no form when nobody needs it', !(await page.getByText('Blanketten til SEB', { exact: true }).count()))
  await page.getByText('Ja, vi har medarbejdere uden autorisation').click()
  await page.getByRole('heading', { name: 'Blanketten til SEB' }).waitFor()
  await page.getByRole('checkbox', { name: 'Vælg en brugeradministrator' }).check()
  await page.waitForTimeout(800)
  check('a step is saved', await page.getByRole('checkbox', { name: 'Vælg en brugeradministrator' }).isChecked())
  check('sending is locked', await page.getByRole('checkbox', { name: 'Send blanketten til SEB' }).isDisabled())
  check('email is written out', /servicedesk@sundhedsdata\.dk/.test(await page.locator('ol').last().innerText()))
  check('links to Digital Sundhed Danmark', /digitalsundheddanmark\.dk/.test(await page.getByRole('link', { name: /Hent blanketten/ }).getAttribute('href')))
  await shot(page, 'guide')
  await page.goto(`${BASE}/settings/fmk`)
  await page.waitForURL('**/settings/fmk-setup')
  check('FMK settings send an unfinished customer to the guide', true)
  await page.goto(`${BASE}/apps/fmk`)
  await page.getByRole('button', { name: 'Åbn guiden' }).waitFor()
  check('app page links to the guide', true)
  const phone = await as(T.invoice, { width: 375, height: 812 })
  await phone.goto(`${BASE}/settings/fmk-setup`)
  await phone.getByRole('heading', { name: 'Blanketten til SEB' }).waitFor()
  check('guide fits a phone', await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
  await shot(phone, 'guide-phone')
}

// 3. Superadmin
{
  const page = await as(T.super)
  await page.goto(`${BASE}/superadmin/companies/${T.cardCompany}/overview`)
  await page.getByRole('button', { name: 'Bestil FMK' }).click()
  await page.waitForTimeout(600)
  await shot(page, 'super-dialog')
  await page.getByRole('dialog').getByRole('button', { name: /Bekræft|Confirm|Ja/ }).click()
  await page.getByText('Venter på, at kunden betaler opsætningen').waitFor()
  check('seller order waits for payment', true)
  await shot(page, 'super-company')
  await page.goto(`${BASE}/superadmin/fmk`)
  const row = (uuid) => page.locator(`tbody a[href*="${uuid}"]`)
  await row(T.invoiceCompany).waitFor()
  check('list shows both customers', await row(T.cardCompany).count() === 1)
  await page.getByText('Vis kun dem, der skal oprettes i SEB').click()
  check('SEB filter leaves the one that needs it', await row(T.invoiceCompany).count() === 1 && await row(T.cardCompany).count() === 0)
  await shot(page, 'super-list')

  const admin = await as(T.card)
  await admin.goto(`${BASE}/settings/fmk-setup`)
  await admin.getByRole('button', { name: 'Gå til fakturaer' }).click()
  await admin.waitForURL('**/settings/invoices**')
  await admin.waitForTimeout(3000)
  await shot(admin, 'card-invoices')
  check('waiting customer is sent to its invoice', true)
}

check('no page or text errors', !problems.length, [...new Set(problems)].join('\n'))
await browser.close()
console.log(failures ? `${failures} failed` : 'all passed')
process.exit(failures ? 1 : 0)
