/**
 * Unit tests for utils/medicineGivenTime.ts (Roadmap #507): the time a dose
 * was registered, shown next to its planned time on the medicine page.
 *
 *   node --test tests/unit/medicineGivenTime.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { registeredDoseTime, registeredDoseLabelKey } from '../../utils/medicineGivenTime.ts'

describe('registeredDoseTime', () => {
    test('the time of a given, delivered or deviated dose', () => {
        assert.equal(registeredDoseTime({ status: 'given', logged_time: '08:14' }), '08:14')
        assert.equal(registeredDoseTime({ status: 'delivered', logged_time: '12:00' }), '12:00')
        assert.equal(registeredDoseTime({ status: 'deviated', logged_time: '21:30' }), '21:30')
    })

    test('seconds are dropped and a single-digit hour is padded', () => {
        assert.equal(registeredDoseTime({ status: 'given', logged_time: '08:14:59' }), '08:14')
        assert.equal(registeredDoseTime({ status: 'given', logged_time: '8:05' }), '08:05')
    })

    test('nothing for a dose that is not registered', () => {
        assert.equal(registeredDoseTime({ status: null, logged_time: '08:00' }), null)
        assert.equal(registeredDoseTime({ logged_time: '08:00' }), null)
        assert.equal(registeredDoseTime(null), null)
        assert.equal(registeredDoseTime(undefined), null)
    })

    test('nothing when the time is missing or not a time', () => {
        assert.equal(registeredDoseTime({ status: 'given' }), null)
        assert.equal(registeredDoseTime({ status: 'given', logged_time: null }), null)
        assert.equal(registeredDoseTime({ status: 'given', logged_time: '' }), null)
        assert.equal(registeredDoseTime({ status: 'given', logged_time: 'morning' }), null)
        assert.equal(registeredDoseTime({ status: 'given', logged_time: '25:00' }), null)
    })
})

describe('registeredDoseLabelKey', () => {
    test('one text per status', () => {
        assert.equal(registeredDoseLabelKey('given'), 'citizens.medicineJournals.page.slotGivenAt')
        assert.equal(registeredDoseLabelKey('delivered'), 'citizens.medicineJournals.page.slotDeliveredAt')
        assert.equal(registeredDoseLabelKey('deviated'), 'citizens.medicineJournals.page.slotDeviationAt')
        assert.equal(registeredDoseLabelKey(null), null)
        assert.equal(registeredDoseLabelKey('missed'), null)
    })
})
