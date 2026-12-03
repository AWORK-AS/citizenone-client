/**
 * Unit tests for composables/medicineTimeSlots.ts (Roadmap #610): which slot
 * a dose time is in, which doses and medicines a time filter keeps, and how
 * it combines with the status filter.
 *
 *   node --test tests/unit/medicineTimeSlots.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'

const {
    TIME_SLOTS, slotOf, currentSlot, normalizeTime, doseMatches, filterDosesByTime,
    medicineMatches, distinctDoseTimes, isTimeFilterActive,
} = await import('../../composables/medicineTimeSlots.ts')

const slot = (key) => ({ slot: key, exact: null, showPn: false })
const exact = (time) => ({ slot: null, exact: time, showPn: false })
const ALL = { slot: null, exact: null, showPn: false }
const TODAY = '2026-12-03'
const med = (times, extra = {}) => ({
    uuid: Math.random().toString(36).slice(2),
    dosage_status_by_date: { [TODAY]: times.map((time) => ({ time, dosage: '1', status: null })) },
    ...extra,
})

describe('slotOf', () => {
    test('a morning, an evening and night times', () => {
        assert.equal(slotOf('07:30'), 'morning')
        assert.equal(slotOf('20:00'), 'evening')
        assert.equal(slotOf('22:30'), 'night')
        assert.equal(slotOf('03:00'), 'night')
    })

    test('each edge belongs to the slot it starts', () => {
        assert.equal(slotOf('06:00'), 'morning')
        assert.equal(slotOf('05:59'), 'night')
        assert.equal(slotOf('10:00'), 'noon')
        assert.equal(slotOf('13:00'), 'afternoon')
        assert.equal(slotOf('17:00'), 'evening')
        assert.equal(slotOf('22:00'), 'night')
        assert.equal(slotOf('00:00'), 'night')
    })

    test('the dose windows everyone picks from land in exactly their slot', () => {
        assert.equal(slotOf('06:00 - 10:00'), 'morning')
        assert.equal(slotOf('10:00 - 13:00'), 'noon')
        assert.equal(slotOf('13:00 - 17:00'), 'afternoon')
        assert.equal(slotOf('17:00 - 22:00'), 'evening')
        assert.equal(slotOf('22:00 - 06:00'), 'night')
    })

    test('seconds and single-digit hours are read; nonsense is no slot', () => {
        assert.equal(slotOf('8:00'), 'morning')
        assert.equal(slotOf('08:00:00'), 'morning')
        assert.equal(slotOf(null), null)
        assert.equal(slotOf('PN'), null)
        assert.equal(slotOf('25:00'), null)
    })

    test('five slots that cover the whole day, once', () => {
        assert.deepEqual(TIME_SLOTS.map((s) => s.key), ['morning', 'noon', 'afternoon', 'evening', 'night'])
        for (let m = 0; m < 24 * 60; m += 15) {
            const time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
            assert.ok(slotOf(time), time)
        }
    })

    test('the slot it is now', () => {
        assert.equal(currentSlot(new Date(2026, 11, 3, 19, 30)), 'evening')
        assert.equal(currentSlot(new Date(2026, 11, 3, 2, 0)), 'night')
    })
})

describe('the doses kept', () => {
    const doses = [{ time: '08:00' }, { time: '20:00' }]

    test('a medicine with 08:00 and 20:00 keeps only the matching dose', () => {
        assert.deepEqual(filterDosesByTime(doses, slot('morning')), [{ time: '08:00' }])
        assert.deepEqual(filterDosesByTime(doses, slot('evening')), [{ time: '20:00' }])
        assert.deepEqual(filterDosesByTime(doses, slot('noon')), [])
        assert.deepEqual(filterDosesByTime(doses, ALL), doses)
    })

    test('an exact time keeps that time only, however it is spelled', () => {
        assert.deepEqual(filterDosesByTime(doses, exact('08:00')), [{ time: '08:00' }])
        assert.ok(doseMatches({ time: '08:00:00' }, exact('08:00')))
        assert.ok(doseMatches({ time: '06:00-10:00' }, exact('06:00 - 10:00')))
        assert.ok(!doseMatches({ time: '08:30' }, exact('08:00')))
    })

    test('no doses, or no filter, is safe', () => {
        assert.deepEqual(filterDosesByTime(undefined, slot('morning')), [])
        assert.ok(!isTimeFilterActive(ALL))
        assert.ok(isTimeFilterActive(exact('08:00')))
    })
})

describe('the medicines shown', () => {
    test('morning and evening both show the 08:00 + 20:00 medicine', () => {
        const m = med(['08:00', '20:00'])
        assert.ok(medicineMatches(m, slot('morning'), [TODAY]))
        assert.ok(medicineMatches(m, slot('evening'), [TODAY]))
        assert.ok(!medicineMatches(m, slot('noon'), [TODAY]))
    })

    test('PN has no fixed time: hidden under a time filter unless "Vis PN"', () => {
        const pn = med([], { is_pn_medicine: true })
        assert.ok(medicineMatches(pn, ALL, [TODAY]))
        assert.ok(!medicineMatches(pn, slot('morning'), [TODAY]))
        assert.ok(medicineMatches(pn, { ...slot('morning'), showPn: true }, [TODAY]))
    })

    test('combined with the status filter "overdue": only overdue morning doses', () => {
        // As the page does: the time filter first, then the status on what is left.
        const isOverdue = (d) => d.status === null && d.time < '12:00'
        const morningOverdue = med(['08:00', '20:00'])
        const eveningOnly = med(['20:00'])
        const shown = [morningOverdue, eveningOnly].filter((m) =>
            medicineMatches(m, slot('morning'), [TODAY])
            && filterDosesByTime(m.dosage_status_by_date[TODAY], slot('morning')).some(isOverdue))
        assert.deepEqual(shown, [morningOverdue])
        // In the evening slot the 08:00 overdue dose is not shown, so the medicine is not "overdue" there.
        assert.ok(!filterDosesByTime(morningOverdue.dosage_status_by_date[TODAY], slot('evening')).some(isOverdue))
    })
})

describe('the exact-time list', () => {
    test("the citizen's own times, in time order, windows included, PN left out", () => {
        const list = distinctDoseTimes([
            med(['20:00', '08:00']),
            med(['8:00:00', '06:00 - 10:00', '12:00']),
            med(['03:00'], { is_pn_medicine: true }),
        ], [TODAY])
        assert.deepEqual(list, ['06:00 - 10:00', '08:00', '12:00', '20:00'])
    })

    test('one spelling per time', () => {
        assert.equal(normalizeTime('8:00'), '08:00')
        assert.equal(normalizeTime('22:00-06:00'), '22:00 - 06:00')
        assert.equal(normalizeTime('later'), null)
    })
})
