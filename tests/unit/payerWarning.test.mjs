/**
 * Unit tests for utils/payerWarning.ts -- the "Check who pays" banner on a
 * dental patient (Roadmap #643).
 *
 *   node --test tests/unit/payerWarning.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { payerWarnings } = await import('../../utils/payerWarning.ts')

describe('payerWarnings', () => {
    test('no dental profile, no warning (every other industry)', () => {
        assert.deepEqual(payerWarnings(null), [])
        assert.deepEqual(payerWarnings(undefined), [])
    })

    test('group 1 and group 2 are billed the usual way', () => {
        assert.deepEqual(payerWarnings({ sygesikring_group: 'group_1', is_foreign_patient: false }), [])
        assert.deepEqual(payerWarnings({ sygesikring_group: 'group_2' }), [])
        assert.deepEqual(payerWarnings({ sygesikring_group: null }), [])
    })

    test('group 4 pays the full price', () => {
        assert.deepEqual(payerWarnings({ sygesikring_group: 'group_4' }), ['group4'])
    })

    test('BUT is not billed the usual way', () => {
        assert.deepEqual(payerWarnings({ sygesikring_group: 'but' }), ['but'])
    })

    test('a foreign patient is flagged, whatever form the flag comes in', () => {
        for (const flag of [true, 1, '1', 'true']) {
            assert.deepEqual(payerWarnings({ is_foreign_patient: flag }), ['foreign'])
        }
        for (const flag of [false, 0, '0', 'false', null]) {
            assert.deepEqual(payerWarnings({ is_foreign_patient: flag }), [])
        }
    })

    test('a foreign patient in group 4 gets both warnings', () => {
        assert.deepEqual(
            payerWarnings({ sygesikring_group: 'group_4', is_foreign_patient: true }),
            ['group4', 'foreign'],
        )
    })
})

describe('translations', () => {
    test('every warning has a text in every language', () => {
        for (const lang of ['en', 'dk', 'no', 'sv']) {
            const json = JSON.parse(readFileSync(new URL(`../../lang/${lang}.json`, import.meta.url), 'utf8'))
            const texts = json.citizens.form.dental.payerWarning
            for (const key of ['title', 'group4', 'but', 'foreign']) {
                assert.ok(texts?.[key], `${lang}: citizens.form.dental.payerWarning.${key} is missing`)
            }
        }
    })
})
