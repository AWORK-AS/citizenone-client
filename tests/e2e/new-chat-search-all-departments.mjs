/**
 * Browser E2E: starting a new chat, the people search covers every department the user has, not
 * only the one picked in the top-bar department switcher.
 *
 * A coordinator at Memox with access to both "Socialfaglig Sjælland" and "Socialfaglig Jylland & Fyn",
 * and Sjælland picked in the top bar, could not find a consultant who is only in Jylland & Fyn: the
 * new-chat form sent the selected department, and the search returned that department only.
 *
 * Read-only: it opens /messages/new, searches, and sends nothing.
 *
 * Run:  see tests/e2e/README.md
 * Env:  CO_TOKEN (required, a user below Admin in two or more departments),
 *       CO_SELECTED_DEPARTMENT (required, the department picked in the top bar, e.g. "Socialfaglig Sjælland"),
 *       CO_FIND_NAME (required, someone only in another of the user's departments, e.g. "Maria Ibrahim"),
 *       CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR (default ./screenshots/)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'

const TOKEN = process.env.CO_TOKEN
const SELECTED = process.env.CO_SELECTED_DEPARTMENT
const FIND = process.env.CO_FIND_NAME
const BASE = process.env.CO_BASE_URL || 'http://localhost:3000'
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')

if (!TOKEN || !SELECTED || !FIND) {
    console.error('CO_TOKEN, CO_SELECTED_DEPARTMENT and CO_FIND_NAME are required. See tests/e2e/README.md.')
    process.exit(2)
}

const results = []
const check = (cond, name) => { results.push(!!cond); console.log(`${cond ? '✅' : '❌'} ${name}`) }

const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
const pageErrors = []
page.on('pageerror', (e) => pageErrors.push(e.message))

// One-time welcome or news popups cover the page until closed. Only "Got it" or Escape: never a
// popup's own action buttons, which could change real data.
async function dismissPopups() {
    let quiet = 0
    for (let i = 0; i < 12 && quiet < 3; i++) {
        await page.waitForTimeout(700)
        const gotIt = page.getByRole('button', { name: /^(Got it|Forstået|Skjønner|Forstått|Uppfattat)$/ }).first()
        if (await gotIt.isVisible().catch(() => false)) {
            await gotIt.click()
            quiet = 0
            continue
        }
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

try {
    // The top bar's department is remembered in the browser (store/department.js, persisted); set it
    // to the coordinator's own department, as in the customer's case.
    await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 90000 })
    await page.evaluate(([token, department]) => {
        localStorage.setItem('_token', token)
        localStorage.setItem('departmentStore', JSON.stringify({
            selectedDepartment: { name: department },
            selectedDepartmentColor: '',
            selectedDepartmentName: department,
        }))
    }, [TOKEN, SELECTED])

    const searchResponse = page.waitForResponse((r) => r.url().includes('/user/employees/all/list') && r.request().method() === 'GET', { timeout: 90000 })
    await page.goto(`${BASE}/messages/new`, { waitUntil: 'domcontentloaded', timeout: 90000 })
    const response = await searchResponse
    const url = new URL(response.url())
    const people = (await response.json())?.data ?? []
    const names = people.map((person) => `${person.firstname ?? ''} ${person.lastname ?? ''} ${person.name ?? ''}`)

    const selectedNow = await page.evaluate(() => JSON.parse(localStorage.getItem('departmentStore') || '{}').selectedDepartmentName)
    check(selectedNow === SELECTED, `the top bar has "${SELECTED}" selected (${selectedNow})`)
    check(!url.searchParams.has('department'), `the new-chat search no longer sends the selected department (${url.search || 'no params'})`)
    check(names.some((name) => name.includes(FIND)), `"${FIND}" is among the ${people.length} people the search returns`)

    // And she can be picked in the form itself.
    await dismissPopups()
    const picker = page.locator('#receivers')
    await picker.waitFor({ timeout: 30000 })
    await picker.click()
    await page.keyboard.type(FIND.split(' ')[0])
    const option = page.locator('.multiselect-option').filter({ hasText: FIND }).first()
    check(await option.waitFor({ timeout: 10000 }).then(() => true, () => false), `"${FIND}" can be picked as a recipient`)
    await page.screenshot({ path: path.join(SHOT, 'new-chat-search-all-departments.png') })
} catch (e) {
    check(false, 'ERROR ' + e.message.split('\n')[0])
    await page.screenshot({ path: path.join(SHOT, 'new-chat-search-all-departments-error.png') })
}

check(pageErrors.length === 0, `no page errors${pageErrors.length ? ': ' + pageErrors.join(' | ') : ''}`)

await browser.close()
console.log(results.every(Boolean) ? '\nAll checks passed' : '\nSome checks FAILED')
process.exit(results.every(Boolean) ? 0 : 1)
