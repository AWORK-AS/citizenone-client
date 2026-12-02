/**
 * Roadmap #553: the working-time warnings (11-hour rest, 13 hours, 48 hours) come from
 * the validation endpoint with only message_en and message_dk, so Norwegian and Swedish
 * planners read them in Danish. Each warning is now written from an i18n key picked by
 * its `type`, with the numbers it carries, and falls back to the server's message for a
 * type (or a shape) the client does not know.
 *
 *   node --test tests/unit/shiftWarningText.test.mjs
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { shiftWarningText, weeklyAverageText } from '../../utils/shiftWarningText.ts'

const root = path.resolve(import.meta.dirname, '../..')
const langs = Object.fromEntries(['en', 'dk', 'no', 'sv'].map((code) =>
    [code, JSON.parse(fs.readFileSync(path.join(root, `lang/${code}.json`), 'utf8'))]))

// The lang file as vue-i18n reads it: a dotted key, {name} placeholders.
function tFor(code) {
    return (key, params = {}) => {
        const message = key.split('.').reduce((node, part) => node?.[part], langs[code])
        if (typeof message !== 'string') return key
        return message.replace(/\{(\w+)\}/g, (_, name) => String(params[name]))
    }
}

function text(code, warning) {
    return shiftWarningText(warning, tFor(code), code)
}

const rest = (neighbour, hours) => ({
    type: 'insufficient_rest',
    message_en: 'Employee must have 11 hours of rest after the previous shift.',
    message_dk: 'Medarbejderen skal have 11 timers hvile efter den foregående vagt.',
    rest_hours: hours,
    neighbour,
})

test('11-hour rest after the previous shift, in each language with the rest it found', () => {
    assert.equal(text('en', rest('previous', 8)), 'The employee must have 11 hours of rest after the previous shift (now 8 hours).')
    assert.equal(text('dk', rest('previous', 7.5)), 'Medarbejderen skal have 11 timers hvile efter den foregående vagt (nu 7,5 timer).')
    assert.equal(text('no', rest('previous', 7.5)), 'Den ansatte må ha 11 timers hvile etter forrige vakt (nå 7,5 timer).')
    assert.equal(text('sv', rest('previous', 7.5)), 'Medarbetaren måste ha 11 timmars vila efter föregående pass (nu 7,5 timmar).')
})

test('11-hour rest before the next shift', () => {
    assert.equal(text('en', rest('next', 9.25)), 'The employee must have 11 hours of rest before the next shift (now 9.25 hours).')
    assert.equal(text('no', rest('next', 10)), 'Den ansatte må ha 11 timers hvile før neste vakt (nå 10 timer).')
    assert.equal(text('sv', rest('next', 10)), 'Medarbetaren måste ha 11 timmars vila före nästa pass (nu 10 timmar).')
})

test('13-hour shift with its length', () => {
    const warning = { type: 'max_duration_exceeded', message_en: 'Shift duration exceeds 13 hours.', message_dk: 'Vagten varer mere end 13 timer.', duration_hours: 15 }
    assert.equal(text('en', warning), 'The shift lasts more than 13 hours (15 hours).')
    assert.equal(text('dk', warning), 'Vagten varer mere end 13 timer (15 timer).')
    assert.equal(text('no', warning), 'Vakten varer mer enn 13 timer (15 timer).')
    assert.equal(text('sv', warning), 'Passet är längre än 13 timmar (15 timmar).')
})

test('48-hour average with the average and the weeks measured', () => {
    const warning = {
        type: '48_hour_rule_exceeded',
        message_en: 'This shift would cause the average weekly work time to exceed 48 hours. Current average: 53.00 hours/week (measured over 1 weeks).',
        message_dk: 'Dette skift vil få den gennemsnitlige ugentlige arbejdstid til at overstige 48 timer. Nuværende gennemsnit: 53,00 timer/uge (målt over 1 uger).',
        total_hours: '53,00',
        average_hours: 53,
        measured_weeks: 1,
    }
    assert.equal(text('en', warning), 'This shift takes the average weekly working time over 48 hours: 53.00 hours a week, measured over 1 weeks.')
    assert.equal(text('no', warning), 'Denne vakten gjør at gjennomsnittlig arbeidstid per uke blir over 48 timer: 53,00 timer per uke, målt over 1 uker.')
    assert.equal(text('sv', { ...warning, average_hours: 49.5, measured_weeks: 11.4 }), 'Det här passet gör att den genomsnittliga arbetstiden per vecka blir över 48 timmar: 49,50 timmar per vecka, mätt över 11,4 veckor.')
})

test('an unknown type keeps the server message: English for en, Danish for the rest', () => {
    const warning = { type: 'something_new', message_en: 'New rule.', message_dk: 'Ny regel.' }
    assert.equal(text('en', warning), 'New rule.')
    assert.equal(text('dk', warning), 'Ny regel.')
    assert.equal(text('no', warning), 'Ny regel.')
    assert.equal(text('sv', warning), 'Ny regel.')
})

test('a known type without the numbers it needs (an older server) keeps the server message', () => {
    const olderRest = { type: 'insufficient_rest', message_en: 'Old rest.', message_dk: 'Gammel hvile.', rest_hours: 8 }
    assert.equal(text('no', olderRest), 'Gammel hvile.')
    const older48 = { type: '48_hour_rule_exceeded', message_en: 'Old 48.', message_dk: 'Gammel 48.', total_hours: '53,00' }
    assert.equal(text('en', older48), 'Old 48.')
    const no13 = { type: 'max_duration_exceeded', message_en: 'Old 13.', message_dk: 'Gammel 13.' }
    assert.equal(text('sv', no13), 'Gammel 13.')
})

test('a missing warning or message never throws', () => {
    assert.equal(text('no', null), '')
    assert.equal(text('en', { type: 'something_new' }), '')
    assert.equal(text('en', { type: 'something_new', message_dk: 'Kun dansk.' }), 'Kun dansk.')
})

test('every rule key is in all four lang files with the same placeholders', () => {
    const keys = {
        insufficientRestPrevious: ['hours'],
        insufficientRestNext: ['hours'],
        maxDuration: ['hours'],
        average48Exceeded: ['average', 'weeks'],
        rowAverageExceeded: ['average', 'weeks'],
        rowAverageApproaching: ['average', 'weeks'],
    }
    for (const [code, lang] of Object.entries(langs)) {
        for (const [key, params] of Object.entries(keys)) {
            const message = lang.dutySchedules?.shiftWarning?.rules?.[key]
            assert.equal(typeof message, 'string', `${code}: dutySchedules.shiftWarning.rules.${key}`)
            assert.deepEqual([...message.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(), [...params].sort(), `${code}: ${key}`)
            // vue-i18n reads | as a plural separator and @ as a linked message.
            assert.doesNotMatch(message, /[|@]/, `${code}: ${key}`)
        }
    }
})

// Roadmap #553, second review: the new-shift modal's alert about the employee's current
// average (average_weekly_work_time on the list endpoints) read message_en/message_dk too,
// so Norwegian and Swedish planners saw Danish. Worded from the numbers the list now sends
// (average_hours, measured_weeks), falling back to the server's message.
const rowAverage = (type, average_hours, measured_weeks) => ({
    type,
    severity: type === '48_hour_rule_exceeded' ? 'critical' : 'warning',
    message_en: 'Server English.',
    message_dk: 'Server dansk.',
    average_weekly_hours: '46,00',
    average_hours,
    measured_weeks,
})
const averageText = (code, average) => weeklyAverageText(average, tFor(code), code)

test('row average over 48 hours, in each language', () => {
    const average = rowAverage('48_hour_rule_exceeded', 49.5, 12)
    assert.equal(averageText('en', average), 'The average weekly working time is over 48 hours: 49.50 hours a week, measured over 12 weeks.')
    assert.equal(averageText('dk', average), 'Den gennemsnitlige arbejdstid pr. uge er over 48 timer: 49,50 timer pr. uge, målt over 12 uger.')
    assert.equal(averageText('no', average), 'Gjennomsnittlig arbeidstid per uke er over 48 timer: 49,50 timer per uke, målt over 12 uker.')
    assert.equal(averageText('sv', average), 'Den genomsnittliga arbetstiden per vecka är över 48 timmar: 49,50 timmar per vecka, mätt över 12 veckor.')
})

test('row average approaching 48 hours, in each language', () => {
    const average = rowAverage('48_hour_rule_warning', 46, 3.5)
    assert.equal(averageText('en', average), 'The average weekly working time is close to the 48-hour limit: 46.00 hours a week, measured over 3.5 weeks.')
    assert.equal(averageText('dk', average), 'Den gennemsnitlige arbejdstid pr. uge nærmer sig grænsen på 48 timer: 46,00 timer pr. uge, målt over 3,5 uger.')
    assert.equal(averageText('no', average), 'Gjennomsnittlig arbeidstid per uke nærmer seg grensen på 48 timer: 46,00 timer per uke, målt over 3,5 uker.')
    assert.equal(averageText('sv', average), 'Den genomsnittliga arbetstiden per vecka närmar sig gränsen på 48 timmar: 46,00 timmar per vecka, mätt över 3,5 veckor.')
})

test('row average from an older server (no average_hours) or an unknown type keeps the server message', () => {
    assert.equal(averageText('en', rowAverage('48_hour_rule_exceeded', undefined, 12)), 'Server English.')
    assert.equal(averageText('sv', rowAverage('48_hour_rule_warning', undefined, 12)), 'Server dansk.')
    assert.equal(averageText('no', rowAverage('48_hour_rule_info', 30, 12)), 'Server dansk.')
    assert.equal(averageText('no', null), '')
})

test('modal-new-shift words its row-average alert with weeklyAverageText()', () => {
    const source = fs.readFileSync(path.join(root, 'components/modules/user/duty-schedule/modal-new-shift.vue'), 'utf8')
    assert.match(source, /weeklyAverageText\(localEmployee\.value\?\.average_weekly_work_time, t, locale\.value\)/)
    assert.doesNotMatch(source, /average_weekly_work_time\?\.message_dk/)
})
