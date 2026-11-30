/**
 * Browser E2E for Roadmap #192: a questionnaire's results per question.
 *
 * What this proves:
 * 1. A questionnaire without points shows the tabs "Svar" and "Resultater pr.
 *    spørgsmål" (no score tab). The results tab shows 3 answers in the last
 *    12 months, a bar chart for the choice, multiple-choice and rating
 *    questions, the text answers listed, and no graph for the date question.
 *    An option renamed after it was answered keeps the old wording.
 * 2. "Sidste 3 måneder" leaves out the answer from 5 months ago.
 * 3. Picking a citizen shows that citizen's answers over time.
 * 4. A questionnaire with points still has "Score over tid".
 * 5. The citizen's questionnaire tab shows their results per question over time.
 *
 * Needs the isolated company of the Roadmap #192 fixture (survey192-fixture.php).
 *
 * Env: CO_TOKEN, CO_TRIVSEL_UUID, CO_SCORE_UUID, CO_KARL_UUID,
 *      CO_BASE_URL (default http://localhost:3000), CO_SHOT_DIR
 */
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'url'
import path from 'path'
import fs from 'fs'

const TOKEN = process.env.CO_TOKEN
const TRIVSEL = process.env.CO_TRIVSEL_UUID
const SCORE = process.env.CO_SCORE_UUID
const KARL = process.env.CO_KARL_UUID
const BASE = (process.env.CO_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SHOT = process.env.CO_SHOT_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'screenshots')
const TIMEOUT = 120000

for (const [name, value] of Object.entries({ CO_TOKEN: TOKEN, CO_TRIVSEL_UUID: TRIVSEL, CO_SCORE_UUID: SCORE, CO_KARL_UUID: KARL })) {
  if (!value) {
    console.error(`${name} is required.`)
    process.exit(1)
  }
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
  const context = await browser.newContext({ viewport: { width: 1400, height: 950 } })
  const page = await context.newPage()
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('console', (m) => { if (/surveys\.(perQuestion|resultsTabs)\./.test(m.text())) problems.push(`missing text: ${m.text().slice(0, 160)}`) })

  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.evaluate((t) => localStorage.setItem('_token', t), TOKEN)
  // As after a login: the user (and their pages) in the persisted user store.
  await Promise.all([
    page.waitForResponse((r) => /\/api\/user$/.test(r.url()) && r.request().method() === 'GET' && r.status() === 200, { timeout: TIMEOUT }),
    page.goto(`${BASE}/messages`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT }),
  ])
  await page.waitForFunction(() => /"pages":\[/.test(localStorage.getItem('userStore') || ''), null, { timeout: TIMEOUT })

  const isResults = (r) => /\/api\/user\/surveys\/[^/]+\/results/.test(r.url()) && r.request().method() === 'GET'
  const gotIt = async () => {
    const button = page.locator('#headlessui-portal-root').getByRole('button', { name: /^(got it|forstået|forstått|uppfattat|ok)$/i })
    if (await button.count()) {
      await button.first().click()
      await page.waitForTimeout(300)
    }
  }
  const tab = (name) => page.locator('[data-testid="survey-result-tabs"] nav button', { hasText: name })
  const chooseOption = async (testid, text) => {
    await page.locator(`[data-testid="${testid}"]`).click()
    await page.locator('.multiselect-option:visible', { hasText: text }).first().click()
  }

  // ---- 1. A questionnaire without points ------------------------------------------
  console.log('A questionnaire without points')
  await page.goto(`${BASE}/surveys/${TRIVSEL}/assignments`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.locator('[data-testid="survey-result-tabs"]').waitFor({ timeout: TIMEOUT })
  await gotIt()
  check('the tabs are "Svar" and "Resultater pr. spørgsmål"', (await tab('Svar').count()) === 1 && (await tab('Resultater pr. spørgsmål').count()) === 1)
  check('and no score tab without points', (await tab('Score over tid').count()) === 0)

  const [first] = await Promise.all([
    page.waitForResponse(isResults, { timeout: TIMEOUT }),
    tab('Resultater pr. spørgsmål').click(),
  ])
  const data = (await first.json())?.data ?? {}
  await page.locator('[data-testid="survey-results-respondents"]').waitFor({ timeout: TIMEOUT })
  check('3 finished answers in the last 12 months (the pending one left out)', data.respondents === 3 && /3 besvarelser/.test(await page.locator('[data-testid="survey-results-respondents"]').innerText()), String(data.respondents))

  const mood = (data.questions ?? []).find((q) => q.label === 'Hvordan har du det?')
  check('the renamed option keeps the old wording', JSON.stringify(mood?.options) === JSON.stringify([
    { label: 'Godt', count: 1 }, { label: 'Nogenlunde', count: 0 }, { label: 'Dårligt', count: 1 }, { label: 'Okay', count: 1 },
  ]), JSON.stringify(mood?.options))

  const cards = page.locator('[data-testid="survey-result-question"]')
  check('one card per question (5)', (await cards.count()) === 5, String(await cards.count()))
  for (const type of ['choice', 'checkbox', 'rating']) {
    const card = page.locator(`[data-testid="survey-result-question"][data-type="${type}"]`)
    check(`the ${type} question has a bar chart`, (await card.locator('[data-testid="survey-result-chart"] canvas').count()) >= 1)
  }
  check('the rating shows its average', /Gennemsnit:\s*3,67\s*\/\s*5/.test(await page.locator('[data-testid="survey-result-average"]').innerText()))
  const texts = await page.locator('[data-testid="survey-result-texts"]').innerText()
  check('text answers are listed, newest first, with the citizen', texts.indexOf('Gåturene hjælper') < texts.indexOf('Svært at falde i søvn') && /Karl Borger192/.test(texts))
  check('the date question has no graph', /Datoer vises ikke som graf/.test(await page.locator('[data-testid="survey-result-question"][data-type="datefield"]').innerText()))
  await page.screenshot({ path: path.join(SHOT, 'roadmap192-1-per-question.png'), fullPage: true })

  // ---- 2. The period ------------------------------------------------------------------
  console.log('The period')
  const [threeMonths] = await Promise.all([
    page.waitForResponse(isResults, { timeout: TIMEOUT }),
    chooseOption('survey-results-period', 'Sidste 3 måneder'),
  ])
  const threeData = (await threeMonths.json())?.data ?? {}
  check('"Sidste 3 måneder" leaves out the answer from 5 months ago', threeData.respondents === 2, String(threeData.respondents))
  await page.waitForFunction(() => /2 besvarelser/.test(document.querySelector('[data-testid="survey-results-respondents"]')?.textContent || ''), null, { timeout: 30000 }).catch(() => {})
  check('and the page says 2 answers', /2 besvarelser/.test(await page.locator('[data-testid="survey-results-respondents"]').innerText()))

  // ---- 3. One citizen -----------------------------------------------------------------
  console.log('One citizen over time')
  await Promise.all([
    page.waitForResponse(isResults, { timeout: TIMEOUT }),
    chooseOption('survey-results-period', 'Sidste 12 måneder'),
  ])
  const [karl] = await Promise.all([
    page.waitForResponse((r) => isResults(r) && r.url().includes(KARL), { timeout: TIMEOUT }),
    chooseOption('survey-results-citizen', 'Karl Borger192'),
  ])
  const karlData = (await karl.json())?.data ?? {}
  const sleep = (karlData.questions ?? []).find((q) => q.type === 'rating')
  check('Karl\'s two answers, his rating going from 2 to 4', karlData.respondents === 2 && JSON.stringify((sleep?.timeline ?? []).map((p) => p.value)) === '[2,4]', JSON.stringify(sleep?.timeline))
  await page.locator('[data-testid="survey-result-timeline"] canvas').first().waitFor({ timeout: 30000 }).catch(() => {})
  check('his rating and choice are drawn over time', (await page.locator('[data-testid="survey-result-timeline"] canvas').count()) >= 2)
  await page.screenshot({ path: path.join(SHOT, 'roadmap192-2-one-citizen.png'), fullPage: true })

  // ---- 4. A questionnaire with points ---------------------------------------------------
  console.log('A questionnaire with points')
  await page.goto(`${BASE}/surveys/${SCORE}/assignments`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.locator('[data-testid="survey-result-tabs"]').waitFor({ timeout: TIMEOUT })
  check('it has "Score over tid" too', (await tab('Score over tid').count()) === 1)
  await tab('Score over tid').click()
  await page.getByRole('heading', { name: 'Score over tid' }).waitFor({ timeout: 15000 }).catch(() => {})
  check('and the score graph is drawn', (await page.locator('canvas').count()) >= 1)

  // ---- 5. The citizen's tab -------------------------------------------------------------
  console.log('The citizen\'s questionnaire tab')
  await page.goto(`${BASE}/citizens/${KARL}/surveys`, { waitUntil: 'domcontentloaded', timeout: TIMEOUT })
  await page.locator('[data-testid="survey-result-tabs"]').waitFor({ timeout: TIMEOUT })
  await gotIt()
  const [citizenResults] = await Promise.all([
    page.waitForResponse((r) => isResults(r) && r.url().includes(KARL), { timeout: TIMEOUT }),
    tab('Resultater pr. spørgsmål').click(),
  ])
  const citizenData = (await citizenResults.json())?.data ?? {}
  check('it shows Karl\'s results for a questionnaire he answered', citizenData.respondents >= 1 && [TRIVSEL, SCORE].includes(citizenData.survey?.uuid), JSON.stringify(citizenData.survey))
  await page.locator('[data-testid="survey-result-timeline"] canvas').first().waitFor({ timeout: 30000 }).catch(() => {})
  check('drawn over time', (await page.locator('[data-testid="survey-result-timeline"] canvas').count()) >= 1)
  await page.screenshot({ path: path.join(SHOT, 'roadmap192-3-citizen-tab.png'), fullPage: true })
  await context.close()
} catch (error) {
  failures++
  console.error('  FAIL unexpected:', error.message)
} finally {
  await browser.close()
}

for (const problem of problems) {
  failures++
  console.error(`  FAIL ${problem}`)
}
console.log(failures ? `\n${failures} failure(s)` : '\nAll checks passed')
process.exit(failures ? 1 : 0)
