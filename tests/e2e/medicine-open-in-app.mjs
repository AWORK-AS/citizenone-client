/**
 * Browser E2E for Roadmap #280: a medicine QR code that opens in a phone's browser.
 *
 * What this proves:
 * 1. iPhone, logged out: /citizens/<uuid>/medicine-journals goes straight to the
 *    "open in the app" page, before the medicine page asks the API for anything.
 *    It has the citizenone:// link to the same card, the App Store and Google
 *    Play links (App Store first) and Safari's app banner pointing at the card.
 *    "Continue in the browser" goes to the login, which returns to the card.
 * 2. Android, logged out: the same page, Google Play first.
 * 3. A desktop browser, logged out: today's flow (the web login), never the page.
 * 4. An iPhone with a session (a token in the browser): never the page.
 * 5. A link that is not a citizen uuid: never the page.
 *
 * Needs no data: the citizen uuid does not have to exist.
 * Env:  CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 * Run:  node tests/e2e/medicine-open-in-app.mjs (see tests/e2e/README.md)
 */
import { chromium, devices } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000
const UUID = '9f1c2d3e-4b5a-4c6d-8e7f-0123456789ab'
const CARD = `/citizens/${UUID}/medicine-journals`
const FALLBACK = `/open-in-app/medicine/${UUID}`
const OPEN_TEXT = /(Åbn i CitizenOne-appen|Open in the CitizenOne app|Åpne i CitizenOne-appen|Öppna i CitizenOne-appen)/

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

const ANDROID = {
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2.6,
}

/** Opens `url` in a fresh browser context and records the medicine page's API calls and any page errors. */
async function open(browser, contextOptions, url, { token } = {}) {
    const context = await browser.newContext(contextOptions)
    if (token) await context.addInitScript((t) => { localStorage.setItem('_token', t) }, token)
    const page = await context.newPage()
    page.setDefaultTimeout(30000)
    const apiCalls = []
    const errors = []
    // Real API calls only, not Nuxt's own /_nuxt/components/api/... source files.
    page.on('request', (r) => { const u = new URL(r.url()); if (!u.pathname.startsWith('/_nuxt/') && u.pathname.startsWith('/api/')) apiCalls.push(r.url()) })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(`${BASE}${url}`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    return { context, page, apiCalls, errors }
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
    // 1. iPhone, logged out.
    console.log('iPhone, logged out')
    const ios = await open(browser, { ...devices['iPhone 13'] }, CARD)
    await ios.page.waitForURL((u) => u.pathname === FALLBACK, { timeout: TIMEOUT }).catch(() => {})
    check('goes to the "open in the app" page', new URL(ios.page.url()).pathname === FALLBACK, ios.page.url())
    const openLink = ios.page.getByTestId('open-in-app-link')
    await openLink.waitFor({ timeout: 30000 }).catch(() => {})
    check('shows "Åbn i CitizenOne-appen"', OPEN_TEXT.test((await openLink.textContent().catch(() => '')) || ''))
    check('the button opens the same card in the app', (await openLink.getAttribute('href')) === `citizenone:/${CARD}`, await openLink.getAttribute('href'))
    const storeKeys = await ios.page.locator('[data-testid^="open-in-app-store-"]').evaluateAll((els) => els.map((el) => el.dataset.testid))
    check('App Store first, then Google Play', JSON.stringify(storeKeys) === JSON.stringify(['open-in-app-store-ios', 'open-in-app-store-android']), JSON.stringify(storeKeys))
    check('the App Store link is the app, not a country store',
        (await ios.page.getByTestId('open-in-app-store-ios').getAttribute('href')) === 'https://apps.apple.com/app/id6737061242')
    check('the Google Play link is the app',
        /play\.google\.com\/store\/apps\/details\?id=com\.aworkAS\.CitizenOne$/.test((await ios.page.getByTestId('open-in-app-store-android').getAttribute('href')) || ''))
    const banner = await ios.page.locator('meta[name="apple-itunes-app"]').getAttribute('content').catch(() => null)
    check('Safari\'s app banner points the app at the card', banner === `app-id=6737061242, app-argument=${BASE}${CARD}`, banner ?? '(none)')
    check('the medicine page asked the API for nothing', ios.apiCalls.length === 0, ios.apiCalls.join(', '))
    check('no page errors', ios.errors.length === 0, ios.errors.join(' | '))
    await ios.page.screenshot({ path: `${SHOT}/open-in-app-iphone.png`, fullPage: true })

    // "Continue in the browser" -> the login, which returns to the card.
    await ios.page.getByTestId('open-in-app-browser').click()
    await ios.page.waitForURL((u) => u.pathname === '/', { timeout: TIMEOUT }).catch(() => {})
    const after = new URL(ios.page.url())
    check('"Continue in the browser" goes to the login that returns to the card', after.pathname === '/' && after.searchParams.get('redirect') === CARD, ios.page.url())
    await ios.context.close()

    // 2. Android, logged out.
    console.log('Android, logged out')
    const android = await open(browser, ANDROID, CARD)
    await android.page.waitForURL((u) => u.pathname === FALLBACK, { timeout: TIMEOUT }).catch(() => {})
    check('goes to the "open in the app" page', new URL(android.page.url()).pathname === FALLBACK, android.page.url())
    await android.page.getByTestId('open-in-app-link').waitFor({ timeout: 30000 }).catch(() => {})
    const androidKeys = await android.page.locator('[data-testid^="open-in-app-store-"]').evaluateAll((els) => els.map((el) => el.dataset.testid))
    check('Google Play first', androidKeys[0] === 'open-in-app-store-android', JSON.stringify(androidKeys))
    await android.page.screenshot({ path: `${SHOT}/open-in-app-android.png`, fullPage: true })
    await android.context.close()

    // 3. Desktop, logged out: today's flow. (Today the citizen tab bar first moves a visitor
    // without the medicine tab - nobody signed in yet - to the first tab, so the login
    // returns to that citizen's timeline. Unchanged by #280.)
    console.log('desktop, logged out')
    const desktop = await open(browser, { viewport: { width: 1400, height: 900 } }, CARD)
    const sameCitizen = (u) => u.pathname === '/' && (u.searchParams.get('redirect') || '').startsWith(`/citizens/${UUID}/`)
    await desktop.page.waitForURL(sameCitizen, { timeout: TIMEOUT }).catch(() => {})
    check('ends at the web login for the same citizen (today\'s flow)', sameCitizen(new URL(desktop.page.url())), desktop.page.url())
    check('never the "open in the app" page', (await desktop.page.getByTestId('open-in-app').count()) === 0)
    await desktop.page.screenshot({ path: `${SHOT}/open-in-app-desktop.png` })
    await desktop.context.close()

    // 4. iPhone with a session: not offered (the fake token then fails like any expired one).
    console.log('iPhone with a session')
    const signedIn = await open(browser, { ...devices['iPhone 13'] }, CARD, { token: 'e2e-280-not-a-real-token' })
    await signedIn.page.waitForTimeout(5000)
    const visited = new URL(signedIn.page.url()).pathname
    check('never the "open in the app" page', visited !== FALLBACK && (await signedIn.page.getByTestId('open-in-app').count()) === 0, signedIn.page.url())
    await signedIn.context.close()

    // 5. Not a citizen uuid: not offered.
    console.log('not a uuid')
    const bad = await open(browser, { ...devices['iPhone 13'] }, '/citizens/not-a-uuid/medicine-journals')
    await bad.page.waitForTimeout(5000)
    check('never the "open in the app" page', !new URL(bad.page.url()).pathname.startsWith('/open-in-app'), bad.page.url())
    await bad.context.close()
} catch (error) {
    failures++
    console.error('  FAIL unexpected error -', error?.message || error)
} finally {
    await browser.close()
}

console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed')
process.exit(failures ? 1 : 0)
