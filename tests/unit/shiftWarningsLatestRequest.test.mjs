/**
 * Roadmap #553: each duty-schedule view that calls the working-time validation
 * endpoint keeps only the latest answer, so a slow response for times the planner
 * has since changed can't overwrite the triangle for the new times.
 *
 *   node --test tests/unit/shiftWarningsLatestRequest.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../..')
const views = ['week-view', 'month-view', 'half-year-view', 'year-view', 'draft/week-view']

for (const view of views) {
    test(`${view}: an older validation answer is dropped`, () => {
        const source = fs.readFileSync(path.join(root, `components/modules/user/duty-schedule/${view}.vue`), 'utf8')
        const body = source.slice(source.indexOf('async function dateTimeChange('))
        const handler = body.slice(0, body.indexOf('\n}\n'))
        assert.match(handler, /const request = \+\+dateTimeChangeRequest/)
        assert.match(handler, /scheduleValidation\(params\)\n\s+if \(request !== dateTimeChangeRequest\) return\n/)
    })
}
