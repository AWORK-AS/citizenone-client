/**
 * Reminders are reached from the bell, not the sidebar, and the questionnaire
 * inbox shows only where forms or surveys can come back.
 *
 *   node --test tests/unit/sidebarRemindersInbox.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')

test('the sidebar no longer carries Reminders', () => {
    assert.ok(!read('layouts/user.vue').includes("name: 'Reminders'"))
})

test('the bell links to all reminders and stays visible with the Reminders app', () => {
    const bell = read('components/modules/user/navbar/notification-bell.vue')
    assert.match(bell, /companyHasModule\(userStore\.getUser\?\.company\?\.module_pages, 'Reminders'\)/)
    assert.match(bell, /bellVisible = computed\(\(\) => [^\n]*\|\| hasReminders\.value\)/)
    assert.ok(bell.includes("navigateTo('/reminders')"))
    assert.ok(bell.includes("$t('bellNotification.allReminders')"))
    for (const lang of ['dk', 'en', 'sv', 'no']) {
        assert.ok(JSON.parse(read(`lang/${lang}.json`)).bellNotification.allReminders, lang)
    }
})

test('the questionnaire inbox sits under documentation', () => {
    const layout = read('layouts/user.vue')
    const item = layout.slice(layout.indexOf("name: 'Questionnaire inbox'"), layout.indexOf("name: 'Questionnaire inbox'") + 200)
    assert.match(item, /group: 'documentation'/)
})

test('the questionnaire inbox needs Forms, surveys or answers waiting', async () => {
    const source = read('composables/questionnaireInbox.ts')
    const body = source.slice(source.indexOf('export function canUseQuestionnaireInbox'), source.indexOf('/** How a review'))
    const companyHasModule = (pages, name) => !Array.isArray(pages) || pages.length === 0 || pages.includes(name)
    const js = body.replace(/: any|: \(role: string\) => boolean|: \(permission: string\) => boolean|\): boolean/g, (m) => m.startsWith(')') ? ')' : '')
    const fn = new Function('companyHasModule', `${js.replace('export ', '')}; return canUseQuestionnaireInbox`)(companyHasModule)
    const admin = () => true
    const no = () => false
    const company = (pages) => ({ module_pages: pages })
    assert.equal(fn({ company: company(['Calendar']) }, admin, no), false)
    assert.equal(fn({ company: company(['Calendar', 'Forms']) }, admin, no), true)
    assert.equal(fn({ company: company(['Calendar']), is_surveys_active: true }, admin, no), true)
    assert.equal(fn({ company: company(['Calendar']), questionnaire_inbox_to_review_count: 2 }, admin, no), true)
    assert.equal(fn({ company: company(['Forms']) }, no, no), false)
})
