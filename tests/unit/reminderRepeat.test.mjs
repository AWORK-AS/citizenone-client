/**
 * Unit tests for utils/reminderRepeat.ts -- Roadmap #443: a reminder's repeat in
 * words, the custom-repeat form rules, and which occurrence is "the current one".
 *
 *   node --test tests/unit/reminderRepeat.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const { repeatLabel, repeatSummary, repeatErrors, repeatPayload, currentOccurrence, formatDay, formatLongDay, formatClock } =
    await import('../../utils/reminderRepeat.ts')

// The Danish texts, with vue-i18n's "singular | plural" choice.
const dk = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../../lang/dk.json'), 'utf8'))
function t(key, named = {}, plural) {
    let value = key.split('.').reduce((o, k) => o?.[k], dk)
    if (typeof value !== 'string') return key
    if (plural !== undefined && value.includes('|')) {
        const forms = value.split('|').map((s) => s.trim())
        value = plural === 1 ? forms[0] : forms[forms.length - 1]
    }
    return value.replace(/\{(\w+)\}/g, (_, name) => String(named[name] ?? `{${name}}`))
}

describe('repeatLabel', () => {
    test('existing repeats read as before', () => {
        assert.equal(repeatLabel({ repeat: 'daily' }, t), 'Dagligt')
        assert.equal(repeatLabel({ repeat: 'biweekly' }, t), 'Hver anden uge')
        assert.equal(repeatLabel({ repeat: 'never' }, t), 'Aldrig')
    })

    test('a custom repeat in words', () => {
        assert.equal(repeatLabel({ repeat: 'custom', repeat_frequency: 'daily', repeat_interval: 3 }, t), 'Hver 3. dag')
        assert.equal(repeatLabel({ repeat: 'custom', repeat_frequency: 'hourly', repeat_interval: 2 }, t), 'Hver 2. time')
        assert.equal(repeatLabel({ repeat: 'custom', repeat_frequency: 'weekly', repeat_interval: 1 }, t), 'Hver uge')
        assert.equal(repeatLabel({ repeat: 'custom', repeat_frequency: 'yearly', repeat_interval: 2 }, t), 'Hvert 2. år')
    })

    test('with the end date', () => {
        assert.equal(
            repeatLabel({ repeat: 'custom', repeat_frequency: 'weekly', repeat_interval: 2, repeat_until: '2027-03-31' }, t),
            'Hver 2. uge · til 31.03.2027',
        )
        assert.equal(repeatLabel({ repeat: 'monthly', repeat_until: '2027-03-31T00:00:00.000000Z' }, t), 'Månedligt · til 31.03.2027')
    })

    test('a one-off reminder never shows an end date; an incomplete custom rule says "Brugerdefineret"', () => {
        assert.equal(repeatLabel({ repeat: 'never', repeat_until: '2027-03-31' }, t), 'Aldrig')
        assert.equal(repeatLabel({ repeat: 'custom' }, t), 'Brugerdefineret')
    })
})

describe('repeatSummary', () => {
    test('says what the custom rule means, with the time', () => {
        assert.equal(repeatSummary({ repeat: 'custom', repeat_frequency: 'daily', repeat_interval: '3', date_time: '2026-12-07 08:00' }, t),
            'Hver 3. dag fra kl. 08:00')
    })

    test('nothing until the rule is complete, or for other repeats', () => {
        assert.equal(repeatSummary({ repeat: 'custom', repeat_frequency: 'daily', repeat_interval: '' }, t), '')
        assert.equal(repeatSummary({ repeat: 'daily', date_time: '2026-12-07 08:00' }, t), '')
    })
})

describe('repeatErrors (the same rules as the backend)', () => {
    const base = { repeat: 'custom', repeat_frequency: 'weekly', repeat_interval: '2', date_time: '2026-12-07 08:00', end_repeat: 'never' }

    test('a complete custom rule is fine', () => {
        assert.deepEqual(repeatErrors(base), {})
    })

    test('custom needs a frequency and a whole number from 1 to 365', () => {
        assert.ok(repeatErrors({ ...base, repeat_frequency: null }).repeat_frequency)
        assert.ok(repeatErrors({ ...base, repeat_interval: '' }).repeat_interval)
        assert.ok(repeatErrors({ ...base, repeat_interval: '0' }).repeat_interval)
        assert.ok(repeatErrors({ ...base, repeat_interval: '1.5' }).repeat_interval)
        assert.ok(repeatErrors({ ...base, repeat_interval: '366' }).repeat_interval)
        assert.deepEqual(repeatErrors({ ...base, repeat_interval: '365' }), {})
    })

    test('the end date: required with "På dato", not before the first day, the same day is fine', () => {
        assert.ok(repeatErrors({ ...base, end_repeat: 'on_date', repeat_until: '' }).repeat_until)
        assert.equal(repeatErrors({ ...base, end_repeat: 'on_date', repeat_until: '2026-12-06' }).repeat_until, 'reminders.form.repeat.untilBeforeStart')
        assert.deepEqual(repeatErrors({ ...base, end_repeat: 'on_date', repeat_until: '2026-12-07' }), {})
    })

    test('a one-off reminder has no repeat rules to break', () => {
        assert.deepEqual(repeatErrors({ repeat: 'never', end_repeat: 'on_date', repeat_until: '' }), {})
    })
})

describe('repeatPayload', () => {
    test('custom sends its rule and the end date', () => {
        assert.deepEqual(repeatPayload({ repeat: 'custom', repeat_frequency: 'weekly', repeat_interval: '2', end_repeat: 'on_date', repeat_until: '2027-03-31' }),
            { repeat: 'custom', repeat_frequency: 'weekly', repeat_interval: 2, repeat_until: '2027-03-31' })
    })

    test('editing back to weekly, or "Stop: Aldrig", sends them empty so they are cleared', () => {
        assert.deepEqual(repeatPayload({ repeat: 'weekly', repeat_frequency: 'daily', repeat_interval: '3', end_repeat: 'never', repeat_until: '2027-03-31' }),
            { repeat: 'weekly', repeat_frequency: null, repeat_interval: null, repeat_until: null })
        assert.deepEqual(repeatPayload({ repeat: '' }), { repeat: 'never', repeat_frequency: null, repeat_interval: null, repeat_until: null })
    })
})

describe('currentOccurrence', () => {
    const now = new Date(2026, 11, 7, 12, 30) // 7 Dec 2026, 12:30 local
    const dd = (...dates) => dates.map((date) => ({ date, is_complete: false }))

    test("today's occurrence, not the earliest in the list", () => {
        const list = dd('2026-11-07 08:00:00', '2026-12-06 08:00:00', '2026-12-07 08:00:00')
        assert.equal(currentOccurrence(list, now).date, '2026-12-07 08:00:00')
    })

    test('an hourly reminder: the latest one that has come today', () => {
        const list = dd('2026-12-07 10:00:00', '2026-12-07 12:00:00', '2026-12-07 14:00:00')
        assert.equal(currentOccurrence(list, now).date, '2026-12-07 12:00:00')
    })

    test("today's first when none has come yet today", () => {
        assert.equal(currentOccurrence(dd('2026-12-06 18:00:00', '2026-12-07 18:00:00'), now).date, '2026-12-07 18:00:00')
    })

    test('none today: the latest that has come', () => {
        assert.equal(currentOccurrence(dd('2026-10-01 08:00:00', '2026-11-01 08:00:00'), now).date, '2026-11-01 08:00:00')
    })

    test('nothing in the list: null', () => {
        assert.equal(currentOccurrence([], now), null)
        assert.equal(currentOccurrence(undefined, now), null)
    })
})

test('formatDay', () => {
    assert.equal(formatDay('2027-03-31'), '31.03.2027')
    assert.equal(formatDay(null), '')
})

describe('the date and time in the reminders list', () => {
    test('the date follows the language of the user', () => {
        assert.equal(formatLongDay('2026-12-15 08:00:00', 'da-DK'), '15. december 2026')
        assert.equal(formatLongDay('2026-12-15 08:00:00', 'en-GB'), '15 December 2026')
        assert.equal(formatLongDay('2026-05-01 08:00:00', 'sv-SE'), '1 maj 2026')
        assert.equal(formatLongDay('2026-05-01 08:00:00', 'nb-NO'), '1. mai 2026')
    })

    test('the day is the stored one, also close to midnight', () => {
        assert.equal(formatLongDay('2026-12-15 00:00:00', 'da-DK'), '15. december 2026')
        assert.equal(formatLongDay('2026-12-15 23:59:00', 'da-DK'), '15. december 2026')
    })

    test('the time is 24-hour, and midnight is 00:00', () => {
        assert.equal(formatClock('2026-12-15 08:05:00'), '08:05')
        assert.equal(formatClock('2026-12-15 00:00:00'), '00:00')
    })

    test('nothing to show without a value', () => {
        assert.equal(formatLongDay(null, 'da-DK'), '')
        assert.equal(formatClock('2026-12-15'), '')
        assert.equal(formatClock(undefined), '')
    })
})
