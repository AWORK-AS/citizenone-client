/**
 * Roadmap #321: the calendar toolbar's pending requests button and its modal
 * (change time requests and shift swap requests the viewer may decide).
 *
 * What this suite pins down:
 * - the count from GET /user/schedule-requests/pending-count, with a missing
 *   count read as 0 and a missing `may_decide` as false;
 * - who sees the button: Admin, either approve permission, or anyone the
 *   backend says may decide (line managers, schedule editors);
 * - the rows of both lists, as GET /user/schedule-requests/pending and
 *   GET /user/shift-swap-requests/pending return them (contract:
 *   tickets/Roadmap-321/Roadmap-321-01-api-contract.md);
 * - which tab the modal opens on and which number each tab shows, so the
 *   tab counts come from the lists fetched on open, not a stale badge;
 * - the wiring: services, views, the red-dot modals left alone, strings in all
 *   four languages, and the badge re-counting whenever the schedule reloads
 *   (a deleted shift takes its pending requests with it).
 *
 * No server, no browser, no build step: Node 22+ strips the composable's type
 * annotations at import time. Run with:
 *
 *   node --test tests/unit/pendingShiftRequests.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
    parsePendingCount,
    showPendingRequestsButton,
    mapPendingChangeTimeRequest,
    mapPendingSwapRequest,
    pendingOpeningTab,
    pendingTabCount,
} from '../../composables/pendingShiftRequests.ts'

describe('parsePendingCount', () => {
    test('reads the counts and may_decide from the response', () => {
        const response = { data: { change_time_requests: 2, shift_swap_requests: 1, total: 3, may_decide: true } }
        assert.deepEqual(parsePendingCount(response), { changeTime: 2, swap: 1, total: 3, mayDecide: true })
    })

    test('reads a missing count as 0 and a missing may_decide as false', () => {
        assert.deepEqual(parsePendingCount({ data: {} }), { changeTime: 0, swap: 0, total: 0, mayDecide: false })
        assert.deepEqual(parsePendingCount(undefined), { changeTime: 0, swap: 0, total: 0, mayDecide: false })
        assert.deepEqual(parsePendingCount(null), { changeTime: 0, swap: 0, total: 0, mayDecide: false })
    })

    test('adds the two counts when total is missing, and ignores what is not a number', () => {
        assert.deepEqual(
            parsePendingCount({ data: { change_time_requests: 4, shift_swap_requests: 'x', may_decide: 1 } }),
            { changeTime: 4, swap: 0, total: 4, mayDecide: false },
        )
    })
})

describe('showPendingRequestsButton', () => {
    const none = () => false
    const only = (name) => (permission) => permission === name
    const noCount = parsePendingCount(undefined)

    test('shows it to an Admin, before the count has arrived', () => {
        assert.equal(showPendingRequestsButton({ isAdmin: true, can: none, count: null }), true)
    })

    test('shows it to a holder of either approve permission', () => {
        assert.equal(showPendingRequestsButton({ isAdmin: false, can: only('approve_change_time_request'), count: null }), true)
        assert.equal(showPendingRequestsButton({ isAdmin: false, can: only('approve_shift_swap_request'), count: null }), true)
    })

    test('shows it to whoever the backend says may decide, such as a line manager', () => {
        const count = parsePendingCount({ data: { change_time_requests: 0, shift_swap_requests: 0, total: 0, may_decide: true } })
        assert.equal(showPendingRequestsButton({ isAdmin: false, can: none, count }), true)
    })

    test('hides it from an employee without rights, and when the count is missing', () => {
        assert.equal(showPendingRequestsButton({ isAdmin: false, can: none, count: noCount }), false)
        assert.equal(showPendingRequestsButton({ isAdmin: false, can: none, count: null }), false)
        assert.equal(showPendingRequestsButton({ isAdmin: false, can: only('update_citizen'), count: noCount }), false)
    })
})

// Rows as the contract's examples show them.
const schedule = {
    uuid: 's1',
    date: '2026-12-14',
    time_in: '08:00:00',
    time_out: '16:00:00',
    date_time_start: '2026-12-14 08:00:00',
    date_time_end: '2026-12-14 16:00:00',
    shift_span_position: 'single',
    shift: { uuid: 't1', en_name: 'Day shift', dk_name: 'Dagvagt', no_name: null, sv_name: null, color: null },
    departments: [{ uuid: 'd1', name: 'Afdeling 1' }],
}
const changeTimeRow = {
    uuid: 'r1',
    time_in: '09:00:00',
    time_out: '17:00:00',
    note: 'Doctor in the morning',
    created_at: '2026-12-04T09:12:00.000000Z',
    schedule,
    employee: { uuid: 'u1', firstname: 'Anna', lastname: 'Holm' },
}
const swapRow = {
    uuid: 'w1',
    note: 'Family visit',
    created_at: '2026-12-03T15:00:00.000000Z',
    schedule,
    employee: { uuid: 'u1', firstname: 'Anna', lastname: 'Holm' },
    recipient: { uuid: 'u2', firstname: 'Bo', lastname: 'Lund' },
}

describe('mapPendingChangeTimeRequest', () => {
    test('gives employee, shift, current and requested time, note and sent at', () => {
        assert.deepEqual(mapPendingChangeTimeRequest(changeTimeRow, 'en'), {
            uuid: 'r1',
            employeeName: 'Anna Holm',
            shiftName: 'Day shift',
            shiftDate: '2026-12-14',
            shiftTime: '08:00 - 16:00',
            requestedTime: '09:00 - 17:00',
            note: 'Doctor in the morning',
            sentAt: '2026-12-04T09:12:00.000000Z',
        })
    })

    test('names the shift type in the viewer\'s language, Danish when that one is empty', () => {
        assert.equal(mapPendingChangeTimeRequest(changeTimeRow, 'dk').shiftName, 'Dagvagt')
        assert.equal(mapPendingChangeTimeRequest(changeTimeRow, 'no').shiftName, 'Dagvagt')
    })

    test('copes with a deleted shift type, a deleted employee and a missing schedule', () => {
        const row = { uuid: 'r2', time_in: null, note: null, schedule: { ...schedule, shift: null }, employee: null }
        const mapped = mapPendingChangeTimeRequest(row, 'en')
        assert.equal(mapped.shiftName, '')
        assert.equal(mapped.employeeName, '')
        assert.equal(mapped.requestedTime, '')
        assert.equal(mapped.note, '')
        assert.deepEqual(mapPendingChangeTimeRequest({ uuid: 'r3' }, 'en'), {
            uuid: 'r3', employeeName: '', shiftName: '', shiftDate: '', shiftTime: '', requestedTime: '', note: '', sentAt: '',
        })
    })
})

describe('mapPendingSwapRequest', () => {
    test('gives the employee who asked, the colleague, the shift, note and sent at', () => {
        assert.deepEqual(mapPendingSwapRequest(swapRow, 'en'), {
            uuid: 'w1',
            employeeName: 'Anna Holm',
            colleagueName: 'Bo Lund',
            shiftName: 'Day shift',
            shiftDate: '2026-12-14',
            shiftTime: '08:00 - 16:00',
            note: 'Family visit',
            sentAt: '2026-12-03T15:00:00.000000Z',
        })
    })

    test('leaves the colleague empty when that user no longer exists', () => {
        assert.equal(mapPendingSwapRequest({ ...swapRow, recipient: null }, 'en').colleagueName, '')
    })
})

describe('pendingOpeningTab', () => {
    test('opens on the swap tab only when change time has nothing and swap has something', () => {
        assert.equal(pendingOpeningTab(0, 3), 'swap')
        assert.equal(pendingOpeningTab(2, 3), 'changeTime')
        assert.equal(pendingOpeningTab(2, 0), 'changeTime')
        assert.equal(pendingOpeningTab(0, 0), 'changeTime')
    })

    test('reads a missing total as 0', () => {
        assert.equal(pendingOpeningTab(undefined, 1), 'swap')
        assert.equal(pendingOpeningTab(null, undefined), 'changeTime')
    })
})

describe('pendingTabCount', () => {
    test('a loaded list\'s own total wins over the badge\'s number', () => {
        // Block B, step B7: the badge still said 4 swaps after a shift delete took one with it.
        assert.equal(pendingTabCount({ data: [], meta: { total: 3 } }, 4), 3)
        assert.equal(pendingTabCount({ data: [], meta: { total: 0 } }, 4), 0)
    })

    test('falls back to the badge\'s number until the list has loaded, else 0', () => {
        assert.equal(pendingTabCount({}, 4), 4)
        assert.equal(pendingTabCount(undefined, 2), 2)
        assert.equal(pendingTabCount({ meta: {} }, undefined), 0)
        assert.equal(pendingTabCount({ meta: { total: '3' } }, null), 0)
    })
})

const root = path.resolve(import.meta.dirname, '../..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')

describe('wiring', () => {
    test('the services call the pending lists and the count from the contract', () => {
        const changeTime = read('components/api/user/ScheduleRequestService.ts')
        assert.match(changeTime, /\/user\/schedule-requests\/pending`, 'GET', params\)/)
        assert.match(changeTime, /\/user\/schedule-requests\/pending-count`, 'GET'\)/)
        assert.match(read('components/api/user/ShiftSwapRequestService.ts'), /\/user\/shift-swap-requests\/pending`, 'GET', params\)/)
    })

    test('the button sits in the week, month and half-year view toolbars and refreshes the red dots', () => {
        for (const [view, refresh] of [
            ['week-view.vue', 'fetchDutySchedule()'],
            ['month-view.vue', 'fetchDutySchedule()'],
            ['half-year-view.vue', 'fetchHalfYear()'],
        ]) {
            const source = read(`components/modules/user/duty-schedule/${view}`)
            const tag = source.match(/<ModulesUserDutySchedulePendingRequestsButton[^>]*>/)?.[0]
            assert.ok(tag, `${view}: button missing`)
            assert.ok(tag.includes(`@refreshDutySchedules="${refresh}"`), `${view}: ${tag}`)
        }
    })

    test('the button reads the count with the shared rule, and the modal decides through the existing endpoints', () => {
        const button = read('components/modules/user/duty-schedule/pending-requests/button.vue')
        assert.match(button, /showPendingRequestsButton\(/)
        assert.match(button, /parsePendingCount\(/)
        assert.match(button, /getPendingRequestsCount\(\)/)

        const modal = read('components/modules/user/duty-schedule/pending-requests/modal-view.vue')
        assert.match(modal, /getPendingScheduleRequests\(/)
        assert.match(modal, /getPendingScheduleSwapRequests\(/)
        for (const call of ['approveScheduleRequest', 'rejectScheduleRequest', 'approveScheduleSwapRequest', 'rejectScheduleSwapRequest']) {
            assert.ok(modal.includes(`.${call}(`), call)
        }
        assert.match(modal, /emit\('decided'\)/)
    })

    test('every schedule reload re-counts the badge, so a deleted shift\'s requests leave it', () => {
        const button = read('components/modules/user/duty-schedule/pending-requests/button.vue')
        assert.match(button, /defineExpose\(\{\s*refreshCount: fetchCount/)
        for (const [view, reload] of [
            ['week-view.vue', 'fetchDutySchedule'],
            ['month-view.vue', 'fetchDutySchedule'],
            ['half-year-view.vue', 'fetchHalfYear'],
        ]) {
            const source = read(`components/modules/user/duty-schedule/${view}`)
            const tag = source.match(/<ModulesUserDutySchedulePendingRequestsButton[^>]*>/)?.[0] ?? ''
            assert.ok(tag.includes('ref="pendingRequestsButton"'), `${view}: ${tag}`)
            const body = source.match(new RegExp(`async function ${reload}\\(\\) \\{\\n([\\s\\S]*?)\\n\\}`))?.[1] ?? ''
            assert.match(body, /pendingRequestsButton\.value\?\.refreshCount\(\)/, `${view}: ${reload} does not re-count`)
        }
    })

    test('the modal loads both lists when it opens, so both tab counts are fresh', () => {
        const modal = read('components/modules/user/duty-schedule/pending-requests/modal-view.vue')
        assert.match(modal, /fetchLists\(\['changeTime', 'swap'\]\)/)
        assert.match(modal, /pendingOpeningTab\(/)
        assert.match(modal, /pendingTabCount\(/)
    })

    test('the red-dot modals still ask for one employee and one day', () => {
        const changeTime = read('components/modules/user/duty-schedule/time-requests/modal-requests.vue')
        assert.match(changeTime, /scheduleRequestService\.getScheduleRequests\(params\)/)
        assert.match(changeTime, /date: props\.selectedDate,\s*user_uuid: props\.selectedEmployee\?\.uuid/)
        const swap = read('components/modules/user/duty-schedule/swap-schedule/modal-requests.vue')
        assert.match(swap, /shiftSwapRequestService\.getScheduleSwapRequests\(params\)/)
    })

    test('every string exists in all four languages', () => {
        const keys = Object.keys(JSON.parse(read('lang/en.json')).dutySchedules.scheduleRequests.pending)
        assert.ok(keys.length >= 10)
        for (const lang of ['dk', 'no', 'sv']) {
            const strings = JSON.parse(read(`lang/${lang}.json`)).dutySchedules.scheduleRequests.pending
            for (const key of keys) assert.ok(strings?.[key], `${lang}: ${key}`)
        }
    })

    test('the Danish tab names are the glossary\'s', () => {
        const strings = JSON.parse(read('lang/dk.json')).dutySchedules.scheduleRequests.pending
        assert.equal(strings.changeTimeTab, 'Anmodninger om tidsændring')
        assert.equal(strings.swapTab, 'Anmodninger om vagtbytte')
    })
})
