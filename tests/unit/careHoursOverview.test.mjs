import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { hoursShares } from '../../composables/careHoursOverview.ts'

const type = (name, hours, extra = {}) => ({ uuid: name, name, is_transportation: false, hours, ...extra })

test('most hours first, the bar against the largest, the percent of the whole', () => {
    const rows = hoursShares([type('Rådighed', 45), type('Diverse', 53), type('Sovende vagt', 40), type('Sammen med borger', 45)], 'x', 'y')

    assert.deepEqual(rows.map((row) => row.label), ['Diverse', 'Rådighed', 'Sammen med borger', 'Sovende vagt'])
    assert.equal(rows[0].width, 100)
    assert.equal(rows.reduce((sum, row) => sum + row.percent, 0), 100)
    assert.equal(rows[0].percent, 29)
})

test('three equal parts still add up to 100', () => {
    assert.deepEqual(hoursShares([type('a', 1), type('b', 1), type('c', 1)], 'x', 'y').map((row) => row.percent).sort(), [33, 33, 34])
})

test('rows without a type are named, and kept apart from transport', () => {
    const none = { uuid: null, name: null }
    const rows = hoursShares([type('', 2, none), type('', 1, { ...none, is_transportation: true })], 'Uden timetype', 'Transport')

    assert.deepEqual(rows.map((row) => [row.key, row.label]), [['none', 'Uden timetype'], ['transport', 'Transport']])
})

test('nothing registered is no bars', () => {
    assert.deepEqual(hoursShares([], 'x', 'y'), [])
    assert.deepEqual(hoursShares(undefined, 'x', 'y'), [])
    assert.deepEqual(hoursShares([type('a', 0)], 'x', 'y'), [])
})

test('every text exists in all four languages', () => {
    for (const lang of ['dk', 'en', 'no', 'sv']) {
        const { overview } = JSON.parse(readFileSync(new URL(`../../lang/${lang}.json`, import.meta.url))).citizens.interventionHours
        for (const key of ['title', 'byType', 'againstSchedule', 'planned', 'registered', 'difference', 'hint', 'withoutType']) {
            assert.ok(overview[key], `${lang} ${key}`)
        }
    }
})
