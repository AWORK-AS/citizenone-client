/**
 * Browser E2E for the "Mailingliste" app (Memox, Rita Hansen): the e-mail
 * addresses of the employees the list shows, for a newsletter in Outlook.
 *
 * On Medarbejdere (/employees), for a company that has the app:
 *   M1 the "Mailingliste" button is there and opens the pop-up
 *   M2 the pop-up shows the same addresses as the API, separated by "; "
 *   M3 "Kopiér e-mails" puts exactly those addresses on the clipboard
 *   M4 "Download CSV" gives a file with a byte-order mark, a header and one row per address
 *
 * Who is left out (archived, terminated, do-not-contact, no address) is
 * covered by the backend test tests/Feature/MailingListTest.php.
 *
 * The company must have the app (grant it in the superadmin, or with tinker,
 * before running). Nothing is created or changed by this test.
 *
 * Run:  see tests/e2e/README.md
 * Env:  CO_TOKEN (required, an Admin)
 *       CO_BASE_URL (default http://localhost:3000)
 *       CO_API_URL (default http://127.0.0.1:8000)
 *       CO_NAV_TIMEOUT (optional, ms; default 180000)
 */
import { chromium } from 'playwright-core'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import path from 'path'

const TOKEN = process.env.CO_TOKEN
const BASE = process.env.CO_BASE_URL || 'http://localhost:3000'
const API = process.env.CO_API_URL || 'http://127.0.0.1:8000'
const NAV_TIMEOUT = Number(process.env.CO_NAV_TIMEOUT || 180000)
const HERE = path.dirname(fileURLToPath(import.meta.url))
const SHOT = path.join(HERE, 'screenshots')

if (!TOKEN) {
  console.error('Missing CO_TOKEN. See tests/e2e/README.md.')
  process.exit(2)
}

const results = []
const ok = (name, cond) => { results.push(cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }
const note = (msg) => console.log(`   ${msg}`)

const LANGS = ['dk', 'en', 'no', 'sv'].map((l) => JSON.parse(readFileSync(path.join(HERE, `../../lang/${l}.json`), 'utf8')))
const texts = (key) => LANGS.map((j) => key.split('.').reduce((o, k) => o?.[k], j)).filter(Boolean)

async function api(method, urlPath, body) {
  const url = new URL(`${API}/api/user${urlPath}`)
  if (method === 'GET' && body) for (const [k, v] of Object.entries(body)) url.searchParams.set(k, v)
  const res = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: method !== 'GET' && body ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, json: await res.json().catch(() => null) }
}

let browser
let currentPage

try {
  const listRes = await api('GET', '/employees/export/mailing-list')
  if (listRes.status !== 200) throw new Error(`mailing list API: ${listRes.status} ${JSON.stringify(listRes.json)?.slice(0, 200)} (does the company have the app?)`)
  const recipients = listRes.json?.recipients ?? []
  const expected = recipients.map((r) => r.email).join('; ')
  note(`API: ${recipients.length} recipients, left out ${JSON.stringify(listRes.json?.left_out)}`)

  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, acceptDownloads: true })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE })
  const page = await context.newPage()
  currentPage = page

  await page.goto(`${BASE}/overview`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
  await page.goto(`${BASE}/employees`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT })

  const open = page.locator('[data-test="mailing-list-open"]')
  await open.waitFor({ state: 'visible', timeout: NAV_TIMEOUT })
  const label = ((await open.textContent()) ?? '').trim()
  await open.click()
  const box = page.locator('[data-test="mailing-list-addresses"]')
  await box.waitFor({ state: 'visible', timeout: 30000 })
  ok(`M1 the "${label}" button opens the pop-up`, texts('employees.mailingList.button').includes(label))

  const shown = await box.inputValue()
  ok(`M2 the pop-up shows the API's ${recipients.length} addresses`, shown === expected)

  await page.locator('[data-test="mailing-list-copy"]').click()
  await page.waitForTimeout(300)
  const clip = await page.evaluate(() => navigator.clipboard.readText())
  ok('M3 "Kopiér e-mails" copies exactly those addresses', clip === expected)

  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 30000 }),
    page.locator('[data-test="mailing-list-csv"]').click(),
  ])
  const file = path.join(SHOT, 'mailing-list.csv')
  await download.saveAs(file)
  const csv = readFileSync(file, 'utf8')
  const lines = csv.replace(/^\uFEFF/, '').trimEnd().split('\r\n')
  ok(`M4 the CSV "${download.suggestedFilename()}" has a BOM, a header and ${recipients.length} rows`,
    csv.charCodeAt(0) === 0xfeff && lines.length === recipients.length + 1
    && recipients.every((r, i) => lines[i + 1].endsWith(`"${r.email}"`)))

  await page.screenshot({ path: path.join(SHOT, 'mailing-list.png') })
} catch (error) {
  console.error(`❌ ${error.message}`)
  results.push(false)
  await currentPage?.screenshot({ path: path.join(SHOT, 'mailing-list-failed.png'), fullPage: true }).catch(() => {})
} finally {
  await browser?.close()
}

const passed = results.filter(Boolean).length
console.log(`\n${passed}/${results.length} passed`)
process.exit(results.length > 0 && passed === results.length ? 0 : 1)
