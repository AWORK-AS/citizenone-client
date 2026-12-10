/**
 * Unit tests for utils/plannedDelivery.ts (Roadmap #624).
 *
 *   node --test tests/unit/plannedDelivery.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
    defaultWeekendPeriod,
    plannedDeliveryAdjustmentPayload,
    plannedDeliveryPhase,
    sortPlannedDeliveries,
} from '../../utils/plannedDelivery.ts'

describe('defaultWeekendPeriod', () => {
    test('on a weekday it is the coming Friday to Sunday', () => {
        // Thursday 10 Dec 2026
        assert.deepEqual(defaultWeekendPeriod(new Date(2026, 11, 10)), { start: '2026-12-11', end: '2026-12-13' })
        // Monday 7 Dec 2026
        assert.deepEqual(defaultWeekendPeriod(new Date(2026, 11, 7)), { start: '2026-12-11', end: '2026-12-13' })
    })

    test('on a Friday, Saturday or Sunday it starts today', () => {
        assert.deepEqual(defaultWeekendPeriod(new Date(2026, 11, 11)), { start: '2026-12-11', end: '2026-12-13' })
        assert.deepEqual(defaultWeekendPeriod(new Date(2026, 11, 12)), { start: '2026-12-12', end: '2026-12-13' })
        assert.deepEqual(defaultWeekendPeriod(new Date(2026, 11, 13)), { start: '2026-12-13', end: '2026-12-13' })
    })

    test('crosses a month boundary', () => {
        // Wednesday 30 Dec 2026 -> Fri 1 Jan to Sun 3 Jan 2027
        assert.deepEqual(defaultWeekendPeriod(new Date(2026, 11, 30)), { start: '2027-01-01', end: '2027-01-03' })
    })
})

describe('plannedDeliveryPhase / sort', () => {
    const today = '2026-12-10'
    const ended = { id: 'ended', period_start: '2026-12-01', period_end: '2026-12-03' }
    const active = { id: 'active', period_start: '2026-12-09', period_end: '2026-12-12' }
    const soon = { id: 'soon', period_start: '2026-12-18', period_end: '2026-12-20' }
    const later = { id: 'later', period_start: '2026-12-24', period_end: '2026-12-27' }

    test('phase', () => {
        assert.equal(plannedDeliveryPhase(ended, today), 'ended')
        assert.equal(plannedDeliveryPhase(active, today), 'active')
        assert.equal(plannedDeliveryPhase(soon, today), 'upcoming')
        assert.equal(plannedDeliveryPhase({ period_start: today, period_end: today }, today), 'active')
    })

    test('active, then upcoming soonest first, then ended', () => {
        assert.deepEqual(sortPlannedDeliveries([ended, later, active, soon], today).map((d) => d.id), ['active', 'soon', 'later', 'ended'])
    })
})

describe('plannedDeliveryAdjustmentPayload', () => {
    const original = { recipient: 'Mother', purpose: 'weekend_leave', period_end: '2026-12-13', returned_amount: 0 }
    const unchanged = { recipient: 'Mother', purpose: 'weekend_leave', periodEnd: '2026-12-13', returnedAmount: '0', comment: '' }

    test('nothing changed sends nothing, not even the comment', () => {
        assert.deepEqual(plannedDeliveryAdjustmentPayload(original, { ...unchanged, comment: 'x' }), {})
    })

    test('only changed fields are sent, with the comment', () => {
        assert.deepEqual(
            plannedDeliveryAdjustmentPayload(original, { ...unchanged, periodEnd: '2026-12-12', returnedAmount: '2', comment: ' came home early ' }),
            { period_end: '2026-12-12', returned_amount: 2, comment: 'came home early' },
        )
    })

    test('clearing recipient and purpose sends null', () => {
        assert.deepEqual(
            plannedDeliveryAdjustmentPayload(original, { ...unchanged, recipient: '  ', purpose: null }),
            { recipient: null, purpose: null },
        )
    })
})
