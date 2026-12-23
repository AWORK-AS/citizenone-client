/**
 * Unit tests for utils/calendarReminders.ts -- Roadmap #490: reminders in the
 * calendar: the query, by day, the overdue list, ticking on screen, the
 * preset time for a new one and the personal switch.
 *
 *   node --test tests/unit/calendarReminders.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'

const {
    reminderDayKey, reminderCalendarQuery, remindersOf, overdueBefore, remindersOn, remindersByDay, occurrenceKey,
    withToggled, toggleBody, presetReminderTime, showRemindersKey, readShowReminders, writeShowReminders,
} = await import('../../utils/calendarReminders.ts')

const item = (over = {}) => ({
    reminder_uuid: 'r1', title: 'Medicin', due_date_time: '2026-12-16 08:00:00', date: '2026-12-16', time: '08:00',
    is_hourly: false, times_that_day: 1, can_toggle: true, is_done: false, is_overdue: false, ...over,
})

describe('the query', () => {
    test('pads the dates and asks for the overdue ones only when today is in view', () => {
        assert.deepEqual(reminderCalendarQuery({ start_date: '2026-12-1', end_date: '2026-12-31' }, '2026-12-16'),
            { start_date: '2026-12-01', end_date: '2026-12-31', include_overdue: 1 })
        assert.equal(reminderCalendarQuery({ start_date: '2027-1-1', end_date: '2027-1-31' }, '2026-12-16').include_overdue, 0)
    })
    test('no period, or one that ends before it starts, asks for nothing', () => {
        assert.equal(reminderCalendarQuery({ start_date: '', end_date: '' }, '2026-12-16'), null)
        assert.equal(reminderCalendarQuery({ start_date: '2026-12-10', end_date: '2026-12-01' }, '2026-12-16'), null)
        assert.equal(reminderCalendarQuery(null, '2026-12-16'), null)
    })
    test('day keys', () => {
        assert.equal(reminderDayKey('2026-12-8'), '2026-12-08')
        assert.equal(reminderDayKey(new Date(2026, 11, 8, 15)), '2026-12-08')
        assert.equal(reminderDayKey('nope'), '')
    })
})

describe('by day', () => {
    const list = [item(), item({ reminder_uuid: 'r2', date: '2026-12-17', due_date_time: '2026-12-17 09:00:00' })]
    test('reads the list from the response', () => {
        assert.deepEqual(remindersOf({ reminders: list }), list)
        assert.deepEqual(remindersOf({}), [])
        assert.deepEqual(remindersOf(null), [])
    })
    test('on one day and grouped', () => {
        assert.deepEqual(remindersOn(list, '2026-12-17').map((r) => r.reminder_uuid), ['r2'])
        assert.deepEqual(remindersOn(list, ''), [])
        assert.deepEqual(Object.keys(remindersByDay(list)), ['2026-12-16', '2026-12-17'])
    })
})

describe('overdue', () => {
    test('only undone ones from before today', () => {
        const response = {
            overdue_reminders: [
                item({ date: '2026-12-14', due_date_time: '2026-12-14 08:00:00', is_overdue: true }),
                item({ date: '2026-12-16', is_overdue: true }),
                item({ date: '2026-12-15', due_date_time: '2026-12-15 08:00:00', is_overdue: true, is_done: true }),
            ],
        }
        assert.deepEqual(overdueBefore(response, '2026-12-16').map((r) => r.date), ['2026-12-14'])
        assert.deepEqual(overdueBefore({}, '2026-12-16'), [])
    })
})

describe('ticking', () => {
    test('flips the one occurrence in both lists, and overdue follows', () => {
        const past = item({ is_overdue: true })
        const other = item({ due_date_time: '2026-12-17 08:00:00', date: '2026-12-17' })
        const response = { data: [{ uuid: 'e1' }], reminders: [past, other], overdue_reminders: [past] }

        const done = withToggled(response, past, true, '2026-12-16 12:00:00')
        assert.equal(done.reminders[0].is_done, true)
        assert.equal(done.reminders[0].is_overdue, false)
        assert.equal(done.overdue_reminders[0].is_done, true)
        assert.equal(done.reminders[1], other, 'the other occurrence is untouched')
        assert.equal(done.data, response.data)
        assert.equal(response.reminders[0].is_done, false, 'the old response is not changed')

        const undone = withToggled(done, past, false, '2026-12-16 12:00:00')
        assert.equal(undone.reminders[0].is_overdue, true)
        const future = withToggled(done, other, false, '2026-12-16 12:00:00')
        assert.equal(future.reminders[1].is_overdue, false, 'not due yet')
    })
    test('the toggle body is silent', () => {
        assert.deepEqual(toggleBody(item()), { reminder_uuid: 'r1', due_date_time: '2026-12-16 08:00:00', silent: true })
        assert.equal(occurrenceKey(item()), 'r1@2026-12-16 08:00:00')
    })
})

describe('a new reminder from an empty day', () => {
    test('09:00 on another day, the next whole hour later today', () => {
        const now = new Date(2026, 11, 16, 13, 20)
        assert.equal(presetReminderTime('2026-12-20', now), '2026-12-20 09:00')
        assert.equal(presetReminderTime('2026-12-16', now), '2026-12-16 14:00')
        assert.equal(presetReminderTime('2026-12-16', new Date(2026, 11, 16, 7, 5)), '2026-12-16 09:00')
        assert.equal(presetReminderTime('2026-12-16', new Date(2026, 11, 16, 23, 30)), '2026-12-16 23:00')
        assert.equal(presetReminderTime('', now), '')
    })
})

describe('the switch', () => {
    test('on unless switched off on this device, per user', () => {
        const store = new Map()
        const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
        assert.equal(readShowReminders(storage, 'u1'), true)
        writeShowReminders(storage, 'u1', false)
        assert.equal(readShowReminders(storage, 'u1'), false)
        assert.equal(readShowReminders(storage, 'u2'), true)
        assert.equal(showRemindersKey(null), 'calendar_show_reminders_me')
        assert.equal(readShowReminders({ getItem: () => { throw new Error('private') } }, 'u1'), true)
    })
})
