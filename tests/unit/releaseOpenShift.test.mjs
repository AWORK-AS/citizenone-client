/**
 * Unit tests for composables/releaseOpenShift.ts (Roadmap #271): when an edit
 * asks whether to post the shift as an open shift, and reading what the server
 * did with it.
 *
 *   node --test tests/unit/releaseOpenShift.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'

const { isTakingOff, releaseResultOf, TAKEN_OFF_TYPES } = await import('../../composables/releaseOpenShift.ts')

describe('isTakingOff', () => {
    test('a normal shift changed to sick or vacation takes the employee off it', () => {
        assert.equal(isTakingOff('regular-shift', 'sick-leave'), true)
        assert.equal(isTakingOff('regular-shift', 'vacation-leave'), true)
    })

    test('ticking "sovende sygdom" counts, once', () => {
        assert.equal(isTakingOff('regular-shift', 'regular-shift', false, true), true)
        assert.equal(isTakingOff('sick-leave', 'sick-leave', false, true), false, 'already sick: no second open shift')
    })

    test('sick to vacation, back to normal, or normal to normal asks nothing', () => {
        assert.equal(isTakingOff('sick-leave', 'vacation-leave'), false)
        assert.equal(isTakingOff('vacation-leave', 'regular-shift'), false)
        assert.equal(isTakingOff('regular-shift', 'night-shift'), false)
        assert.equal(isTakingOff(undefined, undefined), false)
    })

    test('the types are sick and vacation', () => {
        assert.deepEqual(TAKEN_OFF_TYPES, ['sick-leave', 'vacation-leave'])
    })
})

describe('releaseResultOf', () => {
    test('reads the result from a delete (top level) or a resource (beside data)', () => {
        assert.equal(releaseResultOf({ message: 'ok', release: { result: 'released', count: 3 } }), 'released')
        assert.equal(releaseResultOf({ data: { uuid: 'x' }, release: { result: 'taken' } }), 'taken')
        assert.equal(releaseResultOf({ data: { release: { result: 'withdrawn' } } }), 'withdrawn')
    })

    test('nothing posted, or an older server: null', () => {
        assert.equal(releaseResultOf({ release: { result: null } }), null)
        assert.equal(releaseResultOf({ message: 'ok' }), null)
        assert.equal(releaseResultOf(undefined), null)
    })
})
