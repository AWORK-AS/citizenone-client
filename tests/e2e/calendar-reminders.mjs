/**
 * Browser E2E for Roadmap #490: reminders in the calendar.
 *
 * What this proves:
 * 1. The week view shows my reminders in a row above the hours: a daily one
 *    on each day, an hourly one once a day with no tick box, a shared one;
 *    a colleague's own reminder never.
 * 2. "Forfaldne påmindelser" lists the ones missed on earlier days, one line a
 *    reminder with how many days.
 * 3. The box ticks today's occurrence off: struck through at once, the toggle
 *    is sent with silent: true (no "completed" email), and it stays ticked
 *    after a reload; a second click unticks it.
 * 4. "Vis påmindelser" hides them (and the overdue box), and is remembered.
 * 5. The month view shows them in the day cells.
 * 6. A double click on a day asks "Begivenhed / Påmindelse"; "Påmindelse"
 *    opens the reminder form on that day at 09:00, and the saved reminder
 *    shows in the calendar.
 * 7. A click on a reminder's title opens it.
 *
 * Needs the Roadmap #490 fixture (an admin with reminders dated from today).
 * Env:  CO_FIXTURE (the fixture's JSON: token, today), CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 * Run:  node tests/e2e/calendar-reminders.mjs (see tests/e2e/README.md)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const FIXTURE = JSON.parse(process.env.CO_FIXTURE || '{}')
const TOKEN = FIXTURE.token
const TODAY = FIXTURE.today
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000
const NEW_TITLE = `Ny490 ${Date.now()}`

if (!TOKEN || !TODAY) {
    console.error('CO_FIXTURE with token and today is required.')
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

const addDays = (day, n) => {
    const [y, m, d] = day.split('-').map(Number)
    const date = new Date(Date.UTC(y, m - 1, d + n))
    return date.toISOString().slice(0, 10)
}

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const problems = []

try {
    const context = await browser.newContext({ viewport: { width: 1500, height: 1000 }, locale: 'da-DK' })
    const page = await context.newPage()
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))

    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
    await Promise.all([
        page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
        page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
    ])
    await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })

    const portal = page.locator('#headlessui-portal-root')
    const dismissGotIt = async () => {
        const gotIt = portal.getByRole('button', { name: /^(got it|forstået|forstått|uppfattat|ok)$/i })
        if (await gotIt.count()) await gotIt.first().click().catch(() => {})
    }
    const remindersLoaded = () => page.waitForResponse((r) => /\/api\/user\/reminders\/calendar\/occurrences/.test(r.url()) && r.request().method() === 'GET', { timeout: TIMEOUT })
    const openCalendar = async () => {
        await Promise.all([remindersLoaded(), page.goto(`${BASE}/calendar`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })])
        await page.waitForTimeout(800)
        await dismissGotIt()
    }
    const selectView = async (name) => {
        const button = page.getByRole('button', { name }).first()
        await Promise.all([remindersLoaded().catch(() => null), button.click()])
        await page.waitForTimeout(800)
    }
    const row = page.getByTestId('calendar-reminder-row')
    const chip = (scope, title, due) => scope.locator(`[data-testid="calendar-reminder"]${due ? `[data-due="${due}"]` : ''}`, { hasText: title })

    // ---- 1. The week view ---------------------------------------------------------------------
    console.log('Week view')
    await openCalendar()
    await selectView(/^(Uge|Week)$/)
    await row.waitFor({ timeout: TIMEOUT })
    const dailyCount = await chip(row, 'Daily490').count()
    check('the daily reminder shows on several days', dailyCount >= 4, `count ${dailyCount}`)
    const hourly = chip(row, 'Hourly490', `${TODAY} 08:00:00`)
    check('the hourly reminder shows once today', (await hourly.count()) === 1)
    check('... with no tick box', (await hourly.getByTestId('calendar-reminder-toggle').count()) === 0)
    check('... and its repeat as the time', /time/i.test(await hourly.innerText()), await hourly.innerText().catch(() => ''))
    check('the shared reminder shows', (await chip(row, 'Shared490').count()) === 1)
    check("a colleague's own reminder does not", (await page.getByText('Bo490').count()) === 0)
    await page.screenshot({ path: path.join(SHOT, 'roadmap490-1-week.png') })

    // ---- 2. Overdue ----------------------------------------------------------------------------
    console.log('Overdue')
    const overdue = page.getByTestId('calendar-overdue-reminders')
    check('"Forfaldne påmindelser" is shown', await overdue.isVisible())
    const overdueText = await overdue.innerText().catch(() => '')
    check('... with the missed one-off and the daily one, once each',
        (overdueText.match(/Overdue490/g) || []).length === 1 && (overdueText.match(/Daily490/g) || []).length === 1, overdueText)
    check('... the daily one says how many days', /3 (dage|days)/.test(overdueText), overdueText)

    // ---- 3. Tick off ---------------------------------------------------------------------------
    console.log('Tick off')
    const todayDaily = () => chip(row, 'Daily490', `${TODAY} 10:00:00`)
    const box = () => todayDaily().getByTestId('calendar-reminder-toggle')
    const [toggleRequest] = await Promise.all([
        page.waitForRequest((r) => /\/api\/user\/reminders\/toggle\/status$/.test(r.url()) && r.method() === 'POST', { timeout: TIMEOUT }),
        page.waitForResponse((r) => /\/api\/user\/reminders\/toggle\/status$/.test(r.url()), { timeout: TIMEOUT }),
        box().click(),
    ])
    const body = toggleRequest.postDataJSON()
    check('the toggle is sent silent for that occurrence',
        body.silent === true && body.due_date_time === `${TODAY} 10:00:00` && typeof body.reminder_uuid === 'string', JSON.stringify(body))
    check('the box is ticked', (await box().getAttribute('aria-checked')) === 'true')
    check('the title is struck through', (await todayDaily().locator('.line-through').count()) === 1)
    await page.screenshot({ path: path.join(SHOT, 'roadmap490-2-ticked.png') })

    await openCalendar()
    await selectView(/^(Uge|Week)$/)
    check('still ticked after a reload', (await box().getAttribute('aria-checked')) === 'true')
    await Promise.all([
        page.waitForResponse((r) => /\/api\/user\/reminders\/toggle\/status$/.test(r.url()), { timeout: TIMEOUT }),
        box().click(),
    ])
    check('a second click unticks it', (await box().getAttribute('aria-checked')) === 'false')

    // ---- 4. The switch -------------------------------------------------------------------------
    console.log('Vis påmindelser')
    const toggle = page.getByTestId('calendar-reminders-toggle').getByRole('switch')
    await toggle.click()
    await page.waitForTimeout(500)
    check('switched off, no reminders and no overdue box',
        (await page.getByTestId('calendar-reminder').count()) === 0 && (await overdue.count()) === 0)
    let asked = 0
    const countAsks = (r) => { if (/\/reminders\/calendar\/occurrences/.test(r.url())) asked++ }
    page.on('request', countAsks)
    await page.goto(`${BASE}/calendar`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
    await page.waitForTimeout(2500)
    check('remembered after a reload, and nothing is asked for', (await page.getByTestId('calendar-reminder').count()) === 0 && asked === 0, `asked ${asked}`)
    page.off('request', countAsks)
    await Promise.all([remindersLoaded(), page.getByTestId('calendar-reminders-toggle').getByRole('switch').click()])
    await page.waitForTimeout(800)
    check('switched on again, they are back', (await page.getByTestId('calendar-reminder').count()) > 0)

    // ---- 5. Month view -------------------------------------------------------------------------
    console.log('Month view')
    await selectView(/^(Måned|Month)$/)
    const todayCell = page.locator(`div.lg\\:grid > div:has(> div > time[datetime="${TODAY}"])`).first()
    check("today's cell shows the daily reminder", (await chip(todayCell, 'Daily490').count()) === 1, await todayCell.innerText().catch(() => ''))
    await page.screenshot({ path: path.join(SHOT, 'roadmap490-3-month.png') })

    // ---- 6. A new reminder from a day ----------------------------------------------------------
    console.log('Create from a day')
    let day = addDays(TODAY, 1)
    if (!(await page.locator(`div.lg\\:grid time[datetime="${day}"]`).count())) day = addDays(TODAY, -1)
    await page.locator(`div.lg\\:grid time[datetime="${day}"]`).first().dblclick()
    const choice = portal.getByTestId('calendar-create-choice')
    await choice.waitFor({ timeout: TIMEOUT })
    check('a double click asks "Begivenhed / Påmindelse"',
        (await choice.getByTestId('calendar-create-event').count()) === 1 && (await choice.getByTestId('calendar-create-reminder').count()) === 1)
    await page.screenshot({ path: path.join(SHOT, 'roadmap490-4-choice.png') })
    await choice.getByTestId('calendar-create-reminder').click()
    await portal.locator('#title').waitFor({ timeout: TIMEOUT })
    await page.waitForTimeout(400)
    const shown = await portal.locator('#date_time').inputValue()
    const [, , dd] = day.split('-')
    check('the form opens on that day at 09:00', shown.startsWith(`${Number(dd)}.`) && shown.endsWith('09:00'), shown)
    await portal.locator('#title').fill(NEW_TITLE)
    await portal.locator('#repeat').click()
    await page.locator('.multiselect-option:visible', { hasText: /^(Aldrig|Never)$/ }).first().click()
    await portal.locator('.ck-editor__editable').first().click()
    await page.keyboard.type('Fra kalenderen')
    const [saveRequest] = await Promise.all([
        page.waitForRequest((r) => /\/api\/user\/reminders$/.test(r.url()) && r.method() === 'POST', { timeout: TIMEOUT }),
        remindersLoaded(),
        portal.getByRole('button', { name: /^(Gem|Save)$/ }).click(),
    ])
    const saved = saveRequest.postDataJSON()
    check('saved with that day at 09:00', saved.date_time === `${day} 09:00`, saved.date_time)
    await page.waitForTimeout(800)
    check('the new reminder shows in the calendar', (await chip(page, NEW_TITLE, `${day} 09:00:00`).count()) >= 1)

    // A double click on a chip is not a new event.
    await chip(page, NEW_TITLE).first().dblclick()
    await page.waitForTimeout(400)
    check('a double click on a reminder does not ask what to create', (await portal.getByTestId('calendar-create-choice').count()) === 0)
    await page.keyboard.press('Escape').catch(() => {})
    await page.waitForTimeout(400)

    // ---- 7. Open -------------------------------------------------------------------------------
    console.log('Open')
    await Promise.all([
        page.waitForResponse((r) => /\/api\/user\/reminders\/[0-9a-f-]{36}$/.test(r.url()) && r.request().method() === 'GET', { timeout: TIMEOUT }),
        chip(page, NEW_TITLE).first().getByTestId('calendar-reminder-open').click(),
    ])
    await page.waitForTimeout(600)
    check('the title opens the reminder', (await portal.getByText(NEW_TITLE).count()) >= 1)
    await page.screenshot({ path: path.join(SHOT, 'roadmap490-5-open.png') })
} catch (error) {
    failures++
    console.error(`  FAIL unexpected: ${error.message}`)
} finally {
    await browser.close()
}

for (const p of problems) console.error(`  ${p}`)
check('no page errors', problems.length === 0)
console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed')
process.exit(failures ? 1 : 0)
