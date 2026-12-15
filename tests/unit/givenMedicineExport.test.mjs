// Roadmap #507: the pure parts of the given-medicine export window.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { defaultPeriod, periodProblem, exportParams, MAX_DAYS } from '../../utils/givenMedicineExport.ts'

describe('defaultPeriod', () => {
    test('the last 30 days, today included', () => {
        assert.deepEqual(defaultPeriod('2026-03-15'), { from: '2026-02-14', to: '2026-03-15' })
    })

    test('an unreadable today gives an empty period', () => {
        assert.deepEqual(defaultPeriod('15-03-2026'), { from: '', to: '' })
    })
})

describe('periodProblem', () => {
    test('a normal period is fine', () => {
        assert.equal(periodProblem('2026-03-01', '2026-03-31'), '')
        assert.equal(periodProblem('2026-03-01', '2026-03-01'), '')
    })

    test('missing or invalid dates', () => {
        assert.equal(periodProblem('', '2026-03-31'), 'missing')
        assert.equal(periodProblem('2026-02-30', '2026-03-31'), 'missing')
    })

    test('the end before the start', () => {
        assert.equal(periodProblem('2026-03-31', '2026-03-01'), 'order')
    })

    test(`at most ${MAX_DAYS} days`, () => {
        assert.equal(periodProblem('2026-01-01', '2027-01-01'), '')
        assert.equal(periodProblem('2026-01-01', '2027-01-02'), 'tooLong')
    })
})

describe('exportParams', () => {
    const base = { format: 'xlsx', from: '2026-03-01', to: '2026-03-31', includeNotRegistered: true }

    test('citizens as a list, duplicates dropped', () => {
        assert.deepEqual(exportParams({ ...base, citizenUuids: ['a', 'a', ''] }), {
            format: 'xlsx', from: '2026-03-01', to: '2026-03-31', 'citizen_uuids[]': ['a'], include_not_registered: 1,
        })
    })

    test('medicines only with exactly one citizen', () => {
        assert.deepEqual(exportParams({ ...base, citizenUuids: ['a'], medicineUuids: ['m1', 'm2'] })['medicine_uuids[]'], ['m1', 'm2'])
        assert.equal(exportParams({ ...base, citizenUuids: ['a', 'b'], medicineUuids: ['m1'] })['medicine_uuids[]'], undefined)
        assert.equal(exportParams({ ...base, citizenUuids: ['a'], medicineUuids: [] })['medicine_uuids[]'], undefined)
    })

    test('not registered doses can be left out', () => {
        assert.equal(exportParams({ ...base, citizenUuids: ['a'], includeNotRegistered: false }).include_not_registered, 0)
    })
})
