/**
 * Unit tests for composables/medicinePnHistoryRules.ts -- which PN dose fields
 * the web history form requires on create and on edit, and how an edit sends
 * an empty evaluation time.
 *
 * The regression: editing an old PN entry without an evaluation time (about
 * half of them) was refused with "This field is required." because
 * components/modules/user/citizen/medicine/history/form.vue required the time
 * on every PN save.
 *
 * Run with:
 *
 *   node --test tests/unit/medicinePnHistoryRules.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { medicinePnHistoryRules } from '../../composables/medicinePnHistoryRules.ts'

const { hasValue, isPnFieldRequired, editEvaluationFrequencyPayload, editEvaluatorPayload } = medicinePnHistoryRules()

describe('create keeps today\'s rule', () => {
    test('evaluator and evaluation time are required on create', () => {
        assert.equal(isPnFieldRequired('evaluator', 'create', {}), true)
        assert.equal(isPnFieldRequired('evaluation_frequency', 'create', {}), true)
        assert.equal(isPnFieldRequired('evaluation_frequency', 'create', undefined), true)
    })
})

describe('edit', () => {
    test('an entry without an evaluation time can be saved without one', () => {
        assert.equal(isPnFieldRequired('evaluation_frequency', 'update', { evaluation_frequency: null }), false)
        assert.equal(isPnFieldRequired('evaluation_frequency', 'update', { evaluation_frequency: [] }), false)
        assert.equal(isPnFieldRequired('evaluation_frequency', 'update', {}), false)
        assert.equal(isPnFieldRequired('evaluation_frequency', 'update', undefined), false)
    })

    test('an entry with an evaluation time keeps it required, so it can\'t be emptied', () => {
        assert.equal(isPnFieldRequired('evaluation_frequency', 'update', { evaluation_frequency: ['10:00'] }), true)
    })

    test('an entry without an evaluator can be saved without one (backend keeps the stored evaluator)', () => {
        assert.equal(isPnFieldRequired('evaluator', 'update', { evaluator: null }), false)
        assert.equal(isPnFieldRequired('evaluator', 'update', {}), false)
        assert.equal(isPnFieldRequired('evaluator', 'update', undefined), false)
    })

    test('an entry with an evaluator keeps it required', () => {
        assert.equal(isPnFieldRequired('evaluator', 'update', { evaluator: { uuid: 'x' } }), true)
    })

    test('an empty evaluator goes out as null, never an empty string', () => {
        assert.equal(editEvaluatorPayload(''), null)
        assert.equal(editEvaluatorPayload(undefined), null)
        assert.equal(editEvaluatorPayload(null), null)
        assert.equal(editEvaluatorPayload('u-1'), 'u-1')
    })
})

describe('editEvaluationFrequencyPayload', () => {
    test('empty goes out as null so the backend keeps the stored value', () => {
        assert.equal(editEvaluationFrequencyPayload([]), null)
        assert.equal(editEvaluationFrequencyPayload(null), null)
        assert.equal(editEvaluationFrequencyPayload(undefined), null)
    })

    test('chosen times go out unchanged', () => {
        assert.deepEqual(editEvaluationFrequencyPayload(['08:00', '12:30']), ['08:00', '12:30'])
    })
})

describe('hasValue', () => {
    test('arrays, strings and nullish', () => {
        assert.equal(hasValue([]), false)
        assert.equal(hasValue(['a']), true)
        assert.equal(hasValue(''), false)
        assert.equal(hasValue('  '), false)
        assert.equal(hasValue('uuid'), true)
        assert.equal(hasValue(null), false)
        assert.equal(hasValue(undefined), false)
    })
})
