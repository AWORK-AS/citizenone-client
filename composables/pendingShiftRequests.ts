/**
 * Roadmap #321: pending change time requests and shift swap requests in the
 * calendar toolbar (button with a count, modal with one tab per type).
 *
 * The backend decides who may decide which request (contract in
 * tickets/Roadmap-321/Roadmap-321-01-api-contract.md); this file only reads its
 * answers, so a missing field never breaks the toolbar.
 *
 * No imports, on purpose: Node 22+ strips the type annotations and the unit tests
 * load this file directly. Run with:
 *
 *   node --test tests/unit/pendingShiftRequests.test.mjs
 */

export interface PendingCount {
    changeTime: number
    swap: number
    total: number
    mayDecide: boolean
}

function count(value: unknown): number {
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0
}

/** The body of GET /user/schedule-requests/pending-count, read defensively. */
export function parsePendingCount(response: any): PendingCount {
    const data = response?.data ?? {}
    const changeTime = count(data.change_time_requests)
    const swap = count(data.shift_swap_requests)
    const total = typeof data.total === 'number' ? count(data.total) : changeTime + swap

    return { changeTime, swap, total, mayDecide: data.may_decide === true }
}

export const APPROVE_PERMISSIONS = ['approve_change_time_request', 'approve_shift_swap_request']

export interface PendingButtonInput {
    isAdmin: boolean
    can: (permission: string) => boolean
    /** null until GET /user/schedule-requests/pending-count has answered. */
    count: PendingCount | null
}

/**
 * Admins and holders of either approve permission see the button at once; anyone
 * else the backend counts as a request approver (a line manager when the company
 * sends requests to line managers, a schedule editor) once the count says so.
 */
export function showPendingRequestsButton({ isAdmin, can, count }: PendingButtonInput): boolean {
    if (isAdmin) return true
    if (APPROVE_PERMISSIONS.some((permission) => can(permission))) return true

    return count?.mayDecide === true
}

// --- Modal tabs --------------------------------------------------------------

export type PendingTab = 'changeTime' | 'swap'

/**
 * The tab the modal opens on, from the lists' fresh totals: swap only when there is
 * no change time request waiting and at least one swap request is.
 */
export function pendingOpeningTab(changeTimeTotal: unknown, swapTotal: unknown): PendingTab {
    return count(changeTimeTotal) === 0 && count(swapTotal) > 0 ? 'swap' : 'changeTime'
}

/**
 * The number on a tab: the list's own total once it has loaded (fresh), else the
 * toolbar badge's number, else 0. The badge can be behind, for example right after a
 * shift was deleted with its pending requests.
 */
export function pendingTabCount(list: any, fallback: unknown): number {
    const total = list?.meta?.total
    if (typeof total === 'number') return count(total)

    return count(fallback)
}

// --- List rows -------------------------------------------------------------

export interface PendingChangeTimeRow {
    uuid: string
    employeeName: string
    shiftName: string
    /** YYYY-MM-DD; the component formats it. */
    shiftDate: string
    /** The shift's current times, "08:00 - 16:00". */
    shiftTime: string
    /** The times the employee asked for. */
    requestedTime: string
    note: string
    /** ISO time; the component formats it. */
    sentAt: string
}

export interface PendingSwapRow {
    uuid: string
    /** The shift's owner, who asked. */
    employeeName: string
    /** The colleague who would take the shift. */
    colleagueName: string
    shiftName: string
    shiftDate: string
    shiftTime: string
    note: string
    sentAt: string
}

function personName(user: any): string {
    return [user?.firstname, user?.lastname].filter(Boolean).join(' ')
}

function hourMinute(time: unknown): string {
    return typeof time === 'string' && time.length >= 5 ? time.slice(0, 5) : ''
}

function timeRange(timeIn: unknown, timeOut: unknown): string {
    const from = hourMinute(timeIn)
    const to = hourMinute(timeOut)

    return from && to ? `${from} - ${to}` : ''
}

// Same choice as the red-dot modals (en/no/sv by locale, else Danish), with Danish
// as the fallback when the viewer's own name is empty.
function shiftTypeName(shift: any, locale: string): string {
    if (!shift) return ''
    const own = ['en', 'no', 'sv'].includes(locale) ? shift[`${locale}_name`] : shift.dk_name

    return own || shift.dk_name || shift.en_name || ''
}

function shiftFields(schedule: any, locale: string) {
    return {
        shiftName: shiftTypeName(schedule?.shift, locale),
        shiftDate: schedule?.date ?? '',
        shiftTime: timeRange(schedule?.time_in, schedule?.time_out),
    }
}

/** A row of GET /user/schedule-requests/pending. */
export function mapPendingChangeTimeRequest(row: any, locale: string): PendingChangeTimeRow {
    return {
        uuid: row?.uuid ?? '',
        employeeName: personName(row?.employee),
        ...shiftFields(row?.schedule, locale),
        requestedTime: timeRange(row?.time_in, row?.time_out),
        note: row?.note ?? '',
        sentAt: row?.created_at ?? '',
    }
}

/** A row of GET /user/shift-swap-requests/pending. */
export function mapPendingSwapRequest(row: any, locale: string): PendingSwapRow {
    return {
        uuid: row?.uuid ?? '',
        employeeName: personName(row?.employee),
        colleagueName: personName(row?.recipient),
        ...shiftFields(row?.schedule, locale),
        note: row?.note ?? '',
        sentAt: row?.created_at ?? '',
    }
}
