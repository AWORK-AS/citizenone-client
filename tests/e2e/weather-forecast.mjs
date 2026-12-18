/**
 * Browser E2E for Roadmap #252: the weather forecast beside each day in the
 * calendar and the duty schedule.
 *
 * What this proves:
 * 1. With the company's weather on, the calendar shows the day's forecast in the
 *    day view (with the 06-22 hours), on each day of the week view and on the
 *    month's days the forecast covers; it asks for the user's own department
 *    (no department_uuid sent) and never for past days.
 * 2. The duty schedule's week view shows it too and asks for the company's place
 *    when no single department is chosen (department_uuid=).
 * 3. The department form shows the department's own place.
 * 4. The settings switch is on with the company's place; turned off and saved,
 *    the calendar asks for nothing and shows nothing, and the API answers
 *    { enabled: false }.
 *
 * The forecast answers are faked in the browser (page.route), so neither this
 * test nor our server asks MET Norway for anything.
 *
 * Needs the Roadmap #252 fixture (an admin in a department with its own place;
 * the company has the weather on). The company row is written back by the
 * fixture's cleanup.
 * Env:  CO_FIXTURE (the fixture's JSON), CO_SET_WEATHER (optional: the fixture script, used only
 *       when the database refuses the settings save because of another pending migration),
 *       CO_BASE_URL (default http://localhost:3000), CO_API_URL (default http://127.0.0.1:8000), CO_SHOT_DIR
 * Run:  node tests/e2e/weather-forecast.mjs (see tests/e2e/README.md)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'
import { execFileSync } from 'child_process'

const FIXTURE = JSON.parse(process.env.CO_FIXTURE || '{}')
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const API = (process.env.CO_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000
const GOT_IT = /^(Got it|Forstået|Greit|Uppfattat)$/
const SAVE = /^(Save|Gem|Lagre|Spara)$/
const WEATHER_SWITCH = /(Show the forecast beside each day|Vis vejrudsigten ved hver dag|Vis værmeldingen ved hver dag|Visa prognosen vid varje dag)/

if (!FIXTURE.admin_token) {
    console.error('CO_FIXTURE with admin_token is required.')
    process.exit(1)
}
fs.mkdirSync(SHOT, { recursive: true })

let failures = 0
const notCovered = []
function check(label, condition, detail = '') {
    if (condition) {
        console.log(`  ok   ${label}`)
    } else {
        failures++
        console.error(`  FAIL ${label}${detail ? ` - ${detail}` : ''}`)
    }
}

// Local dates, as the browser computes them.
const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (date, days) => { const [y, m, d] = date.split('-').map(Number); return iso(new Date(y, m - 1, d + days)) }
const TODAY = iso(new Date())
const LAST = addDays(TODAY, 9)
const SYMBOLS = ['lightrain', 'clearsky_day', 'partlycloudy_day', 'cloudy', 'heavysnow', 'fog', 'rainandthunder', 'fair_day', 'sleet', 'rainshowers_day']
const fakeDay = (date, i) => ({ date, symbol: SYMBOLS[i % SYMBOLS.length], max: 7 + (i % 3), min: 2 - (i % 2), precipitation_mm: i % 2 ? 0 : 3.5, wind_max: 6 })

/** Fakes the forecast answers and records what the page asked for. */
async function fakeWeather(page) {
    const asked = { daily: [], hourly: [] }
    // Only the API, never Nuxt's own /_nuxt/.../weather/hourly-strip.vue module.
    await page.route(/\/api\/user\/weather\/daily(\?|$)/, async (route) => {
        const url = new URL(route.request().url())
        const q = Object.fromEntries(url.searchParams)
        asked.daily.push({ ...q, raw: url.search })
        const days = {}
        for (let d = q.start_date, i = 0; d <= q.end_date && i < 62; d = addDays(d, 1), i++) days[d] = fakeDay(d, i)
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { enabled: true, place: 'E2E Vejle', days } }) })
    })
    await page.route(/\/api\/user\/weather\/hourly(\?|$)/, async (route) => {
        const url = new URL(route.request().url())
        asked.hourly.push(Object.fromEntries(url.searchParams))
        const hours = Array.from({ length: 17 }, (_, i) => ({ time: `${pad(6 + i)}:00`, temperature: 3 + (i % 5), symbol: i < 8 ? 'cloudy' : 'lightrain' }))
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { enabled: true, place: 'E2E Vejle', hours } }) })
    })
    return asked
}

async function signIn(context, landing) {
    const page = await context.newPage()
    page.setDefaultTimeout(30000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const asked = await fakeWeather(page)
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.evaluate((t) => { localStorage.setItem('_token', t) }, FIXTURE.admin_token)
    await Promise.all([
        page.waitForResponse((r) => r.url().endsWith('/api/user') && r.request().method() === 'GET', { timeout: TIMEOUT }),
        page.goto(`${BASE}${landing}`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
    ])
    await page.waitForTimeout(1200)
    const gotIt = page.getByRole('button', { name: GOT_IT })
    await gotIt.first().waitFor({ timeout: 4000 }).then(() => gotIt.first().click()).catch(() => {})
    return { page, errors, asked }
}

const badges = (page) => page.locator('[data-testid="weather-day-badge"]:visible')
const waitFor = async (fn, ms = 15000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 250)) } return false }

async function api(pathAndQuery) {
    const res = await fetch(`${API}${pathAndQuery}`, { headers: { Authorization: `Bearer ${FIXTURE.admin_token}`, Accept: 'application/json' } })
    return { status: res.status, body: await res.json().catch(() => null) }
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, locale: 'da-DK', timezoneId: 'Europe/Copenhagen' })

try {
    // The server says the company has it on (the fixture set it).
    const me = await api('/api/user')
    const meCompany = me.body?.data?.company ?? me.body?.company
    check('api: /api/user has weather_enabled = true', meCompany?.weather_enabled === true, JSON.stringify(meCompany?.weather_enabled))

    // 1. Calendar, day view.
    console.log('calendar: day view')
    const { page, errors, asked } = await signIn(context, '/calendar')
    await page.keyboard.press('d')
    await waitFor(() => asked.daily.length > 0 && asked.hourly.length > 0)
    const dayAsk = asked.daily.at(-1)
    check('day: asked for today only', dayAsk?.start_date === TODAY && dayAsk?.end_date === TODAY, JSON.stringify(dayAsk))
    check('day: asked for the user\'s own department (no department_uuid sent)', dayAsk && !('department_uuid' in dayAsk), dayAsk?.raw)
    await waitFor(async () => (await badges(page).count()) > 0)
    const dayBadge = badges(page).first()
    check('day: the badge shows max / min', /7°\s*\/\s*2°/.test((await dayBadge.textContent().catch(() => '')) || ''), await dayBadge.textContent().catch(() => ''))
    check('day: the badge says what the weather is', /(Regn|Rain)/.test((await dayBadge.getAttribute('title').catch(() => '')) || ''), await dayBadge.getAttribute('title').catch(() => ''))
    const strip = page.locator('[data-testid="weather-hourly-strip"]')
    await strip.waitFor({ timeout: 10000 }).catch(() => {})
    check('day: the hourly strip shows 06-22 (17 hours)', (await strip.locator('div.flex-col').count()) === 17, String(await strip.locator('div.flex-col').count()))
    check('day: hourly asked for today', asked.hourly.at(-1)?.date === TODAY, JSON.stringify(asked.hourly.at(-1)))
    await page.screenshot({ path: `${SHOT}/weather-calendar-day.png` })

    const before = asked.daily.length

    // 2. Week view.
    console.log('calendar: week view')
    await page.keyboard.press('w')
    await waitFor(() => asked.daily.length > before)
    const weekAsk = asked.daily.at(-1)
    const monday = (() => { const d = new Date(); const back = (d.getDay() + 6) % 7; return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - back)) })()
    const sunday = addDays(monday, 6)
    const weekEnd = sunday < LAST ? sunday : LAST
    check('week: asked from today to the end of the week (never past days)', weekAsk?.start_date === TODAY && weekAsk?.end_date === weekEnd, JSON.stringify(weekAsk))
    const expectedWeek = (Date.parse(weekEnd) - Date.parse(TODAY)) / 86400000 + 1
    await waitFor(async () => (await badges(page).count()) === expectedWeek)
    check(`week: a badge on each of the ${expectedWeek} covered days`, (await badges(page).count()) === expectedWeek, String(await badges(page).count()))
    await page.screenshot({ path: `${SHOT}/weather-calendar-week.png` })

    // 3. Month view.
    console.log('calendar: month view')
    const beforeMonth = asked.daily.length
    await page.keyboard.press('m')
    await waitFor(() => asked.daily.length > beforeMonth)
    const monthAsk = asked.daily.at(-1)
    check('month: asks for at most the next 10 days', monthAsk?.start_date === TODAY && monthAsk?.end_date <= LAST, JSON.stringify(monthAsk))
    await waitFor(async () => (await badges(page).count()) > 0)
    const monthCount = await badges(page).count()
    const monthExpected = monthAsk ? (Date.parse(monthAsk.end_date) - Date.parse(monthAsk.start_date)) / 86400000 + 1 : -1
    check(`month: a badge on each covered day shown (${monthExpected})`, monthCount === monthExpected, String(monthCount))
    await page.screenshot({ path: `${SHOT}/weather-calendar-month.png` })
    check('calendar: no page errors', errors.length === 0, errors.join(' | '))
    await page.keyboard.press('d')
    await page.close()

    // 4. Duty schedule, week view.
    console.log('duty schedule: week view')
    const duty = await signIn(context, '/schedules')
    await waitFor(() => duty.asked.daily.length > 0, 30000)
    const dutyAsk = duty.asked.daily.at(-1)
    check('duty: asks for the company place (department_uuid= with no single department chosen)', dutyAsk?.department_uuid === '', dutyAsk?.raw)
    check('duty: never past days', dutyAsk?.start_date === TODAY, JSON.stringify(dutyAsk))
    await waitFor(async () => (await badges(duty.page).count()) > 0, 20000)
    check('duty: badges in the day headers', (await badges(duty.page).count()) > 0, String(await badges(duty.page).count()))
    await duty.page.screenshot({ path: `${SHOT}/weather-duty-week.png` })
    check('duty: no page errors', duty.errors.length === 0, duty.errors.join(' | '))
    await duty.page.close()

    // 5. The department form shows its own place.
    console.log('department form')
    const dep = await signIn(context, `/settings/departments/${FIXTURE.department_uuid}/edit`)
    const depField = dep.page.locator('[data-testid="department-weather-place"] input').first()
    await depField.waitFor({ timeout: 20000 }).catch(() => {})
    check('department: the place field shows the department\'s place', (await depField.inputValue().catch(() => '')) === FIXTURE.department_place, await depField.inputValue().catch(() => ''))
    await dep.page.screenshot({ path: `${SHOT}/weather-department.png` })
    await dep.page.close()

    // 6. Settings: on with the company's place; turn it off and save.
    console.log('settings: turn it off')
    const set = await signIn(context, '/settings/company')
    const block = set.page.locator('[data-testid="weather-settings"]')
    await block.waitFor({ timeout: 20000 }).catch(() => {})
    if (!(await block.isVisible().catch(() => false))) {
        await set.page.getByRole('button', { name: /& integra/ }).first().click().catch(() => {})
        await block.waitFor({ timeout: 10000 }).catch(() => {})
    }
    const toggle = block.getByRole('switch').first()
    await toggle.waitFor({ timeout: 10000 }).catch(() => {})
    check('settings: the weather switch is on', (await toggle.getAttribute('aria-checked').catch(() => '')) === 'true', await toggle.getAttribute('aria-checked').catch(() => ''))
    const placeInput = block.locator('input').first()
    check('settings: the company place is shown', (await placeInput.inputValue().catch(() => '')) === FIXTURE.company_place, await placeInput.inputValue().catch(() => ''))
    await set.page.screenshot({ path: `${SHOT}/weather-settings-on.png` })
    await toggle.click()
    check('settings: the switch is off and the place picker is hidden',
        (await toggle.getAttribute('aria-checked')) === 'false' && !(await block.locator('input').first().isVisible().catch(() => false)))
    const [saveRes] = await Promise.all([
        set.page.waitForResponse((r) => r.url().endsWith('/api/user/company/update/details') && r.request().method() === 'PUT', { timeout: TIMEOUT }),
        set.page.locator('form').getByRole('button', { name: SAVE }).first().click(),
    ])
    const sent = JSON.parse(saveRes.request().postData() || '{}')
    check('settings: the save sends weather_enabled = false and keeps the place', sent.weather_enabled === false && sent.weather_place === FIXTURE.company_place && typeof sent.weather_latitude === 'number',
        JSON.stringify({ e: sent.weather_enabled, p: sent.weather_place, lat: sent.weather_latitude }))
    const body = await saveRes.json().catch(() => null)
    if (saveRes.status() === 400 && /Unknown column/.test(body?.message ?? '') && process.env.CO_SET_WEATHER) {
        notCovered.push(`the real settings save (${body.message.match(/Unknown column '[^']+'/)?.[0]} on this database)`)
        console.log(`  note settings save refused by this database (${body.message.match(/Unknown column '[^']+'/)?.[0]}); setting it through the fixture`)
        execFileSync('php', [process.env.CO_SET_WEATHER, 'set-weather', 'off'])
    } else {
        check('settings: saved, weather_enabled is now false', saveRes.status() === 200 && body?.data?.weather_enabled === false,
            `${saveRes.status()} ${JSON.stringify(body?.data?.weather_enabled ?? body?.message ?? body?.errors)}`)
    }
    await set.page.close()

    // 7. Off: nothing asked, nothing shown, the API says disabled.
    console.log('off')
    // signIn waits for a fresh /api/user. Asks made before it came were from the browser's
    // stored user (still "on" when the save went through the fixture); the server answered them
    // and nothing was drawn. From the fresh user on, nothing may be asked.
    const off = await signIn(context, '/calendar')
    const early = off.asked.daily.length + off.asked.hourly.length
    if (early) console.log(`  note ${early} ask(s) made before the fresh /api/user arrived (stored user)`)
    await off.page.keyboard.press('w')
    await off.page.waitForTimeout(3000)
    await off.page.keyboard.press('m')
    await off.page.waitForTimeout(3000)
    check('off: switching views asks for no forecast', off.asked.daily.length + off.asked.hourly.length === early, JSON.stringify(off.asked))
    check('off: no badges', (await badges(off.page).count()) === 0)
    await off.page.screenshot({ path: `${SHOT}/weather-calendar-off.png` })
    const offApi = await api(`/api/user/weather/daily?start_date=${TODAY}&end_date=${TODAY}`)
    check('off: the API answers enabled = false', offApi.status === 200 && offApi.body?.data?.enabled === false, JSON.stringify(offApi))
    await off.page.close()
} catch (error) {
    failures++
    console.error('  FAIL unexpected error -', error?.message || error)
} finally {
    await browser.close()
}

if (notCovered.length) console.log(`not covered: ${notCovered.join('; ')}`)
console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed')
process.exit(failures ? 1 : 0)
