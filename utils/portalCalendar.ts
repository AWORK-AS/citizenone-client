/**
 * Roadmap #379: the read-only calendar in the citizen portal (Citizen Access)
 * and the patient portal. Pure helpers for the date range a view asks the
 * server for; the page is components/modules/portal/calendar/view.vue.
 *
 * Weeks start on Monday, as in the staff calendar.
 */

export type PortalCalendarView = 'default' | 'week' | 'month'

export type DateRange = { start_date: string, end_date: string }

const pad = (value: number) => String(value).padStart(2, '0')

/** A local date as 'YYYY-MM-DD'. */
export function isoDate(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function addDays(date: Date, days: number): Date {
    const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    copy.setDate(copy.getDate() + days)
    return copy
}

/** Monday of the week the date is in. */
export function startOfIsoWeek(date: Date): Date {
    const weekday = (date.getDay() + 6) % 7
    return addDays(date, -weekday)
}

/** Sunday of the week the date is in. */
export function endOfIsoWeek(date: Date): Date {
    return addDays(startOfIsoWeek(date), 6)
}

/**
 * The month grid for a month (0-based, as in Date): from the Monday on or
 * before the 1st to the Sunday on or after the last day.
 */
export function rangeForMonth(year: number, month: number): DateRange {
    const first = new Date(year, month, 1)
    const last = new Date(year, month + 1, 0)

    return { start_date: isoDate(startOfIsoWeek(first)), end_date: isoDate(endOfIsoWeek(last)) }
}

/** The range a view shows when it is opened on a given day. */
export function rangeForView(view: PortalCalendarView | string, today: Date = new Date()): DateRange {
    if (view === 'week') {
        return { start_date: isoDate(startOfIsoWeek(today)), end_date: isoDate(endOfIsoWeek(today)) }
    }

    if (view === 'month') {
        return rangeForMonth(today.getFullYear(), today.getMonth())
    }

    // The day view's own month picker fetches the whole month it shows.
    return { start_date: isoDate(today), end_date: isoDate(today) }
}

/** A cancelled appointment stays in the calendar, marked, so the citizen knows. */
export function isCancelledEvent(event: any): boolean {
    return event?.completion_status === 'cancelled'
}

/** Only a real link on an online meeting is offered to join. */
export function meetingLink(event: any): string | null {
    const url = event?.is_online_meeting ? String(event?.meeting_url ?? '') : ''
    return /^https?:\/\//i.test(url) ? url : null
}
