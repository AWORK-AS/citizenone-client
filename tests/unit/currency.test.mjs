/**
 * Unit tests for composables/currency.ts - CitizenOne's kroner prices are shown in euro in English, converted.
 *
 *   node --test tests/unit/currency.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { DKK_PER_EUR, showsEuro, toDisplayCurrency } from '../../composables/currency.ts'

describe('display currency', () => {
    test('only English shows euro', () => {
        assert.equal(showsEuro('en'), true)
        for (const locale of ['dk', 'no', 'sv']) assert.equal(showsEuro(locale), false)
    })

    test('converts kroner to euro at the central rate in English', () => {
        assert.equal(DKK_PER_EUR, 7.46038)
        assert.equal(Math.round(toDisplayCurrency(299, 'en')), 40)
        assert.equal(Math.round(toDisplayCurrency(2988, 'en')), 401)
    })

    test('leaves kroner alone in the other languages', () => {
        assert.equal(toDisplayCurrency(299, 'dk'), 299)
        assert.equal(toDisplayCurrency(299, 'sv'), 299)
    })
})
