/**
 * Unit tests for composables/medicineStatusTypes.ts (Roadmap #317): every web
 * dose dialog offers only the status types the company has switched on, and an
 * existing entry keeps its own type.
 *
 *   node --test tests/unit/medicineStatusTypes.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
    effectiveStatusTypeFields,
    isStatusTypeEnabled,
    offeredStatusTypes,
    PENDING_STATUS_TYPE_FIELDS,
    statusTypeOptions,
} from '../../composables/medicineStatusTypes.ts'
import { medicineSelfAdministration } from '../../composables/medicineSelfAdministration.ts'

describe('offeredStatusTypes', () => {
    test('everything is offered while the settings are unknown', () => {
        assert.deepEqual(offeredStatusTypes(null), ['given', 'delivered', 'deviated'])
        assert.deepEqual(offeredStatusTypes(undefined), ['given', 'delivered', 'deviated'])
        assert.deepEqual(offeredStatusTypes({}), ['given', 'delivered', 'deviated'])
    })

    test('a switched-off type is not offered for a new dose', () => {
        assert.deepEqual(offeredStatusTypes({ given: true, delivered: true, deviated: false }), ['given', 'delivered'])
        assert.deepEqual(offeredStatusTypes({ given: true, delivered: false, deviated: false }), ['given'])
    })

    test('given is always offered', () => {
        assert.deepEqual(offeredStatusTypes({ given: false, delivered: false, deviated: false }), ['given'])
    })

    test("an existing entry keeps its own switched-off type", () => {
        assert.deepEqual(offeredStatusTypes({ deviated: false }, 'deviated'), ['given', 'delivered', 'deviated'])
        assert.deepEqual(offeredStatusTypes({ delivered: false, deviated: false }, 'deviated'), ['given', 'deviated'])
    })

    test('several own types (a day of slots) and blanks', () => {
        assert.deepEqual(offeredStatusTypes({ delivered: false, deviated: false }, ['deviated', null, '']), ['given', 'deviated'])
        assert.deepEqual(offeredStatusTypes({ deviated: false }, ''), ['given', 'delivered'])
    })

    test('an unknown own type adds nothing', () => {
        assert.deepEqual(offeredStatusTypes({ deviated: false }, 'planned_delivery'), ['given', 'delivered'])
    })
})

describe('isStatusTypeEnabled', () => {
    test('on unless switched off; given always on', () => {
        assert.equal(isStatusTypeEnabled(null, 'deviated'), true)
        assert.equal(isStatusTypeEnabled({ deviated: false }, 'deviated'), false)
        assert.equal(isStatusTypeEnabled({ given: false }, 'given'), true)
    })
})

describe('statusTypeOptions', () => {
    const options = [
        { value: 'deviated', label: 'D' },
        { value: 'given', label: 'G' },
        { value: 'delivered', label: 'L' },
    ]

    test("keeps the dialog's own options and order, narrowed to the offered types", () => {
        assert.deepEqual(statusTypeOptions(null, options), options)
        assert.deepEqual(statusTypeOptions({ deviated: false }, options).map((o) => o.value), ['given', 'delivered'])
        assert.deepEqual(statusTypeOptions({ deviated: false }, options, 'deviated').map((o) => o.value), ['deviated', 'given', 'delivered'])
    })
})

// Ticket 12: the dialogs read the settings through effectiveStatusTypeFields
// (useMedicineStatusTypes passes its statusTypesLoaded flag), so a switched-off
// type never shows while the request is still running.
describe('effectiveStatusTypeFields (loaded / not loaded)', () => {
    const off = { given: true, delivered: true, deviated: false }

    test('not loaded yet: only Given is offered, whatever the company has', () => {
        for (const fields of [null, undefined, {}, off, { delivered: false, deviated: false }]) {
            assert.deepEqual(offeredStatusTypes(effectiveStatusTypeFields(false, fields)), ['given'])
        }
        assert.equal(isStatusTypeEnabled(effectiveStatusTypeFields(false, null), 'given'), true)
        assert.equal(isStatusTypeEnabled(effectiveStatusTypeFields(false, null), 'delivered'), false)
        assert.equal(isStatusTypeEnabled(effectiveStatusTypeFields(false, null), 'deviated'), false)
    })

    test("not loaded yet: an entry's own type is still offered", () => {
        assert.deepEqual(offeredStatusTypes(effectiveStatusTypeFields(false, null), 'deviated'), ['given', 'deviated'])
        assert.deepEqual(offeredStatusTypes(effectiveStatusTypeFields(false, null), ['delivered', null]), ['given', 'delivered'])
    })

    test('loaded: the company settings apply', () => {
        assert.deepEqual(offeredStatusTypes(effectiveStatusTypeFields(true, off)), ['given', 'delivered'])
        assert.deepEqual(offeredStatusTypes(effectiveStatusTypeFields(true, {})), ['given', 'delivered', 'deviated'])
    })

    test('request failed (loaded, settings null): every type is offered', () => {
        assert.deepEqual(offeredStatusTypes(effectiveStatusTypeFields(true, null)), ['given', 'delivered', 'deviated'])
    })

    test('not loaded yet: a self-administered medicine defaults to Given, never a type that may be off', () => {
        const { defaultDoseType } = medicineSelfAdministration()
        assert.equal(defaultDoseType({ is_self_administered: true }, effectiveStatusTypeFields(false, null)), 'given')
        assert.equal(defaultDoseType({ is_self_administered: true }, effectiveStatusTypeFields(true, null)), 'delivered')
    })

    test('the pending settings cannot be changed by a caller', () => {
        assert.ok(Object.isFrozen(PENDING_STATUS_TYPE_FIELDS))
    })
})
