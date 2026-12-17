/**
 * Unit tests for utils/portalCalendar.ts -- Roadmap #379: the read-only
 * calendar in Citizen Access, shared with the patient portal.
 *
 *   node --test tests/unit/portalCalendar.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const {
    isoDate, startOfIsoWeek, endOfIsoWeek, rangeForMonth, rangeForView, isCancelledEvent, meetingLink,
} = await import('../../utils/portalCalendar.ts')

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')

describe('date ranges', () => {
    test('isoDate pads month and day', () => {
        assert.equal(isoDate(new Date(2026, 0, 5)), '2026-01-05')
    })

    test('weeks run Monday to Sunday', () => {
        // Thursday 17 December 2026
        assert.equal(isoDate(startOfIsoWeek(new Date(2026, 11, 17))), '2026-12-14')
        assert.equal(isoDate(endOfIsoWeek(new Date(2026, 11, 17))), '2026-12-20')
        // A Sunday belongs to the week before, a Monday starts its own
        assert.equal(isoDate(startOfIsoWeek(new Date(2026, 11, 20))), '2026-12-14')
        assert.equal(isoDate(startOfIsoWeek(new Date(2026, 11, 14))), '2026-12-14')
    })

    test('a month grid reaches back to Monday and forward to Sunday, across years', () => {
        // December 2026: 1st is a Tuesday, 31st a Thursday
        assert.deepEqual(rangeForMonth(2026, 11), { start_date: '2026-11-30', end_date: '2027-01-03' })
        // February 2027 starts on a Monday and ends on a Sunday
        assert.deepEqual(rangeForMonth(2027, 1), { start_date: '2027-02-01', end_date: '2027-02-28' })
    })

    test('each view opens on its own range and stays inside the 93-day server limit', () => {
        const today = new Date(2026, 11, 17)
        assert.deepEqual(rangeForView('default', today), { start_date: '2026-12-17', end_date: '2026-12-17' })
        assert.deepEqual(rangeForView('week', today), { start_date: '2026-12-14', end_date: '2026-12-20' })
        assert.deepEqual(rangeForView('month', today), { start_date: '2026-11-30', end_date: '2027-01-03' })

        for (let month = 0; month < 12; month++) {
            const { start_date, end_date } = rangeForMonth(2026, month)
            const days = (new Date(end_date) - new Date(start_date)) / 86400000
            assert.ok(days <= 93, `month ${month} spans ${days} days`)
        }
    })
})

describe('event details', () => {
    test('only cancelled appointments are marked', () => {
        assert.equal(isCancelledEvent({ completion_status: 'cancelled' }), true)
        assert.equal(isCancelledEvent({ completion_status: null }), false)
        assert.equal(isCancelledEvent(null), false)
    })

    test('a join link is offered only for an online meeting with a web address', () => {
        assert.equal(meetingLink({ is_online_meeting: true, meeting_url: 'https://meet.example.test/a' }), 'https://meet.example.test/a')
        assert.equal(meetingLink({ is_online_meeting: false, meeting_url: 'https://meet.example.test/a' }), null)
        assert.equal(meetingLink({ is_online_meeting: true, meeting_url: 'javascript:alert(1)' }), null)
        assert.equal(meetingLink({ is_online_meeting: true, meeting_url: null }), null)
    })
})

describe('wiring', () => {
    test('the citizen page uses the citizen endpoint and never asks for descriptions', () => {
        const page = read('pages/citizen/calendar/index.vue')
        assert.match(page, /NuxtLayout name="citizen"/)
        assert.match(page, /citizenCalendarService\.getEvents/)
        assert.doesNotMatch(page, /showDescription/)
        assert.match(read('components/api/citizen/CalendarService.ts'), /\/citizen\/calendar\/events/)
    })

    test('the patient page keeps its description and clinic title', () => {
        const page = read('pages/patient/calendar/index.vue')
        assert.match(page, /:showDescription="true"/)
        assert.match(page, /patient\.appointments\.detailTitle/)
        assert.match(page, /patientCalendarService\.getEvents/)
    })

    test('the shared view is read-only in every calendar view', () => {
        const view = read('components/modules/portal/calendar/view.vue')
        assert.equal((view.match(/:readOnly="true"/g) ?? []).length, 3)
        assert.match(read('components/modules/portal/calendar/event-detail-modal.vue'), /v-if="showDescription && event\?\.description"/)
    })

    test('the citizen menu shows Kalender only when the server says it is on', () => {
        const layout = read('layouts/citizen.vue')
        assert.match(layout, /href: '\/citizen\/calendar'/)
        assert.match(layout, /Calendar: 'calendar'/)
        assert.match(layout, /visibility\[section\] === true/)
    })

    test('the admin switch and preview list Kalender for citizens, off until turned on', () => {
        const settings = read('pages/settings/company.vue')
        const citizenBlock = settings.slice(settings.indexOf("key: 'citizen',"), settings.indexOf("key: 'citizen',") + 900)
        assert.match(citizenBlock, /key: 'calendar'/)
        assert.match(settings, /HIDDEN_UNTIL_ENABLED: Record<string, string\[\]> = \{ citizen: \['calendar'\]/)
        assert.match(read('components/modules/user/settings/modal-portal-preview.vue'), /portalPreviewCalendarCitizen/)
    })

    test('the new preview text exists in every language', () => {
        for (const lang of ['dk', 'en', 'no', 'sv']) {
            const json = JSON.parse(read(`lang/${lang}.json`))
            assert.ok(json.settings.company.form.portalPreviewCalendarCitizen, lang)
            assert.ok(json.sidebar.calendar, lang)
        }
    })
})
