/**
 * Unit tests for composables/dentalLineRates.ts - how price, subsidy and
 * quantity follow each other on a dental line.
 *
 *   node --test tests/unit/dentalLineRates.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { fillDentalLine, lineSubsidy, refreshSubsidy, subsidyEachOf } from '../../composables/dentalLineRates.ts'

const line = (values = {}) => ({ service_uuid: 's', quantity: '1', unit_price: '', subsidy_amount: '', subsidy_each: null, ...values })
const service = { unit_price: 188.88, default_subsidy: 62.06 }
const young = { code: '1113', unit_price: 284.13, subsidy: 169.9, is_fixed: true }

describe('filling a line', () => {
    test('from the price list, times the quantity', () => {
        const row = line({ quantity: '6' })
        fillDentalLine(row, service)
        assert.deepEqual([row.unit_price, row.subsidy_amount], ['188.88', '372.36'])
    })
    test('the patient\'s own rate wins', () => {
        const row = line()
        fillDentalLine(row, service, young)
        assert.deepEqual([row.unit_price, row.subsidy_amount], ['284.13', '169.9'])
    })
    test('a patient without subsidy gets none, whatever the price list says', () => {
        const row = line()
        fillDentalLine(row, service, { ...young, subsidy: 0, is_fixed: false })
        assert.equal(row.subsidy_amount, '')
    })
    test('a free price nobody has set is empty, not zero', () => {
        const row = line()
        fillDentalLine(row, { unit_price: 0, default_subsidy: 126.69 })
        assert.deepEqual([row.unit_price, row.subsidy_amount], ['', ''])
        row.unit_price = '1250'
        refreshSubsidy(row)
        assert.equal(row.subsidy_amount, '126.69')
    })
})

describe('the subsidy', () => {
    test('is never more than the line costs', () => assert.equal(lineSubsidy(246.8, 2, 100), 200))
    test('is left alone when somebody typed it', () => {
        const row = line({ quantity: '3', unit_price: '188.88', subsidy_amount: '10' })
        refreshSubsidy(row)
        assert.equal(row.subsidy_amount, '10')
    })
    test('a saved line follows the quantity only when it holds the rate', () => {
        const saved = line({ quantity: '2', unit_price: '188.88', subsidy_amount: '124.12' })
        assert.equal(subsidyEachOf(saved, service), 62.06)
        assert.equal(subsidyEachOf({ ...saved, subsidy_amount: '62.06' }, service), null)
        assert.equal(subsidyEachOf(saved, undefined), null)
    })
})
