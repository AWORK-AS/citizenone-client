import { test } from 'node:test'
import assert from 'node:assert/strict'
import { barHeights, changeLabel, changeTone, healthVariant } from '../../composables/customerHealth.ts'

test('health colours map to the pill variants', () => {
    assert.equal(healthVariant('green'), 'success')
    assert.equal(healthVariant('yellow'), 'warning')
    assert.equal(healthVariant('red'), 'danger')
    assert.equal(healthVariant(null), 'neutral')
})

test('change: signed, and empty when there was nothing before', () => {
    assert.equal(changeLabel(12), '+12 %')
    assert.equal(changeLabel(-40), '-40 %')
    assert.equal(changeLabel(null), '')
    assert.equal(changeTone(-1), 'text-danger-ink')
    assert.equal(changeTone(5), 'text-success-ink')
})

test('bars: relative to the busiest day, all flat when nothing happened', () => {
    assert.deepEqual(barHeights([{ count: 0 }, { count: 5 }, { count: 10 }]), [0, 50, 100])
    assert.deepEqual(barHeights([{ count: 0 }, { count: 0 }]), [0, 0])
})
