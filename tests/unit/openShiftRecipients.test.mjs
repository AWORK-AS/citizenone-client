/**
 * Unit tests for utils/openShiftRecipients.ts (Roadmap #251): the query for
 * "Notification will be sent to X employees" in the open-shift form, and which
 * sentence is shown.
 *
 *   node --test tests/unit/openShiftRecipients.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { recipientCountQuery, recipientCountKey } from '../../utils/openShiftRecipients.ts'

describe('recipientCountQuery', () => {
    test('sends lists with [] keys so Laravel reads every value', () => {
        assert.deepEqual(recipientCountQuery({
            department_uuid: ['d1', 'd2'],
            is_free_for_all: false,
            job_title_uuid: ['nurse'],
            job_specialty_uuid: ['diabetes'],
        }), {
            is_free_for_all: 'false',
            'department_uuid[]': ['d1', 'd2'],
            'job_title_uuid[]': ['nurse'],
            'job_specialty_uuid[]': ['diabetes'],
        })
    })

    test('leaves out empty lists', () => {
        assert.deepEqual(recipientCountQuery({
            department_uuid: [],
            is_free_for_all: true,
            job_title_uuid: [],
            job_specialty_uuid: [],
        }), { is_free_for_all: 'true' })
    })

    test('"For all employees" not set yet counts as on, as when the shift is saved', () => {
        assert.equal(recipientCountQuery({}).is_free_for_all, 'true')
        assert.equal(recipientCountQuery({ is_free_for_all: null }).is_free_for_all, 'true')
        assert.equal(recipientCountQuery({ is_free_for_all: false }).is_free_for_all, 'false')
    })

    test('takes one department given as a plain string (the new-shift modal starts with "")', () => {
        assert.deepEqual(recipientCountQuery({ department_uuid: '' }), { is_free_for_all: 'true' })
        assert.deepEqual(recipientCountQuery({ department_uuid: 'd1' })['department_uuid[]'], ['d1'])
    })

    test('drops empty and non-string values', () => {
        assert.deepEqual(
            recipientCountQuery({ job_title_uuid: ['nurse', '', null, undefined, 3] })['job_title_uuid[]'],
            ['nurse'],
        )
    })
})

describe('recipientCountKey', () => {
    test('nobody, one, or many employees', () => {
        assert.equal(recipientCountKey(0), 'notifyNobody')
        assert.equal(recipientCountKey(1), 'notifyOneEmployee')
        assert.equal(recipientCountKey(2), 'notifyEmployees')
        assert.equal(recipientCountKey(250), 'notifyEmployees')
    })

    test('no line while the count is unknown', () => {
        assert.equal(recipientCountKey(null), null)
        assert.equal(recipientCountKey(undefined), null)
        assert.equal(recipientCountKey(-1), null)
        assert.equal(recipientCountKey(Number.NaN), null)
    })
})

describe('texts', () => {
    test('every language has the four sentences, with {count} where it is used', async () => {
        const { readFile } = await import('node:fs/promises')
        for (const lang of ['dk', 'en', 'no', 'sv']) {
            const form = JSON.parse(await readFile(new URL(`../../lang/${lang}.json`, import.meta.url), 'utf8'))
                .dutySchedules.scheduleSlots.form
            for (const key of ['notifyEmployees', 'notifyOneEmployee', 'notifyNobody', 'notifyWhenPublished']) {
                assert.equal(typeof form[key], 'string', `${lang}.${key}`)
            }
            assert.match(form.notifyEmployees, /\{count\}/, `${lang}.notifyEmployees`)
        }
    })
})
