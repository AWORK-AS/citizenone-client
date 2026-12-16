/**
 * node --test tests/unit/mailMoveOutcome.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'

const { notMovedCount } = await import('../../utils/mailMoveOutcome.ts')

describe('notMovedCount', () => {
    test('every mail moved', () => {
        assert.equal(notMovedCount(['1', '2', '3'], [{ id: '1' }, { id: '2' }, { id: '3' }]), 0)
    })

    test('some mails missing from the answer did not move', () => {
        assert.equal(notMovedCount(['1', '2', '3'], [{ id: '2' }]), 2)
    })

    test('ids compare as strings', () => {
        assert.equal(notMovedCount(['7', '8'], [{ id: 7 }, { id: 8 }]), 0)
    })

    test('a repeated id counts once', () => {
        assert.equal(notMovedCount(['1', '1', '2'], [{ id: '1' }]), 1)
    })

    test('an answer without a moved list is read as all moved', () => {
        assert.equal(notMovedCount(['1', '2'], undefined), 0)
        assert.equal(notMovedCount(['1', '2'], []), 0)
    })
})
