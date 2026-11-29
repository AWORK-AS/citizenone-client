/**
 * The superadmin free trial adds copy in three places. All four languages must have it, with the
 * same placeholders, so no screen shows a raw key or a missing {days}.
 *
 *   node --test tests/unit/superadminTrialI18n.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../..')
const LANGS = ['dk', 'en', 'no', 'sv']
const load = (lang) => JSON.parse(fs.readFileSync(path.join(root, 'lang', `${lang}.json`), 'utf8'))
const locales = Object.fromEntries(LANGS.map((l) => [l, load(l)]))

const GRANT_KEYS = [
    'trialToggle', 'trialToggleHint', 'trialDays', 'trialDaysHint', 'trialDaysHintPerUser',
    'errorTrialDays', 'trialSubmit', 'trialSuccessTitle', 'trialSuccessBody',
]
const APPS_KEYS = [
    'badge', 'endsOn', 'ended', 'extend', 'restart', 'end', 'endConfirm', 'modalTitle',
    'daysFromToday', 'daysHint', 'updated', 'updatedBody', 'endedAlert',
]
const STORE_KEYS = ['noCardNote', 'endedTitle', 'endedBody']

const groups = [
    ['superadmin.grantLicense', (d) => d.superadmin.grantLicense, GRANT_KEYS],
    ['superadmin.companies.companyApps.trial', (d) => d.superadmin.companies.companyApps.trial, APPS_KEYS],
    ['appTrial', (d) => d.appTrial, STORE_KEYS],
]

const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

test('every trial key exists, as a non-empty string, in all four languages', () => {
    for (const [name, pick, keys] of groups) {
        for (const lang of LANGS) {
            const block = pick(locales[lang])
            for (const key of keys) {
                assert.equal(typeof block[key], 'string', `${lang}: ${name}.${key} missing`)
                assert.ok(block[key].trim().length > 0, `${lang}: ${name}.${key} empty`)
            }
        }
    }
})

test('placeholders match across languages', () => {
    for (const [name, pick, keys] of groups) {
        for (const key of keys) {
            const reference = placeholders(pick(locales.en)[key])
            for (const lang of LANGS) {
                assert.deepEqual(placeholders(pick(locales[lang])[key]), reference, `${lang}: ${name}.${key}`)
            }
        }
    }
})

test('the days-left badge has a singular and a plural form and shows the count', () => {
    for (const lang of LANGS) {
        const badge = locales[lang].superadmin.companies.companyApps.trial.badge
        const forms = badge.split('|')
        assert.equal(forms.length, 2, `${lang}: ${badge}`)
        for (const form of forms) assert.ok(form.includes('{count}'), `${lang}: ${form}`)
    }
})

test('the grant modal and the apps page use only keys that exist', () => {
    const files = [
        'components/modules/superadmin/company/modal-grant-application-license.vue',
        'pages/superadmin/companies/[company_uuid]/apps/index.vue',
        'pages/apps/[slug].vue',
    ]
    const wanted = /['"]((?:superadmin\.grantLicense\.trial\w*|superadmin\.companies\.companyApps\.trial\.\w+|appTrial\.(?:noCardNote|endedTitle|endedBody)))['"]/g
    const get = (obj, dotted) => dotted.split('.').reduce((o, k) => (o == null ? o : o[k]), obj)
    let seen = 0
    for (const file of files) {
        const src = fs.readFileSync(path.join(root, file), 'utf8')
        for (const m of src.matchAll(wanted)) {
            seen++
            for (const lang of LANGS) assert.equal(typeof get(locales[lang], m[1]), 'string', `${lang}: ${m[1]} used in ${file}`)
        }
    }
    assert.ok(seen >= 15, `expected the screens to use the trial keys, found ${seen}`)
})
