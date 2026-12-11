/**
 * Unit tests for utils/calendarBirthdays.ts -- Roadmap #307: birthdays in the
 * calendar, by day, with their link and the personal switch.
 *
 *   node --test tests/unit/calendarBirthdays.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const {
    dayKey, birthdaysOf, birthdaysOn, birthdaysByDay, birthdayLink, showBirthdaysKey, readShowBirthdays, writeShowBirthdays, withBirthdays,
} = await import('../../utils/calendarBirthdays.ts')

const anna = { type: 'staff', uuid: 'u1', name: 'Anna Jensen', date: '2026-12-10', age: 34 }
const bo = { type: 'citizen', uuid: 'c1', name: 'Bo Borger', date: '2026-12-10', age: 16 }
const nyt = { type: 'staff', uuid: 'u2', name: 'Nyt År', date: '2027-01-02', age: null }

describe('by day', () => {
    test('the month grid gets each day its birthdays, across New Year too', () => {
        assert.deepEqual(birthdaysByDay([anna, bo, nyt]), { '2026-12-10': [anna, bo], '2027-01-02': [nyt] })
        assert.deepEqual(birthdaysByDay(undefined), {})
    })

    test('one day, from the calendar\'s own day values', () => {
        assert.deepEqual(birthdaysOn([anna, bo, nyt], '2026-12-10'), [anna, bo])
        assert.deepEqual(birthdaysOn([anna, bo, nyt], '2027-1-2'), [nyt])
        assert.deepEqual(birthdaysOn([anna], new Date(2026, 11, 10)), [anna])
        assert.deepEqual(birthdaysOn([anna], { format: () => '2026-12-10' }), [anna])
        assert.deepEqual(birthdaysOn([anna], ''), [])
        assert.equal(dayKey('2026-12-10 08:00:00'), '2026-12-10')
    })

    test('a response without birthdays (an older backend) has none', () => {
        assert.deepEqual(birthdaysOf({ data: [] }), [])
        assert.deepEqual(birthdaysOf(null), [])
        assert.deepEqual(birthdaysOf({ birthdays: [anna] }), [anna])
    })
})

test('a click opens the citizen or the employee', () => {
    assert.equal(birthdayLink(bo), '/citizens/c1/view-edit')
    assert.equal(birthdayLink(anna), '/employees/u1/view-details')
})

describe('the personal switch', () => {
    const storage = () => {
        const values = new Map()
        return { getItem: (k) => (values.has(k) ? values.get(k) : null), setItem: (k, v) => values.set(k, v) }
    }

    test('on until the user switches it off, remembered per user', () => {
        const s = storage()
        assert.equal(readShowBirthdays(s, 'u1'), true)
        writeShowBirthdays(s, 'u1', false)
        assert.equal(readShowBirthdays(s, 'u1'), false)
        assert.equal(readShowBirthdays(s, 'u2'), true)
        assert.equal(showBirthdaysKey('u1'), 'calendar_show_birthdays_u1')
        // No storage (private mode, server side): on.
        assert.equal(readShowBirthdays(null, 'u1'), true)
        assert.equal(readShowBirthdays({ getItem: () => { throw new Error('denied') } }, 'u1'), true)
    })

    test('off takes the birthdays out and leaves the events', () => {
        const response = { data: [{ id: 1 }], holidays: [], birthdays: [anna] }
        assert.equal(withBirthdays(response, true), response)
        assert.deepEqual(withBirthdays(response, false), { data: [{ id: 1 }], holidays: [], birthdays: [] })
        assert.deepEqual(response.birthdays, [anna])
    })
})

test('every text is in all four languages', () => {
    for (const code of ['dk', 'en', 'no', 'sv']) {
        const lang = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, `../../lang/${code}.json`), 'utf8'))
        const form = lang.settings.company.form
        const missing = [
            ...['title', 'filter', 'withAge'].filter((key) => typeof lang.calendar.birthdays?.[key] !== 'string'),
            ...['calendarBirthdays', 'calendarBirthdaysHint', 'calendarBirthdaysShowAge'].filter((key) => typeof form[key] !== 'string'),
            ...['off', 'all', 'staff', 'citizens'].filter((key) => typeof form.calendarBirthdayOptions?.[key] !== 'string'),
        ]
        assert.deepEqual([code, missing], [code, []])
        assert.match(lang.calendar.birthdays.withAge, /\{name\}.*\{age\}/)
    }
})
