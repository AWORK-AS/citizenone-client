/**
 * Unit tests for composables/currency.ts - read in English, CitizenOne's kroner prices show the same euro figures as
 * the pricing page on citizenone.eu.
 *
 *   node --test tests/unit/currency.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { showsEuro, toDisplayCurrency, toEuro, toEuroPerYear } from '../../composables/currency.ts'

describe('display currency', () => {
    test('only English shows euro', () => {
        assert.equal(showsEuro('en'), true)
        for (const locale of ['dk', 'no', 'sv']) assert.equal(showsEuro(locale), false)
    })

    // citizenone.eu/pricing, December 2026, against the kroner prices (UpdateDealPricesNov2026Seeder).
    test('gives the website\'s plan prices', () => {
        assert.equal(toEuro(299), 40) // Basic per month
        assert.equal(toEuro(699), 94) // Pro per month
        assert.equal(toEuro(2988 / 12), 33) // Basic billed yearly, per month
        assert.equal(toEuro(6948 / 12), 77) // Pro billed yearly, per month (the website's own figure)
        assert.equal(toEuroPerYear(2988), 33 * 12)
        assert.equal(toEuroPerYear(6948), 77 * 12)
    })

    test('gives the website\'s extra user and department prices, times the quantity', () => {
        assert.equal(toEuro(39), 5)
        assert.equal(toEuro(49), 7) // from 1 January 2027
        assert.equal(toEuro(79), 11)
        assert.equal(toEuro(39) * 4, 20) // "4 extra users €20"
    })

    test('rounds any other price to whole euro', () => {
        assert.equal(toEuro(580), 78)
        assert.equal(toDisplayCurrency(6948, 'en', true), 924)
        assert.equal(toDisplayCurrency(299, 'en'), 40)
    })

    test('leaves kroner alone in the other languages', () => {
        assert.equal(toDisplayCurrency(299, 'dk'), 299)
        assert.equal(toDisplayCurrency(6948, 'sv', true), 6948)
    })
})
