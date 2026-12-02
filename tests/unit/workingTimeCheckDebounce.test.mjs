/**
 * Roadmap #553: the shift forms re-check the working-time rules once the planner
 * pauses, not on every change. One debounce shared by the duty-schedule shift form
 * and the citizen calendar form (composables/workingTimeCheckDebounce.ts).
 *
 *   node --test tests/unit/workingTimeCheckDebounce.test.mjs
 */
import { test, mock } from 'node:test'
import assert from 'node:assert/strict'
import { useLatestRequest, useWorkingTimeCheckDebounce, WORKING_TIME_CHECK_DEBOUNCE_MS } from '../../composables/workingTimeCheckDebounce.ts'

test('a burst of changes gives one check, with the last change\'s arguments, after the pause', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const check = mock.fn()
    const { schedule } = useWorkingTimeCheckDebounce(check)

    schedule(1)
    t.mock.timers.tick(WORKING_TIME_CHECK_DEBOUNCE_MS - 1)
    schedule(2)
    t.mock.timers.tick(WORKING_TIME_CHECK_DEBOUNCE_MS - 1)
    schedule(3)
    assert.equal(check.mock.callCount(), 0)

    t.mock.timers.tick(WORKING_TIME_CHECK_DEBOUNCE_MS)
    assert.equal(check.mock.callCount(), 1)
    assert.deepEqual(check.mock.calls[0].arguments, [3])
})

test('the pause is about 400 ms', () => {
    assert.equal(WORKING_TIME_CHECK_DEBOUNCE_MS, 400)
})

test('a cancelled check never runs', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] })
    const check = mock.fn()
    const { schedule, cancel } = useWorkingTimeCheckDebounce(check)

    schedule()
    cancel()
    t.mock.timers.tick(WORKING_TIME_CHECK_DEBOUNCE_MS * 2)
    assert.equal(check.mock.callCount(), 0)
})

test('both shift forms use it and keep no timer of their own', () => {
    // Read as text: the forms are SFCs, not importable here.
    const fs = process.getBuiltinModule('node:fs')
    const path = process.getBuiltinModule('node:path')
    const root = path.resolve(import.meta.dirname, '../..')
    for (const file of [
        'components/modules/user/duty-schedule/form-shift.vue',
        'components/modules/user/citizen/calendar/form.vue',
    ]) {
        const source = fs.readFileSync(path.join(root, file), 'utf8')
        assert.match(source, /useWorkingTimeCheckDebounce\(/, file)
        assert.doesNotMatch(source, /DEBOUNCE_MS = \d+/, file)
    }
})

// Roadmap #553, second review: the "keep only the latest answer" guard was pasted into the
// five duty-schedule views and the citizen form; it now lives here once.
test('only the latest request is current; an older one, or one after drop(), is not', () => {
    const latest = useLatestRequest()
    const first = latest.start()
    assert.equal(first(), true)

    const second = latest.start()
    assert.equal(first(), false)
    assert.equal(second(), true)

    latest.drop()
    assert.equal(second(), false)
})

test('two guards do not share a counter', () => {
    const a = useLatestRequest()
    const b = useLatestRequest()
    const isA = a.start()
    b.start()
    assert.equal(isA(), true)
})
