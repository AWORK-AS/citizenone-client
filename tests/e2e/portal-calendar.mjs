/**
 * Browser E2E for Roadmap #379: the citizen's own calendar in Citizen Access.
 *
 * What this proves:
 * 1. Off by default: the citizen has no "Kalender" menu item and the API
 *    answers 403, also when the page is opened directly.
 * 2. An admin turns "Kalender" on for citizens under Settings -> Company ->
 *    Portal access (with the confirmation) and saves.
 * 3. The citizen then gets "Kalender" in the menu and sees their own events
 *    (on them, owned by them, invited to) in day, week and month view, a
 *    cancelled one marked, never the private one; no create/edit/delete;
 *    the detail shows time, title and employee but never the description,
 *    which is not even in the answer from the server.
 * 4. Turned off again: the menu item goes and the API answers 403.
 *
 * Needs the Roadmap #379 fixture (an admin, a citizen with portal access and
 * events today). The company row is written back by the fixture's cleanup.
 * Env:  CO_FIXTURE (the fixture's JSON), CO_SET_CALENDAR (optional: the fixture script, used only
 *       when the database refuses the settings save because of another pending migration), CO_BASE_URL (default http://localhost:3000),
 *       CO_API_URL (default http://127.0.0.1:8000), CO_SHOT_DIR
 * Run:  node tests/e2e/portal-calendar.mjs (see tests/e2e/README.md)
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
const CONFIRM = /^(Confirm|Bekræft|Bekreft|Bekräfta)$/
const DUTY = /^(Duty schedules|Vagtplaner|Vaktplaner)$/
const CALENDAR = /^(Calendar|Kalender)$/
const EDIT = /^(Edit|Rediger|Redigera|Slet|Delete|Ta bort)$/

if (!FIXTURE.admin_token || !FIXTURE.citizen_token) {
    console.error('CO_FIXTURE with admin_token and citizen_token is required.')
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

async function citizenApi(query = '') {
    const res = await fetch(`${API}/api/citizen/calendar/events${query}`, {
        headers: { Authorization: `Bearer ${FIXTURE.citizen_token}`, Accept: 'application/json' },
    })
    return { status: res.status, text: await res.text() }
}

async function signIn(context, token, landing, meUrl) {
    const page = await context.newPage()
    page.setDefaultTimeout(30000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.evaluate((t) => { localStorage.setItem('_token', t) }, token)
    await Promise.all([
        page.waitForResponse((r) => r.url().endsWith(meUrl) && r.request().method() === 'GET', { timeout: TIMEOUT }),
        page.goto(`${BASE}${landing}`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
    ])
    await page.waitForTimeout(800)
    return { page, errors }
}

const menuItem = (page) => page.locator('li:visible', { hasText: /^\s*(Kalender|Calendar)\s*$/ })

async function setCitizenCalendar(page, on) {
    // The form is filled from the company in /api/user; wait for a fresh one.
    await Promise.all([
        page.waitForResponse((r) => r.url().endsWith('/api/user') && r.request().method() === 'GET', { timeout: TIMEOUT }),
        page.goto(`${BASE}/settings/company`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
    ])
    await page.waitForTimeout(1000)
    const gotIt = page.getByRole('button', { name: GOT_IT })
    await gotIt.first().waitFor({ timeout: 6000 }).then(() => gotIt.first().click()).catch(() => {})

    // The citizen block is the one with "Vagtplaner"; patients have a "Kalender" too.
    const citizenGrid = page.locator('div.grid', { has: page.getByRole('switch', { name: DUTY }) })
    const toggle = citizenGrid.getByRole('switch', { name: CALENDAR })
    if (!(await toggle.isVisible().catch(() => false))) {
        await page.getByRole('button', { name: /Portaladgang|Portal access|Portaltilgang|Portalåtkomst/ }).first().click()
    }
    await toggle.waitFor()
    const before = await toggle.getAttribute('aria-checked')
    if (before !== String(on)) {
        await toggle.click()
        if (on) {
            await page.getByRole('button', { name: CONFIRM }).last().click()
        }
    }
    check(`settings: the citizen "Kalender" switch is ${on ? 'on' : 'off'} (was ${before})`, (await toggle.getAttribute('aria-checked')) === String(on))
    await page.screenshot({ path: `${SHOT}/portal-calendar-settings-${on ? 'on' : 'off'}.png` })

    const [saveRes] = await Promise.all([
        page.waitForResponse((r) => r.url().endsWith('/api/user/company/update/details') && r.request().method() === 'PUT', { timeout: TIMEOUT }),
        page.locator('form').getByRole('button', { name: SAVE }).first().click(),
    ])
    const sent = JSON.parse(saveRes.request().postData() || '{}')
    check(`settings: the save sends citizen.calendar = ${on}`, sent?.portal_visibility?.citizen?.calendar === on, JSON.stringify(sent?.portal_visibility))
    const body = await saveRes.json().catch(() => null)

    // A database that is missing a column from another pending migration refuses every company save.
    // Then the same value is set through the fixture so the citizen side can still be tested.
    if (saveRes.status() === 400 && /Unknown column/.test(body?.message ?? '') && process.env.CO_SET_CALENDAR) {
        notCovered.push(`the real settings save (${body.message.match(/Unknown column '[^']+'/)?.[0]} on this database)`)
        console.log(`  note settings save refused by this database (${body.message.match(/Unknown column '[^']+'/)?.[0]}); setting it through the fixture`)
        execFileSync('php', [process.env.CO_SET_CALENDAR, 'set-calendar', on ? 'on' : 'off'])
        return
    }
    check(`settings: saved, the company now has the citizen calendar ${on ? 'on' : 'off'}`,
        saveRes.status() === 200 && body?.data?.portal_visibility?.citizen?.calendar === on,
        `${saveRes.status()} ${JSON.stringify(body?.data?.portal_visibility?.citizen ?? body?.message ?? body?.errors)}`)
}

/** Reloads the citizen's start page and waits for the menu to know the sections. */
async function reloadCitizen(page) {
    await Promise.all([
        page.waitForResponse((r) => r.url().endsWith('/api/citizen') && r.request().method() === 'GET', { timeout: TIMEOUT }),
        page.goto(`${BASE}/citizen/overview`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
    ])
    await page.waitForTimeout(1000)
}

/** Opens the calendar page and returns the events answer it loaded. */
async function openCalendar(page) {
    const [res] = await Promise.all([
        page.waitForResponse((r) => r.url().includes('/api/citizen/calendar/events'), { timeout: TIMEOUT }),
        menuItem(page).first().click(),
    ])
    await page.waitForURL('**/citizen/calendar', { timeout: TIMEOUT })
    await page.waitForTimeout(800)
    return res
}

async function eventsAfter(page, action) {
    const [res] = await Promise.all([
        page.waitForResponse((r) => r.url().includes('/api/citizen/calendar/events') && r.status() === 200, { timeout: TIMEOUT }),
        action(),
    ])
    await page.waitForTimeout(800)
    return res
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
    const adminContext = await browser.newContext({ viewport: { width: 1400, height: 1000 } })
    const citizenContext = await browser.newContext({ viewport: { width: 1400, height: 1000 } })

    console.log('1. Off by default')
    const off = await citizenApi()
    check('API: 403 while the section is off', off.status === 403, String(off.status))
    const { page: citizen, errors: citizenErrors } = await signIn(citizenContext, FIXTURE.citizen_token, '/citizen/overview', '/api/citizen')
    const overviewItems = await citizen.locator('li:visible', { hasText: /^\s*(Overblik|Overview|Daglig oversigt|Oversigt)\s*$/ }).count()
    const menuTexts = (await citizen.locator('nav li:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean)
    check('menu: no "Kalender" for the citizen (menu has loaded)', menuTexts.length > 0 && (await menuItem(citizen).count()) === 0, JSON.stringify(menuTexts) + ' ' + overviewItems)
    await citizen.goto(`${BASE}/citizen/calendar`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await citizen.waitForTimeout(2500)
    const titlesOff = await citizen.getByText(/E2E379/).count()
    check('page opened directly: no events are shown', titlesOff === 0, String(titlesOff))
    await citizen.screenshot({ path: `${SHOT}/portal-calendar-off.png` })

    console.log('2. The admin turns it on')
    const { page: admin, errors: adminErrors } = await signIn(adminContext, FIXTURE.admin_token, '/overview', '/api/user')
    await setCitizenCalendar(admin, true)

    console.log('3. The citizen sees their own calendar')
    await reloadCitizen(citizen)
    check('menu: "Kalender" is there', await menuItem(citizen).first().waitFor({ timeout: 15000 }).then(() => true, () => false))
    const dayRes = await openCalendar(citizen)
    const dayBody = await dayRes.text()
    check('API: 200 with the section on', dayRes.status() === 200, String(dayRes.status()))
    check('API: the description is not sent', !dayBody.includes(FIXTURE.description))
    check('API: no participants, owners or citizen records are sent',
        !/"calendar_users"|"calendar_owners"|"citizen"\s*:|"citizen_id"/.test(dayBody))

    // The day view loads the whole month; make sure today's events are in it.
    const titles = JSON.parse(dayBody).data.map((e) => e.title)
    check('API: exactly the citizen\'s own events, the private one left out',
        JSON.stringify(titles.filter((t) => t.startsWith('E2E379')).sort()) === JSON.stringify([...FIXTURE.visible].sort()), JSON.stringify(titles))

    for (const title of FIXTURE.visible) {
        check(`day view: "${title}" is shown`, await citizen.getByText(title).first().isVisible().catch(() => false))
    }
    check('day view: the private event is not shown', (await citizen.getByText(FIXTURE.hidden[0]).count()) === 0)
    check('day view: no edit or delete actions', (await citizen.getByRole('menuitem', { name: EDIT }).count()) === 0
        && (await citizen.getByRole('button', { name: EDIT }).count()) === 0)
    await citizen.screenshot({ path: `${SHOT}/portal-calendar-day.png`, fullPage: true })

    // A double click on an empty slot creates an event for staff; here nothing may open.
    await citizen.locator('[data-testid="portal-calendar"]').dblclick({ position: { x: 600, y: 500 } }).catch(() => {})
    await citizen.waitForTimeout(600)
    check('day view: a double click does not open a new event form', (await citizen.locator('form input[name="title"]').count()) === 0)

    await citizen.getByText('E2E379 Lægebesøg').first().click()
    const detail = citizen.locator('[data-testid="portal-calendar-event"]')
    await detail.waitFor({ timeout: 10000 }).catch(() => {})
    const detailText = (await detail.innerText().catch(() => '')).replace(/\s+/g, ' ')
    check('detail: title, time and employee are shown',
        detailText.includes('E2E379 Lægebesøg') && detailText.includes('09:00') && detailText.includes('09:45') && detailText.includes(FIXTURE.employee), detailText)
    check('detail: the description is not on the page', !(await citizen.content()).includes(FIXTURE.description))
    check('detail: not marked cancelled', (await citizen.locator('[data-testid="portal-calendar-event-cancelled"]').count()) === 0)
    await citizen.screenshot({ path: `${SHOT}/portal-calendar-detail.png` })
    await citizen.keyboard.press('Escape')
    await citizen.waitForTimeout(500)

    await citizen.getByText('E2E379 Aflyst tid').first().click()
    await citizen.locator('[data-testid="portal-calendar-event-cancelled"]').waitFor({ timeout: 10000 }).catch(() => {})
    check('detail: a cancelled appointment is marked', await citizen.locator('[data-testid="portal-calendar-event-cancelled"]').isVisible().catch(() => false))
    await citizen.screenshot({ path: `${SHOT}/portal-calendar-cancelled.png` })
    await citizen.keyboard.press('Escape')
    await citizen.waitForTimeout(500)

    await eventsAfter(citizen, () => citizen.locator('[data-testid="portal-calendar-view-week"]').click())
    check('week view: the owned event is shown', await citizen.getByText('E2E379 Hjemmebesøg').first().isVisible().catch(() => false))
    check('week view: the private event is not shown', (await citizen.getByText(FIXTURE.hidden[0]).count()) === 0)
    await citizen.screenshot({ path: `${SHOT}/portal-calendar-week.png`, fullPage: true })

    await eventsAfter(citizen, () => citizen.locator('[data-testid="portal-calendar-view-month"]').click())
    check('month view: the invited event is shown', (await citizen.getByText('E2E379 Gruppetur').count()) > 0)
    check('month view: no edit or delete actions', (await citizen.getByRole('menuitem', { name: EDIT }).count()) === 0)
    await citizen.screenshot({ path: `${SHOT}/portal-calendar-month.png`, fullPage: true })

    console.log('4. Turned off again')
    await setCitizenCalendar(admin, false)
    await reloadCitizen(citizen)
    check('menu: "Kalender" is gone again', (await menuItem(citizen).count()) === 0)
    const offAgain = await citizenApi()
    check('API: 403 again', offAgain.status === 403, String(offAgain.status))
    const tooWide = await citizenApi('?start_date=2026-01-01&end_date=2026-06-30')
    check('API: (still off, so 403 before any range check)', tooWide.status === 403, String(tooWide.status))

    check('no page errors (citizen)', citizenErrors.length === 0, citizenErrors.join(' | '))
    check('no page errors (admin)', adminErrors.length === 0, adminErrors.join(' | '))
} catch (error) {
    failures++
    console.error('  FAIL unexpected error -', error.message)
} finally {
    await browser.close()
}

if (notCovered.length) console.log(`\nNot covered here: ${[...new Set(notCovered)].join('; ')}`)
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed')
process.exit(failures ? 1 : 0)
