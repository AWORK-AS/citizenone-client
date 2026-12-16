/**
 * Browser E2E for AW-2026-12085: on the draft duty schedule "Slet alle kladder"
 * and "Spørg Milo" sat outside the window, and were only found by scrolling right.
 *
 * What this proves, at common window widths with the sidebar pinned open:
 * 1. Every toolbar button is inside the window.
 * 2. Nothing else on the page is wider than the window. Measured on <main>: the
 *    shared top bar has its own width problem and is not what this tests.
 * 3. "Delete all drafts" opens its confirmation (the script never confirms it).
 *
 * Env:  CO_TOKEN (an Admin with the duty schedule page), CO_BASE_URL (default
 *       http://localhost:3001), CO_SHOT_DIR
 * Run:  node tests/e2e/draft-schedule-toolbar-fits.mjs (see tests/e2e/README.md)
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const TOKEN = process.env.CO_TOKEN
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3001').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000
const WIDTHS = [1920, 1536, 1440, 1366, 1280, 1024, 768, 390]

if (!TOKEN) {
  console.error('CO_TOKEN is required.')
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

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const problems = []

try {
  const context = await browser.newContext({ viewport: { width: WIDTHS[0], height: 900 } })
  const page = await context.newPage()
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.evaluate((t) => {
    localStorage.setItem('_token', t)
    localStorage.setItem('sidebarPinned', 'true')
    localStorage.setItem('schedulesDraftContextHidden', 'true')
  }, TOKEN)
  await page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })
  await page.goto(`${BASE}/schedules/draft`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })

  const toolbar = page.getByTestId('draft-toolbar')
  await toolbar.waitFor({ timeout: TIMEOUT })
  await page.waitForTimeout(2500)

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 })
    await page.waitForTimeout(400)
    const { outside, count, sideways } = await page.evaluate(() => {
      const items = [...document.querySelectorAll('[data-testid="draft-toolbar"] button, [data-testid="draft-toolbar"] a, [data-testid="draft-date-row"] button')]
        .filter((el) => el.getBoundingClientRect().width > 0)
      const viewport = document.documentElement.clientWidth
      return {
        count: items.length,
        outside: items
          .map((el) => ({ text: el.textContent.trim(), box: el.getBoundingClientRect() }))
          .filter(({ box }) => box.right > viewport + 0.5 || box.left < -0.5)
          .map(({ text, box }) => `${text} (ends ${Math.round(box.right)} of ${viewport})`),
        sideways: document.querySelector('main').scrollWidth - document.querySelector('main').clientWidth,
      }
    })
    check(`${width}px: all ${count} buttons are inside the window`, count >= 6 && outside.length === 0, outside.join(', '))
    check(`${width}px: the page content is not wider than the window`, sideways <= 1, `${sideways}px too wide`)
    await page.screenshot({ path: path.join(SHOT, `draft-toolbar-${width}.png`) })
  }

  await page.setViewportSize({ width: 1366, height: 900 })
  await page.getByTestId('draft-delete-all').click()
  await page.waitForFunction(() => document.querySelector('#headlessui-portal-root')?.innerText.trim().length > 20, null, { timeout: 15000 })
  check('"Delete all drafts" opens its confirmation', true)

  check('no page errors', problems.length === 0, problems.slice(0, 3).join(' | '))
} catch (e) {
  failures++
  console.error(`  FAIL ${e.message}`)
} finally {
  await browser.close()
}

console.log(failures ? `\n${failures} failed` : '\nAll passed')
process.exit(failures ? 1 : 0)
