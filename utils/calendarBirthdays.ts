/**
 * Roadmap #307: birthdays in the calendar, next to the holidays.
 * The backend sends them as a `birthdays` list beside the events (never as
 * events): {type: 'staff' | 'citizen', uuid, name, date: 'YYYY-MM-DD', age | null}.
 * Pure helpers for the day, week and month views.
 */

export type CalendarBirthday = {
    type: 'staff' | 'citizen'
    uuid: string
    name: string
    date: string
    age: number | null
}

const pad = (n: number) => String(n).padStart(2, '0')

/** '2026-12-8', a Date or a moment → '2026-12-08' ('' when not a day). */
export function dayKey(value: unknown): string {
    if (value && typeof (value as any).format === 'function') return (value as any).format('YYYY-MM-DD')
    if (value instanceof Date) return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(value ?? ''))
    return m ? `${m[1]}-${pad(Number(m[2]))}-${pad(Number(m[3]))}` : ''
}

/** The response's birthdays, or none (a backend before #307, or no data yet). */
export function birthdaysOf(response: any): CalendarBirthday[] {
    return Array.isArray(response?.birthdays) ? response.birthdays : []
}

/** The birthdays on one day. */
export function birthdaysOn(birthdays: CalendarBirthday[] | null | undefined, day: unknown): CalendarBirthday[] {
    const key = dayKey(day)
    return key ? (birthdays ?? []).filter((birthday) => birthday.date === key) : []
}

/** Birthdays by day, for the month grid: { '2026-12-10': [...] }. */
export function birthdaysByDay(birthdays: CalendarBirthday[] | null | undefined): Record<string, CalendarBirthday[]> {
    const days: Record<string, CalendarBirthday[]> = {}
    for (const birthday of birthdays ?? []) {
        (days[birthday.date] ??= []).push(birthday)
    }
    return days
}

/** Where a click goes: the citizen or the employee. */
export function birthdayLink(birthday: CalendarBirthday): string {
    return birthday.type === 'citizen' ? `/citizens/${birthday.uuid}/view-edit` : `/employees/${birthday.uuid}/view-details`
}

/** The key the personal "Fødselsdage" switch is remembered under, per user. */
export function showBirthdaysKey(userUuid?: string | null): string {
    return `calendar_show_birthdays_${userUuid || 'me'}`
}

/** On unless the user switched it off on this device. */
export function readShowBirthdays(storage: Pick<Storage, 'getItem'> | null | undefined, userUuid?: string | null): boolean {
    try {
        return storage?.getItem(showBirthdaysKey(userUuid)) !== '0'
    } catch {
        return true
    }
}

export function writeShowBirthdays(storage: Pick<Storage, 'setItem'> | null | undefined, userUuid: string | null | undefined, show: boolean): void {
    try {
        storage?.setItem(showBirthdaysKey(userUuid), show ? '1' : '0')
    } catch {
        // Private mode: the switch just isn't remembered.
    }
}

/** The response with or without its birthdays, as the switch says. */
export function withBirthdays<T extends Record<string, any>>(response: T, show: boolean): T {
    if (show || !response || !Array.isArray(response.birthdays) || response.birthdays.length === 0) return response
    return { ...response, birthdays: [] }
}
