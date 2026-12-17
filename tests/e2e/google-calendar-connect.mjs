/**
 * Browser E2E for Roadmap #655, tickets 01, 06 and 09: the "Google Calendar" section in the
 * "Subscribe to calendar" window (components/modules/user/my-calendar/modal-subscribe.vue)
 * and the completion page in the sign-in popup (pages/google-calendar/complete.vue).
 *
 * The endpoints are stubbed with route interception, so no Google client id
 * or Google account is needed:
 *   GET  /api/user/google-calendar/status      -> { available, status, google_email }
 *   GET  /api/user/google-calendar/auth-url    -> { url }
 *   POST /api/user/google-calendar/disconnect  -> { message }
 *   POST /api/user/google-calendar/complete    -> { success, message } (ticket 09)
 * The stubbed sign-in URL points at the backend's callback path, which answers
 * the way the real one does since ticket 09: a redirect to the web app's
 * /google-calendar/complete?code=... page. That real page calls the stubbed
 * complete endpoint with the employee's token and signals the window on the
 * web origin. One case cuts window.opener first, as Google's pages often do,
 * so only the BroadcastChannel/storage signal can reach the window.
 *
 * What this proves, from the calendar page and from a citizen's employment-cases page:
 * 1. Hidden: not available, an older backend (404), a server error (500) and a
 *    malformed answer all leave the window as it is today (the URL part is
 *    there, no Google section, no error).
 * 2. Connect: the Connect button opens a popup; when the popup reports success,
 *    the window shows "Connected as <email>" and a success toast.
 * 3. Connected: Disconnect asks for confirmation; Cancel sends nothing; confirming
 *    sends one POST to disconnect and the window shows Connect again.
 * 4. Reconnect (ticket 06): needs_reconnect shows the warning, a Reconnect button
 *    and Disconnect; Reconnect opens the sign-in popup, and when the popup reports
 *    success the window reloads the status and shows "Connected as <email>".
 * 5. The duty-schedule variant (Settings, Profile) never asks for the status
 *    and never shows the section.
 * 6. Ticket 09: with the opener cut, the window still learns the outcome; a
 *    refused completion shows the failure in the window and the reason in the
 *    popup; the completion page with nobody signed in says so, calls nothing
 *    and never goes to the login page; without a code it says it failed.
 *
 * Runs as dev+staff@awork.dk (never dev@awork.dk). Mint a token in the backend folder (local DB only):
 *   php artisan tinker --execute='echo App\Models\User::where("email","dev+staff@awork.dk")->first()->createToken("e2e")->plainTextToken;'
 * CO_CITIZEN_UUID: a citizen dev+staff can open, e.g. citizen 1:
 *   php artisan tinker --execute='echo App\Models\Citizen::find(1)->uuid;'
 *
 * Env:  CO_TOKEN (required), CO_CITIZEN_UUID (required), CO_BASE_URL (default http://localhost:3000),
 *       CO_API_URL (default http://127.0.0.1:8000), CO_SHOT_DIR
 * Run:  node tests/e2e/google-calendar-connect.mjs (see tests/e2e/README.md)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const TOKEN = process.env.CO_TOKEN
const CITIZEN = process.env.CO_CITIZEN_UUID
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const API = (process.env.CO_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000
const EMAIL = 'anna.e2e@gmail.com'

if (!TOKEN || !CITIZEN) {
    console.error('CO_TOKEN and CO_CITIZEN_UUID are required.')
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

// What the stubbed backend answers. Each case sets it before opening the window.
const stub = {
    status: { code: 200, body: { available: false, status: 'not_connected', google_email: null } },
    statusCalls: 0,
    authUrlCalls: 0,
    disconnectCalls: 0,
    completeCalls: [],
    // What POST /complete answers; null = success.
    completeRefusal: null,
    // Ticket 09: the callback cuts window.opener before going on, as Google's pages often do.
    cutOpener: false,
}
const COMPLETION_CODE = 'e2eCompletionCode123'
const REFUSAL = 'This Google sign-in was started by another user, so nothing was connected. Connect from your own calendar instead.'
const NOT_AVAILABLE = { available: false, status: 'not_connected', google_email: null }
const NOT_CONNECTED = { available: true, status: 'not_connected', google_email: null }
const CONNECTED = { available: true, status: 'connected', google_email: EMAIL }
const NEEDS_RECONNECT = { available: true, status: 'needs_reconnect', google_email: EMAIL }

const COMPLETE_URL = `${BASE}/google-calendar/complete?code=${COMPLETION_CODE}`
const CUT_OPENER_PAGE = `<!DOCTYPE html><html><body><script>
    window.opener = null;
    location.replace(${JSON.stringify(COMPLETE_URL)});
</script></body></html>`

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const problems = []

async function fulfillJson(route, body, status = 200) {
    await route.fulfill({ status, contentType: 'application/json', body: typeof body === 'string' ? body : JSON.stringify(body) })
}

try {
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } })

    // Context-wide, so the sign-in popup is stubbed too.
    await context.route('**/api/user/google-calendar/status', (route) => {
        stub.statusCalls++
        return fulfillJson(route, stub.status.body, stub.status.code)
    })
    await context.route('**/api/user/google-calendar/auth-url', (route) => {
        stub.authUrlCalls++
        return fulfillJson(route, { url: `${API}/api/google-calendar/callback?code=e2e&state=e2e` })
    })
    await context.route('**/api/user/google-calendar/disconnect', (route) => {
        if (route.request().method() !== 'POST') return route.fallback()
        stub.disconnectCalls++
        stub.status = { code: 200, body: NOT_CONNECTED }
        return fulfillJson(route, { message: 'Google Calendar disconnected' })
    })
    await context.route('**/api/google-calendar/callback**', (route) => {
        // Ticket 09: the real callback stores nothing and redirects to the web app's completion page.
        if (stub.cutOpener) return route.fulfill({ status: 200, contentType: 'text/html', body: CUT_OPENER_PAGE })
        return route.fulfill({ status: 302, headers: { Location: COMPLETE_URL, 'Cache-Control': 'no-store' } })
    })
    await context.route('**/api/user/google-calendar/complete', (route) => {
        if (route.request().method() !== 'POST') return route.fallback()
        stub.completeCalls.push({ auth: route.request().headers()['authorization'] || '', body: route.request().postDataJSON() })
        if (stub.completeRefusal) return fulfillJson(route, { success: false, message: stub.completeRefusal }, 403)
        // The real endpoint connects here, for the employee who started the sign-in.
        stub.status = { code: 200, body: CONNECTED }
        return fulfillJson(route, { success: true, message: 'Google Calendar is connected.' })
    })

    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))

    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
    await Promise.all([
        page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
        page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
    ])
    await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })

    const dialog = () => page.getByRole('dialog').filter({ hasText: 'Subscribe to calendar' })
    const section = () => page.locator('[data-testid="google-calendar-section"]')

    async function openWindow(button) {
        const statusSeen = page.waitForResponse((r) => r.url().includes('/api/user/google-calendar/status'), { timeout: 15000 }).catch(() => null)
        await button.click()
        await dialog().waitFor({ state: 'visible' })
        await dialog().locator('input[readonly]').waitFor({ state: 'visible' })
        await statusSeen
        await page.waitForTimeout(400)
    }

    async function closeWindow() {
        await page.keyboard.press('Escape')
        await dialog().waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {})
        await page.waitForTimeout(300)
    }

    async function runFrom(where, gotoPage, subscribeButton) {
        console.log(`\n${where}`)
        await gotoPage()

        // 1) Hidden states: the window looks as it does today.
        const hiddenCases = [
            ['not available', 200, NOT_AVAILABLE],
            ['older backend (404)', 404, { message: 'Not Found' }],
            ['server error (500)', 500, { message: 'Server Error' }],
            ['malformed answer', 200, '<html>oops</html>'],
        ]
        for (const [label, code, body] of hiddenCases) {
            stub.status = { code, body }
            await openWindow(subscribeButton())
            check(`${where}: ${label} shows the calendar URL`, await dialog().locator('input[readonly]').isVisible())
            check(`${where}: ${label} hides the Google section`, (await section().count()) === 0)
            check(`${where}: ${label} shows no Google error`, (await dialog().getByText(/could not be connected|something went wrong/i).count()) === 0)
            if (label === 'not available') await page.screenshot({ path: `${SHOT}/gcal-${where}-01-hidden.png` })
            await closeWindow()
        }

        // 2) Connect.
        stub.status = { code: 200, body: NOT_CONNECTED }
        await openWindow(subscribeButton())
        check(`${where}: connect state shows the section`, (await section().getAttribute('data-view').catch(() => null)) === 'connect')
        const connect = section().locator('[data-testid="google-calendar-connect"]')
        check(`${where}: Connect button visible`, await connect.isVisible())
        check(`${where}: explains that the subscription and the connection are two calendars in Google`,
            await section().locator('[data-testid="google-calendar-two-calendars-note"]').isVisible())
        await page.screenshot({ path: `${SHOT}/gcal-${where}-02-connect.png` })

        const authBefore = stub.authUrlCalls
        const completesBefore = stub.completeCalls.length
        const [popup] = await Promise.all([page.waitForEvent('popup', { timeout: 10000 }), connect.click()])
        await popup.waitForEvent('close', { timeout: 15000 }).catch(() => {})
        check(`${where}: Connect asks for the sign-in URL once`, stub.authUrlCalls === authBefore + 1)
        const completion = stub.completeCalls[completesBefore]
        check(`${where}: the completion page sends the code once, as the signed-in employee`,
            stub.completeCalls.length === completesBefore + 1 && completion?.body?.code === COMPLETION_CODE && completion?.auth === `Bearer ${TOKEN}`,
            JSON.stringify({ calls: stub.completeCalls.length - completesBefore, body: completion?.body }))
        check(`${where}: the completion page closed itself after connecting`, popup.isClosed())
        await section().locator(`text=Connected as ${EMAIL}`).waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
        check(`${where}: after the popup reports success the window shows the account`, await section().getByText(`Connected as ${EMAIL}`).isVisible().catch(() => false))
        check(`${where}: success toast`, await page.getByText('Google Calendar is connected', { exact: false }).first().isVisible().catch(() => false))
        await page.screenshot({ path: `${SHOT}/gcal-${where}-03-connected.png` })

        // 3) Disconnect, with the confirm dialog.
        const disconnectsBefore = stub.disconnectCalls
        await section().locator('[data-testid="google-calendar-disconnect"]').click()
        const confirm = page.getByRole('dialog').filter({ hasText: 'The CitizenOne calendar and its events will be removed' })
        await confirm.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {})
        check(`${where}: Disconnect asks for confirmation first`, await confirm.isVisible().catch(() => false))
        check(`${where}: nothing is sent before confirming`, stub.disconnectCalls === disconnectsBefore)
        await page.screenshot({ path: `${SHOT}/gcal-${where}-04-confirm.png` })

        await confirm.getByRole('button', { name: 'Cancel' }).click()
        await confirm.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {})
        check(`${where}: Cancel sends nothing`, stub.disconnectCalls === disconnectsBefore)
        check(`${where}: Cancel keeps the subscribe window open`, await dialog().isVisible())

        await section().locator('[data-testid="google-calendar-disconnect"]').click()
        await confirm.waitFor({ state: 'visible', timeout: 5000 })
        await confirm.getByRole('button', { name: 'Disconnect' }).click()
        await page.waitForFunction(() => document.querySelector('[data-testid="google-calendar-section"]')?.getAttribute('data-view') === 'connect', null, { timeout: 10000 }).catch(() => {})
        check(`${where}: confirming sends one disconnect`, stub.disconnectCalls === disconnectsBefore + 1)
        check(`${where}: after disconnect the window offers Connect again (status reloaded)`, (await section().getAttribute('data-view').catch(() => null)) === 'connect')
        await closeWindow()

        // 4) Reconnect warning.
        stub.status = { code: 200, body: NEEDS_RECONNECT }
        await openWindow(subscribeButton())
        check(`${where}: needs_reconnect shows the warning`, await section().getByText('Your access to Google has stopped').isVisible().catch(() => false))
        const reconnect = section().locator('[data-testid="google-calendar-reconnect"]')
        check(`${where}: needs_reconnect shows Reconnect`, await reconnect.isVisible().catch(() => false))
        check(`${where}: needs_reconnect still offers Disconnect`, await section().getByRole('button', { name: 'Disconnect' }).isVisible().catch(() => false))
        await page.screenshot({ path: `${SHOT}/gcal-${where}-05-reconnect.png` })

        // 5) Reconnect opens the sign-in popup; after success the window reloads the status to connected.
        const authBeforeReconnect = stub.authUrlCalls
        const [reconnectPopup] = await Promise.all([page.waitForEvent('popup', { timeout: 10000 }), reconnect.click()])
        await reconnectPopup.waitForEvent('close', { timeout: 15000 }).catch(() => {})
        check(`${where}: Reconnect asks for the sign-in URL once`, stub.authUrlCalls === authBeforeReconnect + 1)
        await page.waitForFunction(() => document.querySelector('[data-testid="google-calendar-section"]')?.getAttribute('data-view') === 'connected', null, { timeout: 10000 }).catch(() => {})
        check(`${where}: after reconnecting the window shows connected (status reloaded)`, (await section().getAttribute('data-view').catch(() => null)) === 'connected')
        check(`${where}: after reconnecting the warning is gone`, (await section().getByText('Your access to Google has stopped').count()) === 0)
        check(`${where}: after reconnecting the account is shown`, await section().getByText(`Connected as ${EMAIL}`).isVisible().catch(() => false))
        await page.screenshot({ path: `${SHOT}/gcal-${where}-06-reconnected.png` })
        await closeWindow()

        if (where !== 'calendar') return

        // 6) Ticket 09: Google cut window.opener; the storage/broadcast signal still reaches the window.
        stub.status = { code: 200, body: NOT_CONNECTED }
        stub.cutOpener = true
        await openWindow(subscribeButton())
        const [cutPopup] = await Promise.all([page.waitForEvent('popup', { timeout: 10000 }), section().locator('[data-testid="google-calendar-connect"]').click()])
        await page.waitForFunction(() => document.querySelector('[data-testid="google-calendar-section"]')?.getAttribute('data-view') === 'connected', null, { timeout: 15000 }).catch(() => {})
        check(`${where}: with the opener cut, the window still shows connected`, (await section().getAttribute('data-view').catch(() => null)) === 'connected')
        check(`${where}: with the opener cut, the success toast still shows`, await page.getByText('Google Calendar is connected', { exact: false }).first().isVisible().catch(() => false))
        await cutPopup.waitForEvent('close', { timeout: 5000 }).catch(() => {})
        stub.cutOpener = false
        await closeWindow()

        // 7) Ticket 09: the backend refuses the completion (another employee's link).
        stub.status = { code: 200, body: NOT_CONNECTED }
        stub.completeRefusal = REFUSAL
        await openWindow(subscribeButton())
        const [refusedPopup] = await Promise.all([page.waitForEvent('popup', { timeout: 10000 }), section().locator('[data-testid="google-calendar-connect"]').click()])
        await refusedPopup.locator('[data-testid="google-calendar-complete"][data-view="failed"]').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
        check(`${where}: a refused completion shows the backend's reason in the popup`, await refusedPopup.getByText(REFUSAL).isVisible().catch(() => false))
        check(`${where}: a refused completion keeps the popup open with a Close button`, await refusedPopup.getByRole('button', { name: 'Close window' }).isVisible().catch(() => false))
        await refusedPopup.screenshot({ path: `${SHOT}/gcal-${where}-08-complete-refused.png` }).catch(() => {})
        await section().getByText('could not be connected', { exact: false }).waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
        check(`${where}: a refused completion shows the failure in the window`, await section().getByText(/could not be connected|was not connected/i).first().isVisible().catch(() => false))
        check(`${where}: a refused completion leaves Connect in the window`, (await section().getAttribute('data-view').catch(() => null)) === 'connect')
        await refusedPopup.close().catch(() => {})
        stub.completeRefusal = null
        await closeWindow()
    }

    await runFrom('calendar', async () => {
        await page.goto(`${BASE}/calendar`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
        await page.getByRole('button', { name: 'Subscribe', exact: true }).waitFor({ state: 'visible', timeout: TIMEOUT })
    }, () => page.getByRole('button', { name: 'Subscribe', exact: true }))

    await runFrom('employment-cases', async () => {
        await page.goto(`${BASE}/citizens/${CITIZEN}/employment-cases`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
        await page.getByRole('button', { name: 'Subscribe', exact: true }).waitFor({ state: 'visible', timeout: TIMEOUT })
    }, () => page.getByRole('button', { name: 'Subscribe', exact: true }))

    // 8) Ticket 09: the completion page on its own.
    console.log('\ncompletion page')
    const stranger = await browser.newContext({ viewport: { width: 500, height: 600 } })
    const strangerCalls = []
    await stranger.route('**/api/**', (route) => {
        strangerCalls.push(route.request().url())
        return fulfillJson(route, { message: 'Unauthenticated.' }, 401)
    })
    const lone = await stranger.newPage()
    await lone.goto(COMPLETE_URL, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await lone.locator('[data-testid="google-calendar-complete"][data-view="signedOut"]').waitFor({ state: 'visible', timeout: 20000 }).catch(() => {})
    check('not signed in: the page says so', await lone.getByText('You aren\'t signed in to CitizenOne in this browser', { exact: false }).isVisible().catch(() => false))
    await lone.waitForTimeout(1500)
    check('not signed in: the page stays put (no login page)', new URL(lone.url()).pathname === '/google-calendar/complete', lone.url())
    check('not signed in: nothing is sent to complete', !strangerCalls.some((u) => u.includes('/google-calendar/complete')))
    await lone.screenshot({ path: `${SHOT}/gcal-09-complete-signed-out.png` })

    await lone.goto(`${BASE}/google-calendar/complete`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await lone.locator('[data-testid="google-calendar-complete"][data-view="failed"]').waitFor({ state: 'visible', timeout: 20000 }).catch(() => {})
    check('no code: the page says the connection was not made', await lone.getByText('Google Calendar was not connected', { exact: false }).isVisible().catch(() => false))
    await stranger.close()

    // 9) The duty-schedule variant never shows the section.
    console.log('\nsettings/profile (duty schedule)')
    stub.status = { code: 200, body: CONNECTED }
    const callsBefore = stub.statusCalls
    await page.goto(`${BASE}/settings/profile`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    const disclosure = page.getByRole('button', { name: 'Calendar subscription' })
    await disclosure.waitFor({ state: 'visible', timeout: TIMEOUT }).catch(() => {})
    const dutyButton = page.getByRole('button', { name: 'Subscribe to my shifts' })
    if (!(await dutyButton.isVisible().catch(() => false))) await disclosure.click().catch(() => {})
    if (await dutyButton.isVisible({ timeout: 5000 }).catch(() => false)) {
        await dutyButton.click()
        await dialog().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
        await page.waitForTimeout(1000)
        check('duty schedule: the window opened', await dialog().isVisible().catch(() => false))
        check('duty schedule: status is not requested', stub.statusCalls === callsBefore)
        check('duty schedule: no Google section', (await section().count()) === 0)
        await page.screenshot({ path: `${SHOT}/gcal-profile-07-duty-schedule.png` })
    } else {
        check('duty schedule: "Subscribe to my shifts" found on Settings, Profile', false, 'open it by hand and confirm there is no Google section')
    }
} catch (error) {
    failures++
    console.error(`  FAIL unexpected error - ${error.message}`)
} finally {
    await browser.close()
}

if (problems.length) {
    console.error('\nPage errors:')
    for (const p of problems) console.error(`  ${p}`)
}
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed')
process.exit(failures ? 1 : 0)
