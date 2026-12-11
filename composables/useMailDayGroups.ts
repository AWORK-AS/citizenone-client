/**
 * Splits a date-sorted mail list into the day groups a mail program shows:
 * today, yesterday, earlier this week, earlier. Empty groups are left out.
 */
export type MailDayGroup<T> = { key: 'today' | 'yesterday' | 'thisWeek' | 'older'; items: T[] }

export function groupMailsByDay<T>(mails: T[], dateOf: (mail: T) => string | null | undefined): MailDayGroup<T>[] {
    const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    const today = startOf(new Date())
    const day = 24 * 60 * 60 * 1000
    // Monday starts the week, as in Denmark.
    const weekStart = today - ((new Date().getDay() + 6) % 7) * day

    const groups: Record<MailDayGroup<T>['key'], T[]> = { today: [], yesterday: [], thisWeek: [], older: [] }
    for (const mail of mails) {
        const raw = dateOf(mail)
        const time = raw ? new Date(raw).getTime() : NaN
        const start = Number.isNaN(time) ? NaN : startOf(new Date(time))
        if (start >= today) groups.today.push(mail)
        else if (start >= today - day) groups.yesterday.push(mail)
        else if (start >= weekStart) groups.thisWeek.push(mail)
        else groups.older.push(mail)
    }

    return (['today', 'yesterday', 'thisWeek', 'older'] as const)
        .filter((key) => groups[key].length > 0)
        .map((key) => ({ key, items: groups[key] }))
}
