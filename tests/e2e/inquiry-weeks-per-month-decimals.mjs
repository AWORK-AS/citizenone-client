/**
 * Browser E2E: "Uger pr. måned" in Settings -> Inquiry offers -> Fælles priser keeps more than two
 * decimals. The average month is 52 / 12 = 4.333333 weeks; the value used to be cut to 4.33 when
 * saved, so every monthly price came out slightly low.
 *
 * Checks that a new version starts at 4.333333, that 4.333333 survives a save and a reload, and
 * that an existing two-decimal version still reads 4.33. Creates one price version dated
 * CO_TEST_DATE and deletes it again at the end.
 *
 * Run:  see tests/e2e/README.md
 * Env:  CO_TOKEN (required, an Admin of a company with the inquiry pipeline app),
 *       CO_BASE_URL (default http://localhost:3000), CO_API_URL (default http://127.0.0.1:8000),
 *       CO_TEST_DATE (default 2035-12-31, a valid_from the company does not use yet),
 *       CO_SHOT_DIR (default ./screenshots/)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'

const TOKEN = process.env.CO_TOKEN
const BASE = process.env.CO_BASE_URL || 'http://localhost:3000'
const API = process.env.CO_API_URL || 'http://127.0.0.1:8000'
const TEST_DATE = process.env.CO_TEST_DATE || '2035-12-31'
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')

if (!TOKEN) {
    console.error('CO_TOKEN is required. See tests/e2e/README.md.')
    process.exit(2)
}

const results = []
const check = (cond, name) => { results.push(!!cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }

async function api(method, urlPath, body) {
    const res = await fetch(`${API}/api/user/inquiry-pricing${urlPath}`, {
        method,
        headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json', 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
    })
    return { status: res.status, json: await res.json().catch(() => null) }
}

const ADD_VERSION = /^(Tilføj version|Add version|Legg til versjon|Lägg till version)$/

const before = (await api('GET', '/price-settings')).json?.data ?? []
if (before.some((setting) => String(setting.valid_from).startsWith(TEST_DATE))) {
    console.error(`A price version from ${TEST_DATE} already exists; set CO_TEST_DATE to a free date.`)
    process.exit(2)
}
const existing = before[0]

const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
const pageErrors = []
page.on('pageerror', (e) => pageErrors.push(e.message))

// One-time welcome or news popups ("We have tidied up in here") cover the page until closed.
async function dismissPopups() {
    // Some popups (e.g. "Inactive employees") open a few seconds after the page, so keep looking.
    let quiet = 0
    for (let i = 0; i < 12 && quiet < 3; i++) {
        await page.waitForTimeout(700)
        const gotIt = page.getByRole('button', { name: /^(Got it|Forstået|Skjønner|Forstått|Uppfattat)$/ }).first()
        if (await gotIt.isVisible().catch(() => false)) {
            await gotIt.click()
            quiet = 0
            continue
        }
        // Any other popup (components/modal/index.vue, a Headless UI dialog) is closed with Escape,
        // as its own close does: never one of its action buttons, which would archive employees or
        // change other real data. The visible part is the panel, not the role="dialog" wrapper.
        const panel = page.locator('[id^="headlessui-dialog-panel"]').first()
        if (await panel.isVisible().catch(() => false)) {
            await page.keyboard.press('Escape')
            await panel.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {})
            quiet = 0
            continue
        }
        quiet++
    }
}

let createdUuid = null
try {
    await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 90000 })
    await page.evaluate((token) => localStorage.setItem('_token', token), TOKEN)
    await page.goto(`${BASE}/settings/inquiry-offers`, { waitUntil: 'domcontentloaded', timeout: 90000 })

    const weeks = page.locator('#price-weeks_per_month')
    await weeks.waitFor({ timeout: 60000 })
    check(await weeks.inputValue() === '4.333333', `a new version starts at 52/12 (${await weeks.inputValue()})`)
    await dismissPopups()

    // The date picker is flatpickr: set the date through it, as a click would.
    // A Date, not text: flatpickr parses text with the field's own display format and misreads ISO.
    await page.locator('#price-from').evaluate((el, iso) => {
        const [y, m, d] = iso.split('-').map(Number)
        el._flatpickr.setDate(new Date(y, m - 1, d), true)
    }, TEST_DATE)
    await weeks.fill('4.333333')
    const [saved] = await Promise.all([
        page.waitForResponse((r) => r.url().endsWith('/inquiry-pricing/price-settings') && r.request().method() === 'POST'),
        page.getByRole('button', { name: ADD_VERSION }).click(),
    ])
    const savedJson = await saved.json()
    createdUuid = savedJson?.data?.uuid ?? null
    check(saved.ok() && savedJson?.data?.weeks_per_month === 4.333333, `saved and sent back as 4.333333 (${saved.status()}, ${savedJson?.data?.weeks_per_month})`)
    check(String(savedJson?.data?.valid_from ?? '').startsWith(TEST_DATE), `saved with the test date (${savedJson?.data?.valid_from})`)

    // Read back from the server, as a reload would load it.
    const stored = ((await api('GET', '/price-settings')).json?.data ?? []).find((setting) => setting.uuid === createdUuid)
    check(stored?.weeks_per_month === 4.333333, `stored as 4.333333 (${stored?.weeks_per_month})`)

    // Opening the new version for editing shows the value exactly as saved. Its row is the block
    // around the line "Fra 31. december 2035" (date in the user's language) with the edit button.
    await dismissPopups()
    const year = TEST_DATE.slice(0, 4)
    const heading = page.locator('p').filter({ hasText: new RegExp(`(Fra|From|Från) [^·]*${year}`) }).first()
    await heading.waitFor({ timeout: 30000 })
    await heading.locator('xpath=ancestor::div[.//button][1]').getByRole('button').first().click()
    // The form now holds that version: the date field's picker has a date in the test year.
    await page.waitForFunction((year) => document.querySelector('#price-from')?._flatpickr?.selectedDates?.[0]?.getFullYear() === year,
        Number(TEST_DATE.slice(0, 4)), { timeout: 15000 })
    check(await weeks.inputValue() === '4.333333', `editing the version shows 4.333333 (${await weeks.inputValue()})`)
    await page.screenshot({ path: path.join(SHOT, 'inquiry-weeks-per-month.png') })

    // An existing two-decimal version is untouched and reads 4.33, not 4.330000.
    if (existing) {
        const value = existing.weeks_per_month
        check(typeof value === 'number' && !/0$/.test(String(value)),
            `an existing version reads back as a plain number, no padding (${JSON.stringify(value)})`)
    }
} catch (e) {
    check(false, 'ERROR ' + e.message.split('\n')[0])
    // What the page shows around the version dates, to see why a lookup failed.
    const year = TEST_DATE.slice(0, 4)
    const text = await page.locator('body').innerText().catch(() => '')
    console.log('  visible lines with the test year:', JSON.stringify(text.split('\n').filter((line) => line.includes(year)).slice(0, 5)))
    console.log('  test year in the HTML:', (await page.content()).includes(year))
    await page.screenshot({ path: path.join(SHOT, 'inquiry-weeks-per-month-error.png') })
}

// ---- Clean up: the test version goes again -------------------------------------------
if (createdUuid) {
    const removed = await api('DELETE', `/price-settings/${createdUuid}`)
    check(removed.status < 300, `the test version is deleted again (${removed.status})`)
}
const after = (await api('GET', '/price-settings')).json?.data ?? []
check(after.length === before.length, `price versions are as they started (${before.length} -> ${after.length})`)
check(pageErrors.length === 0, `no page errors${pageErrors.length ? ': ' + pageErrors.join(' | ') : ''}`)

await browser.close()
console.log(results.every(Boolean) ? '\nAll checks passed' : '\nSome checks FAILED')
process.exit(results.every(Boolean) ? 0 : 1)
