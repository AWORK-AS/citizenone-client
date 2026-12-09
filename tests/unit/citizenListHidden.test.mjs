/**
 * Unit tests for utils/citizenListHidden.ts - what the citizen list says it
 * hides (TKT-000254).
 *
 *   node --test tests/unit/citizenListHidden.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
const { hiddenByFilters, archivedMatches, archivedMoreCount } = await import('../../utils/citizenListHidden.ts')

describe('hiddenByFilters', () => {
    test('nothing hidden without an unfiltered total', () => {
        assert.equal(hiddenByFilters({}, 3), 0)
        assert.equal(hiddenByFilters({ unfiltered_total: null }, 3), 0)
        assert.equal(hiddenByFilters(undefined, 3), 0)
    })

    test('the difference between the total and what is shown', () => {
        assert.equal(hiddenByFilters({ unfiltered_total: 48 }, 3), 45)
    })

    test('never below zero', () => {
        assert.equal(hiddenByFilters({ unfiltered_total: 2 }, 3), 0)
    })

    test('a filter that hides nothing hides nothing', () => {
        assert.equal(hiddenByFilters({ unfiltered_total: 3 }, 3), 0)
    })
})

describe('archived matches', () => {
    const match = { uuid: 'u1', name: 'Olivia Hansen', date_archived: '2026-12-08', archived_by: 'Mette' }

    test('none when the backend sends none', () => {
        assert.deepEqual(archivedMatches({}), [])
        assert.deepEqual(archivedMatches({ archived_matches: null }), [])
        assert.equal(archivedMoreCount({}), 0)
    })

    test('the named matches and how many more there are', () => {
        const context = { archived_matches: { count: 7, citizens: [match] } }
        assert.deepEqual(archivedMatches(context), [match])
        assert.equal(archivedMoreCount(context), 6)
    })

    test('no more when all are named', () => {
        assert.equal(archivedMoreCount({ archived_matches: { count: 1, citizens: [match] } }), 0)
    })
})
