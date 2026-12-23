/**
 * Roadmap #490: reminders in the calendar.
 * The backend sends my reminders for the period, repeats already expanded
 * (GET /user/reminders/calendar/occurrences), one item per occurrence:
 * {reminder_uuid, title, due_date_time 'YYYY-MM-DD HH:mm:ss', date, time,
 *  is_hourly, times_that_day, can_toggle, is_done, is_overdue, ...}.
 * They ride along on the events response as `reminders` and
 * `overdue_reminders`, like the birthdays (#307). Pure helpers for the views.
 */
const pad2 = (n: number) => String(n).padStart(2, '0')

/** '2026-12-8', a Date or a moment → '2026-12-08' ('' when not a day). Same as calendarBirthdays dayKey. */
export function reminderDayKey(value: unknown): string {
    if (value && typeof (value as any).format === 'function') return (value as any).format('YYYY-MM-DD')
    if (value instanceof Date) return `${value.getFullYear()}-${pad2(value.getMonth() + 1)}-${pad2(value.getDate())}`
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(value ?? ''))
    return m ? `${m[1]}-${pad2(Number(m[2]))}-${pad2(Number(m[3]))}` : ''
}

export type CalendarReminder = {
    reminder_uuid: string
    title: string
    notes?: string | null
    repeat?: string | null
    repeat_frequency?: string | null
    repeat_interval?: number | null
    due_date_time: string
    date: string
    time: string
    is_hourly: boolean
    times_that_day: number
    can_toggle: boolean
    is_done: boolean
    is_overdue: boolean
    is_creator?: boolean
    // Overdue list only: how many earlier days of this reminder are undone (this is the latest).
    missed_count?: number
    citizen?: { uuid: string | null, name: string | null, is_hidden: boolean } | null
}

/** The longest period the backend lists in one go. */
export const REMINDER_CALENDAR_MAX_DAYS = 366

/** The query for a period ('2026-12-1' or '2026-12-01'); null when there is no period. */
export function reminderCalendarQuery(range: { start_date?: string, end_date?: string } | null | undefined, today: string): Record<string, string | number> | null {
    const start = reminderDayKey(range?.start_date)
    const end = reminderDayKey(range?.end_date)
    if (!start || !end || end < start) return null
    return {
        start_date: start,
        end_date: end,
        // The overdue ones only matter when today is on screen.
        include_overdue: start <= today && today <= end ? 1 : 0,
    }
}

/** The response's reminders, or none (no data yet, or the switch is off). */
export function remindersOf(response: any): CalendarReminder[] {
    return Array.isArray(response?.reminders) ? response.reminders : []
}

/** The overdue ones from before today (one per reminder) - today's own show on today, in red. */
export function overdueBefore(response: any, today: string): CalendarReminder[] {
    const list: CalendarReminder[] = Array.isArray(response?.overdue_reminders) ? response.overdue_reminders : []
    return list.filter((item) => item.is_overdue && !item.is_done && item.date < today)
}

/** The reminders on one day, by time. */
export function remindersOn(reminders: CalendarReminder[] | null | undefined, day: unknown): CalendarReminder[] {
    const key = reminderDayKey(day)
    return key ? (reminders ?? []).filter((item) => item.date === key) : []
}

/** Reminders by day, for the month grid: { '2026-12-10': [...] }. */
export function remindersByDay(reminders: CalendarReminder[] | null | undefined): Record<string, CalendarReminder[]> {
    const days: Record<string, CalendarReminder[]> = {}
    for (const item of reminders ?? []) {
        (days[item.date] ??= []).push(item)
    }
    return days
}

/** One occurrence, wherever it is listed: the reminder and its time. */
export function occurrenceKey(item: Pick<CalendarReminder, 'reminder_uuid' | 'due_date_time'>): string {
    return `${item.reminder_uuid}@${item.due_date_time}`
}

/**
 * The response with one occurrence ticked or unticked, in the period and in
 * the overdue list alike, so the screen follows the click straight away.
 */
export function withToggled<T extends Record<string, any>>(response: T, item: CalendarReminder, done: boolean, now: string): T {
    if (!response) return response
    const key = occurrenceKey(item)
    const flip = (list: any) => Array.isArray(list)
        ? list.map((other: CalendarReminder) => occurrenceKey(other) === key
            ? { ...other, is_done: done, is_overdue: !done && !other.is_hourly && other.due_date_time < now }
            : other)
        : list
    return { ...response, reminders: flip(response.reminders), overdue_reminders: flip(response.overdue_reminders) }
}

/** The body for the existing toggle: silent, so no "completed" email or push goes. */
export function toggleBody(item: CalendarReminder): { reminder_uuid: string, due_date_time: string, silent: boolean } {
    return { reminder_uuid: item.reminder_uuid, due_date_time: item.due_date_time, silent: true }
}

/** The date and time a new reminder from an empty day starts at: that day at 09:00, or the next whole hour today. */
export function presetReminderTime(day: string, now: Date = new Date()): string {
    const key = reminderDayKey(day)
    if (!key) return ''
    const pad = (n: number) => String(n).padStart(2, '0')
    const today = reminderDayKey(now)
    if (key === today && now.getHours() >= 9) {
        const hour = Math.min(now.getHours() + 1, 23)
        return `${key} ${pad(hour)}:00`
    }
    return `${key} 09:00`
}

/** The key the personal "Vis påmindelser" switch is remembered under, per user. */
export function showRemindersKey(userUuid?: string | null): string {
    return `calendar_show_reminders_${userUuid || 'me'}`
}

/** On unless the user switched it off on this device. */
export function readShowReminders(storage: Pick<Storage, 'getItem'> | null | undefined, userUuid?: string | null): boolean {
    try {
        return storage?.getItem(showRemindersKey(userUuid)) !== '0'
    } catch {
        return true
    }
}

export function writeShowReminders(storage: Pick<Storage, 'setItem'> | null | undefined, userUuid: string | null | undefined, show: boolean): void {
    try {
        storage?.setItem(showRemindersKey(userUuid), show ? '1' : '0')
    } catch {
        // Private mode: the switch just isn't remembered.
    }
}

/** What the page provides to every reminder chip (provide/inject), so the views need no new events. */
export type CalendarReminderActions = {
    toggle: (item: CalendarReminder) => void
    open: (item: CalendarReminder) => void
    isBusy: (item: CalendarReminder) => boolean
}

export const CALENDAR_REMINDER_ACTIONS = 'calendarReminderActions'
