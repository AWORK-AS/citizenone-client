/**
 * Unit tests for utils/calendarExport.ts -- Roadmap #190: the period the export
 * window opens on, its limits, and what it sends.
 *
 *   node --test tests/unit/calendarExport.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const {
    defaultExportPeriod, normalizeDate, periodDays, periodError, maxDaysFor, exportParams,
    fallbackFileName, fileNameFromDisposition, isAllDepartments,
} = await import('../../utils/calendarExport.ts')

const today = new Date(2026, 11, 8) // 8 Dec 2026

describe('the period the window opens on', () => {
    test('week view: the week on screen', () => {
        assert.deepEqual(defaultExportPeriod({ view: 'week', selectedDate: { start_date: '2026-12-7', end_date: '2026-12-13' }, today }),
            { start_date: '2026-12-07', end_date: '2026-12-13' })
    })

    test('month view: the month, not the whole grid (Monday before the 1st to Sunday after the last)', () => {
        assert.deepEqual(defaultExportPeriod({ view: 'month', selectedDate: { start_date: '2026-11-30', end_date: '2027-1-3' }, today }),
            { start_date: '2026-12-01', end_date: '2026-12-31' })
        // February 2027: grid 25 Jan - 28 Feb.
        assert.deepEqual(defaultExportPeriod({ view: 'month', selectedDate: { start_date: '2027-1-25', end_date: '2027-2-28' }, today }),
            { start_date: '2027-02-01', end_date: '2027-02-28' })
    })

    test('the year and month the view reports (month 0-11) win', () => {
        assert.deepEqual(defaultExportPeriod({ view: 'default', selectedDate: { start_date: '2026-11-30', end_date: '2027-1-3' }, year: '2027', month: 2, today }),
            { start_date: '2027-03-01', end_date: '2027-03-31' })
        // month 0 is January, not "nothing".
        assert.deepEqual(defaultExportPeriod({ view: 'month', year: 2027, month: 0, today }), { start_date: '2027-01-01', end_date: '2027-01-31' })
    })

    test('day view and the citizen calendar (a month range): that month', () => {
        assert.deepEqual(defaultExportPeriod({ view: 'default', selectedDate: { start_date: '2026-12-01', end_date: '2026-12-31' }, year: '', month: '', today }),
            { start_date: '2026-12-01', end_date: '2026-12-31' })
    })

    test('nothing known: this month', () => {
        assert.deepEqual(defaultExportPeriod({ today }), { start_date: '2026-12-01', end_date: '2026-12-31' })
        assert.deepEqual(defaultExportPeriod({ view: 'week', selectedDate: { start_date: '', end_date: '' }, today }),
            { start_date: '2026-12-01', end_date: '2026-12-31' })
    })
})

describe('the limits (the same as the backend)', () => {
    test('days are counted with both ends', () => {
        assert.equal(periodDays({ start_date: '2026-12-07', end_date: '2026-12-13' }), 7)
        assert.equal(periodDays({ start_date: '2026-12-07', end_date: '2026-12-07' }), 1)
        assert.equal(periodDays({ start_date: '2026-12-08', end_date: '2026-12-07' }), 0)
        // Across the change to summer time: still whole days.
        assert.equal(periodDays({ start_date: '2027-03-27', end_date: '2027-03-29' }), 3)
    })

    test('a year for Excel and .ics, 93 days for a PDF', () => {
        assert.equal(maxDaysFor('xlsx'), 366)
        assert.equal(maxDaysFor('pdf'), 93)
        assert.equal(periodError({ start_date: '2026-01-01', end_date: '2027-01-01' }, 'xlsx'), '')
        assert.equal(periodError({ start_date: '2026-01-01', end_date: '2027-01-02' }, 'ics'), 'calendar.export.tooLong')
        assert.equal(periodError({ start_date: '2026-01-01', end_date: '2026-04-03' }, 'pdf'), '')
        assert.equal(periodError({ start_date: '2026-01-01', end_date: '2026-04-04' }, 'pdf'), 'calendar.export.tooLongPdf')
    })

    test('a missing or backwards period', () => {
        assert.equal(periodError({ start_date: '', end_date: '2026-12-01' }, 'pdf'), 'calendar.export.periodRequired')
        assert.equal(periodError({ start_date: '2026-12-02', end_date: '2026-12-01' }, 'pdf'), 'calendar.export.endBeforeStart')
    })
})

describe('what is sent', () => {
    test("the calendar's filters, the period, the format and the box; never the screen's date", () => {
        const filters = { department: 'Nord', employee_uuid: [['u1']], tags_uuid: '["t1"]', date: '{"start_date":"2026-12-1"}', citizen_uuid: undefined }
        assert.deepEqual(exportParams(filters, { start_date: '2026-12-7', end_date: '2026-12-13', format: 'pdf', include_description: true }), {
            department: 'Nord', employee_uuid: [['u1']], tags_uuid: '["t1"]',
            start_date: '2026-12-07', end_date: '2026-12-13', format: 'pdf', include_description: 1,
        })
    })

    test("the citizen's calendar sends its scope", () => {
        assert.deepEqual(exportParams({ scope: 'citizen', citizen_uuid: 'c1' }, { start_date: '2026-12-01', end_date: '2026-12-31', format: 'xlsx' }),
            { scope: 'citizen', citizen_uuid: 'c1', start_date: '2026-12-01', end_date: '2026-12-31', format: 'xlsx', include_description: 0 })
    })
})

describe('the department chip', () => {
    test('"all departments" in any language, by uuid or blank: no chip (the backend does not narrow)', () => {
        assert.equal(isAllDepartments('Alle afdelinger', { uuid: 'x' }), true)
        assert.equal(isAllDepartments('All departments'), true)
        assert.equal(isAllDepartments('Alla avdelningar'), true)
        assert.equal(isAllDepartments('', null), true)
        assert.equal(isAllDepartments('Hvad som helst', { uuid: 'all-departments' }), true)
    })

    test('a real department: a chip', () => {
        assert.equal(isAllDepartments('Nord', { uuid: 'abc', name: 'Nord' }), false)
    })
})

describe('file names and dates', () => {
    test("the server's name, else one from the period", () => {
        assert.equal(fileNameFromDisposition("attachment; filename=kalender-2026-12-07-2026-12-13.pdf; filename*=utf-8''kalender-2026-12-07-2026-12-13.pdf"),
            'kalender-2026-12-07-2026-12-13.pdf')
        assert.equal(fileNameFromDisposition('attachment; filename="cal.ics"'), 'cal.ics')
        assert.equal(fileNameFromDisposition(null), '')
        assert.equal(fallbackFileName({ start_date: '2026-12-7', end_date: '2026-12-13' }, 'xlsx'), 'kalender-2026-12-07-2026-12-13.xlsx')
    })

    test("normalizeDate reads the calendar's 'Y-M-D'", () => {
        assert.equal(normalizeDate('2026-1-5'), '2026-01-05')
        assert.equal(normalizeDate('2026-12-08 10:00:00'), '2026-12-08')
        assert.equal(normalizeDate('nonsense'), '')
    })
})

test('every text the window uses is in all four languages', () => {
    const keys = ['button', 'title', 'from', 'to', 'whichEvents', 'allVisible', 'thisCitizen', 'format', 'formats.pdf', 'formats.pdfHelp',
        'formats.xlsx', 'formats.xlsxHelp', 'formats.ics', 'formats.icsHelp', 'includeDescription', 'print', 'download', 'personalData',
        'periodRequired', 'endBeforeStart', 'tooLong', 'tooLongPdf', 'error', 'tooManyRequests']
    for (const code of ['dk', 'en', 'no', 'sv']) {
        const lang = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, `../../lang/${code}.json`), 'utf8'))
        const missing = keys.filter((key) => typeof key.split('.').reduce((o, k) => o?.[k], lang.calendar.export) !== 'string')
        assert.deepEqual([code, missing], [code, []])
    }
})
