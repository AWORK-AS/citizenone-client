/**
 * Browser E2E for the mail window: new mail in the reading pane, drafts and the
 * reply panel.
 *
 * Mails are mocked (no IMAP server needed); drafts go to the real API, and
 * every draft this test makes is deleted again at the end.
 *
 * Needs a user with a connected SMTP mailbox (any address; the inbox is mocked).
 * Run:  see tests/e2e/README.md
 * Env:  CO_TOKEN (required, that user), CO_BASE_URL (default http://localhost:3001),
 *       CO_API_URL (default http://localhost:8001)
 */
import { chromium } from 'playwright-core'

const TOKEN = process.env.CO_TOKEN
const BASE = process.env.CO_BASE_URL || 'http://localhost:3001'
const API = process.env.CO_API_URL || 'http://localhost:8001'

if (!TOKEN) {
  console.error('Missing CO_TOKEN. Mint one (see tests/e2e/README.md) and pass it as CO_TOKEN.')
  process.exit(2)
}

const results = []
const ok = (name, cond) => { results.push(cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }

const api = async (method, urlPath) => {
  const res = await fetch(`${API}/api/user${urlPath}`, { method, headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' } })
  return res.status === 204 ? null : res.json()
}
const draftUuids = async () => ((await api('GET', '/mail-drafts'))?.data ?? []).map((d) => d.uuid)

const now = new Date()
const inbox = [
  { header: { uid: 990001, from: 'Lotte Vind', from_email: 'lotte@example.dk', subject: 'E2E handleplan', date: now.toISOString() },
    flags: { seen: 'Seen' }, attachments: [], bodies: { html: '<p>Hej</p>' } },
]

const before = new Set(await draftUuids())
const browser = await chromium.launch({ channel: 'chrome', headless: true })
// A short window on purpose: the buttons must stay reachable on a laptop screen.
const page = await browser.newPage({ viewport: { width: 1440, height: 800 } })
page.setDefaultTimeout(60000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

try {
  await page.route(/\/api\/user\/emails(\?.*)?$/, (r) => r.request().method() === 'GET'
    ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { data: inbox, current_page: 1, last_page: 1 }, unread_emails: 0 }) })
    : r.continue())
  await page.goto(`${BASE}/settings/profile`, { waitUntil: 'domcontentloaded' })
  await page.evaluate((tk) => localStorage.setItem('_token', tk), TOKEN)
  await page.goto(`${BASE}/mail/inbox`, { waitUntil: 'domcontentloaded' })
  await page.getByText('E2E handleplan').first().waitFor()

  // --- New mail opens in the reading pane, not as a pop-up
  await page.getByRole('button', { name: /Send e-mail|Send email/ }).first().click()
  await page.locator('#subject').waitFor()
  ok('new mail opens in the pane, not a dialog', await page.locator('[role="dialog"] #subject').count() === 0)

  // --- Labels are not repeated as placeholders (the "Til Til" bug)
  for (const id of ['subject']) {
    const ph = await page.locator(`#${id}`).getAttribute('placeholder')
    ok(`#${id} has no placeholder repeating its label`, !ph)
  }
  const toPh = await page.locator('input#recipient').first().getAttribute('placeholder').catch(() => '')
  ok('recipient field has no placeholder repeating its label', !toPh)

  // --- Send button visible without scrolling the page
  const send = page.locator('#formEmail button[type="submit"]')
  const box = await send.boundingBox()
  ok('Send is inside the window', !!box && box.y + box.height <= 800)
  ok('page itself does not scroll', await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight))

  // --- Signature button sits inside the editor toolbar
  const sig = await page.getByRole('button', { name: /Indsæt underskrift|Insert signature/ }).boundingBox()
  const bar = await page.locator('#formEmail .ck.ck-toolbar').boundingBox()
  ok('signature button inside the toolbar', !!sig && !!bar && sig.y >= bar.y && sig.y + sig.height <= bar.y + bar.height)

  // --- Draft: typing saves it, closing keeps it
  await page.locator('#subject').fill('E2E kladde')
  await page.waitForTimeout(4000)
  const afterType = (await draftUuids()).filter((u) => !before.has(u))
  ok('typing saves a draft on the server', afterType.length === 1)

  // --- Reply panel opens under the mail with its own draft
  await page.getByText('E2E handleplan').first().click()
  ok('picking a mail closes the new-mail pane', await page.locator('#subject').count() === 0)
  await page.getByRole('button', { name: /^(Svar|Reply)$/ }).first().click()
  await page.locator('#reply-content').fill('E2E svar')
  await page.waitForTimeout(4000)
  const afterReply = (await draftUuids()).filter((u) => !before.has(u))
  ok('reply saves its own draft', afterReply.length === 2)

  ok('no page errors', errors.length === 0)
} finally {
  // Remove only the drafts this run made.
  for (const uuid of (await draftUuids()).filter((u) => !before.has(u))) await api('DELETE', `/mail-drafts/${uuid}`)
  await browser.close()
}

const failed = results.filter((r) => !r).length
console.log(failed ? `\n${failed} failed` : '\nall passed')
process.exit(failed ? 1 : 0)
