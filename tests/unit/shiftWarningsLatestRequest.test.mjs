/**
 * Roadmap #553: each duty-schedule view that calls the working-time validation
 * endpoint keeps only the latest answer, so a slow response for times the planner
 * has since changed can't overwrite the triangle for the new times. The guard is
 * useLatestRequest() (composables/workingTimeCheckDebounce.ts), shared by the five
 * views and the citizen calendar form.
 *
 *   node --test tests/unit/shiftWarningsLatestRequest.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')
const views = ['week-view', 'month-view', 'half-year-view', 'year-view', 'draft/week-view']

for (const view of views) {
    test(`${view}: an older validation answer is dropped, through useLatestRequest()`, () => {
        const source = read(`components/modules/user/duty-schedule/${view}.vue`)
        assert.match(source, /const dateTimeChangeRequest = useLatestRequest\(\)/)
        const body = source.slice(source.indexOf('async function dateTimeChange('))
        const handler = body.slice(0, body.indexOf('\n}\n'))
        assert.match(handler, /const isLatest = dateTimeChangeRequest\.start\(\)/)
        assert.match(handler, /scheduleValidation\(params\)\n\s+if \(!isLatest\(\)\) return\n/)
        assert.doesNotMatch(source, /let dateTimeChangeRequest = 0/)
    })
}

test('citizen calendar form: the same guard, dropped when the shift part is switched off', () => {
    const source = read('components/modules/user/citizen/calendar/form.vue')
    assert.match(source, /const warningsRequest = useLatestRequest\(\)/)
    assert.doesNotMatch(source, /let warningsRequest = 0/)
    assert.match(source, /warningsRequest\.drop\(\)/)
})
