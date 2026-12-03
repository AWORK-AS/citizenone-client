/**
 * Roadmap #553: the edit-shift form tells the validation endpoint which shift is being
 * edited (schedule_uuid), so the server leaves its saved row out of the 11-hour, overlap
 * and 48-hour checks. The new-shift form and the citizen calendar have no saved shift and
 * never send it; a missing field keeps the server's old behaviour.
 *
 * Path: modal-edit-shift.vue dateTimeChange() → the view's dateTimeChange() (week, month,
 * half-year, year, draft week) → scheduleValidation(params).
 *
 *   node --test tests/unit/shiftValidationEditedShift.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')

function functionBody(source, signature) {
    const body = source.slice(source.indexOf(signature))
    return body.slice(0, body.indexOf('\n}\n'))
}

const views = ['week-view', 'month-view', 'half-year-view', 'year-view', 'draft/week-view']

for (const view of views) {
    test(`${view}: dateTimeChange sends schedule_uuid only when given one`, () => {
        const handler = functionBody(read(`components/modules/user/duty-schedule/${view}.vue`), 'async function dateTimeChange(')
        assert.match(handler, /^async function dateTimeChange\([^)]*, scheduleUuid\?: string\)/)
        assert.match(handler, /\.\.\.\(scheduleUuid && \{ schedule_uuid: scheduleUuid \}\),/)
    })
}

test('modal-edit-shift passes the edited shift\'s uuid on', () => {
    const handler = functionBody(read('components/modules/user/duty-schedule/modal-edit-shift.vue'), 'function dateTimeChange(')
    assert.match(handler, /emit\('dateTimeChange', employeeUuid, newDateTimeStart, newDateTimeEnd, spanPosition, shiftTypeUuid, props\.selectedEmployeeSchedule\?\.scheduleUuid\)/)
})

test('modal-new-shift and the citizen calendar never send it', () => {
    const newShift = functionBody(read('components/modules/user/duty-schedule/modal-new-shift.vue'), 'function dateTimeChange(')
    assert.match(newShift, /emit\('dateTimeChange', employeeUuid, newDateTimeStart, newDateTimeEnd, undefined, shiftTypeUuid\)$/m)
    assert.doesNotMatch(read('components/modules/user/citizen/calendar/form.vue'), /schedule_uuid/)
})

test('both warning lists word each warning with shiftWarningText()', () => {
    for (const file of ['shift-warning-label.vue', 'modal-shift-warning.vue']) {
        const source = read(`components/modules/user/duty-schedule/${file}`)
        assert.match(source, /shiftWarningText\(item, t, locale\)/, file)
        assert.doesNotMatch(source, /item\?\.message_dk/, file)
    }
})
