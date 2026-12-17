/**
 * Browser E2E: "Send e-mail" on the Sikker Mail page opens the new mail form.
 *
 * Since the form moved into the reading pane (11 Dec), the button did nothing
 * on /mail/secured-mail: that page never showed the pane (Compensa 17 Dec).
 *
 * The mailbox, the secure mail list and the send are mocked, so nothing is
 * sent and no IMAP/SMTP server is needed.
 *
 * Needs a user with an active Sikker Mail licence.
 * Run:  see tests/e2e/README.md
 * Env:  CO_TOKEN (required, that user), CO_BASE_URL (default http://localhost:3001)
 */
import { chromium } from 'playwright-core'

const TOKEN = process.env.CO_TOKEN
const BASE = process.env.CO_BASE_URL || 'http://localhost:3001'

if (!TOKEN) {
  console.error('Missing CO_TOKEN. Mint one (see tests/e2e/README.md) and pass it as CO_TOKEN.')
  process.exit(2)
}

const results = []
const ok = (name, cond) => { results.push(cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }
const json = (body) => ({ contentType: 'application/json', body: JSON.stringify(body) })

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 800 } })
page.setDefaultTimeout(60000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

let listLoads = 0
const sends = []

try {
  await page.route(/\/api\/user\/email-settings(\?.*)?$/, (r) =>
    r.fulfill(json({ data: { id: 1, type: 'smtp', smtp_username: 'e2e@example.dk', imap_username: 'e2e@example.dk' } })))
  await page.route(/\/api\/user\/encrypted-emails(\?.*)?$/, (r) => {
    listLoads++
    r.fulfill(json({ data: { data: [], current_page: 1, next_page_url: null }, unread_emails: 0 }))
  })
  // Never let a mail leave: the send is answered here.
  await page.route(/\/api\/user\/emails(\?.*)?$/, (r) => {
    if (r.request().method() === 'POST') {
      sends.push(r.request().postData() ?? '')
      return r.fulfill(json({ message: 'Success.' }))
    }
    r.fulfill(json({ data: { data: [], current_page: 1, last_page: 1 }, unread_emails: 0 }))
  })

  await page.goto(`${BASE}/settings/profile`, { waitUntil: 'domcontentloaded' })
  await page.evaluate((tk) => localStorage.setItem('_token', tk), TOKEN)
  await page.goto(`${BASE}/mail/secured-mail`, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: /Send e-mail|Send email/ }).first().waitFor()
  await page.waitForTimeout(500)

  // --- The button opens the form on this page
  await page.getByRole('button', { name: /Send e-mail|Send email/ }).first().click()
  const opened = await page.locator('#subject').waitFor({ timeout: 8000 }).then(() => true).catch(() => false)
  ok('Send e-mail opens the form on the Sikker Mail page', opened)
  await page.screenshot({ path: 'screenshots/secure-mail-compose-open.png' })

  if (opened) {
    ok('the form says it is sent as Sikker Mail', await page.getByText(/Sendes som Sikker Mail|Sent as Secure Mail/i).count() > 0)
    ok('the code fields are shown', await page.locator('#password').isVisible() && await page.locator('#confirm_password').isVisible())

    // --- Sending posts an encrypted mail, closes the form and reloads the list
    const recipient = page.locator('input#recipient').first()
    await recipient.fill('modtager@example.dk')
    await recipient.press('Enter')
    await page.locator('#subject').fill('E2E sikker mail')
    const editor = page.locator('.ql-editor, [contenteditable="true"]').first()
    await editor.click()
    await editor.type('Hej fra E2E')
    await page.locator('#password').fill('1234')
    await page.locator('#confirm_password').fill('1234')
    await page.locator('#password_hint').fill('Fire cifre')
    const loadsBefore = listLoads
    await page.getByRole('button', { name: /^(Send|Send e-mail)$/ }).last().click()
    await page.waitForTimeout(1500)
    ok('one send was posted', sends.length === 1)
    ok('the send is encrypted', /is_encrypted[\s\S]*true/.test(sends[0] ?? ''))
    ok('the form closed after sending', await page.locator('#subject').count() === 0)
    ok('the secure mail list was loaded again', listLoads > loadsBefore)
    await page.screenshot({ path: 'screenshots/secure-mail-compose-sent.png' })

    // --- Edge: opened again, then leaving for another folder closes it
    await page.getByRole('button', { name: /Send e-mail|Send email/ }).first().click()
    await page.locator('#subject').waitFor()
    await page.locator('nav').getByRole('link', { name: /Indbakke|Inbox/ }).first().click()
    await page.waitForURL(/\/mail\/inbox/)
    await page.waitForTimeout(800)
    ok('going to Indbakke closes the form', await page.locator('#subject').count() === 0)
  }

  ok('no page errors', errors.length === 0)
  if (errors.length) console.log(errors)
} finally {
  await browser.close()
}

process.exit(results.every(Boolean) ? 0 : 1)
