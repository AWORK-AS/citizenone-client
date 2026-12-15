// Roadmap #443: a reminder's repeat in words, the custom-repeat form rules, and
// which occurrence of a repeating reminder is "the current one".
//
// Kept free of Vue and i18n so it runs under node --test: the callers pass `t`.

export const REPEAT_FREQUENCIES = ['hourly', 'daily', 'weekly', 'monthly', 'yearly'] as const
export type RepeatFrequency = typeof REPEAT_FREQUENCIES[number]

export const MAX_REPEAT_INTERVAL = 365

// The stored `repeat` value → its i18n key under reminders.form.repeat.*
const REPEAT_KEYS: Record<string, string> = {
    never: 'never',
    daily: 'daily',
    weekdays: 'weekdays',
    weekends: 'weekends',
    weekly: 'weekly',
    biweekly: 'biWeekly',
    monthly: 'monthly',
    every_three_months: 'everyThreeMonths',
    every_six_months: 'everySixMonths',
    yearly: 'yearly',
    custom: 'custom',
}

type Translate = (key: string, named?: Record<string, unknown>, plural?: number) => string

/** DD.MM.YYYY from a 'YYYY-MM-DD…' value; '' when there is none. */
export function formatDay(value?: string | null): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''))
    return m ? `${m[3]}.${m[2]}.${m[1]}` : ''
}

/** "15. december 2026" from a 'YYYY-MM-DD…' value, in the language of the Intl tag; '' when there is none. */
export function formatLongDay(value: string | null | undefined, intlTag: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''))
    if (!m) return ''
    // Built and shown in UTC, so the day never shifts with the browser's time zone.
    return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
        .toLocaleDateString(intlTag, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}

/** "08:00" from a 'YYYY-MM-DD HH:mm:ss' value; '' when it has no time. */
export function formatClock(value?: string | null): string {
    return /[ T](\d{2}:\d{2})/.exec(String(value ?? ''))?.[1] ?? ''
}

/** "Hver 3. dag" for a custom rule; '' when the rule is incomplete. */
export function customRuleLabel(frequency: string | null | undefined, interval: unknown, t: Translate): string {
    const n = Number(interval)
    if (!frequency || !(REPEAT_FREQUENCIES as readonly string[]).includes(frequency) || !Number.isInteger(n) || n < 1) return ''
    return t(`reminders.form.repeat.everyN.${frequency}`, { n }, n)
}

/**
 * The repeat in words: "Dagligt", "Hver 2. uge", with " · til 31.03.2027" when it
 * has an end date. A one-off reminder ("Aldrig") never has one.
 */
export function repeatLabel(reminder: any, t: Translate): string {
    const repeat = reminder?.repeat
    if (!repeat) return ''
    const base = repeat === 'custom'
        ? (customRuleLabel(reminder?.repeat_frequency, reminder?.repeat_interval, t) || t('reminders.form.repeat.custom'))
        : (REPEAT_KEYS[repeat] ? t(`reminders.form.repeat.${REPEAT_KEYS[repeat]}`) : String(repeat))
    const until = repeat !== 'never' ? formatDay(reminder?.repeat_until) : ''
    return until ? `${base} · ${t('reminders.form.repeat.until', { date: until })}` : base
}

/** "Hver 3. dag fra kl. 08:00", under the custom fields; '' until the rule is complete. */
export function repeatSummary(form: any, t: Translate): string {
    if (form?.repeat !== 'custom') return ''
    const rule = customRuleLabel(form?.repeat_frequency, form?.repeat_interval, t)
    const time = /(\d{2}:\d{2})/.exec(String(form?.date_time ?? ''))?.[1]
    if (!rule) return ''
    return time ? t('reminders.form.repeat.summary', { rule, time }) : rule
}

export type RepeatErrors = Partial<Record<'repeat_frequency' | 'repeat_interval' | 'repeat_until', string>>

/**
 * The same rules as the backend (ValidatesReminderRepeat): a custom repeat needs
 * a frequency and a whole number from 1 to 365; an end date may not be before
 * the first day. Returns i18n keys.
 */
export function repeatErrors(form: any): RepeatErrors {
    const errors: RepeatErrors = {}
    if (form?.repeat === 'custom') {
        if (!form?.repeat_frequency) errors.repeat_frequency = 'validation.thisFieldIsRequired'
        const raw = String(form?.repeat_interval ?? '').trim()
        const n = Number(raw)
        if (raw === '') errors.repeat_interval = 'validation.thisFieldIsRequired'
        else if (!/^\d+$/.test(raw) || n < 1 || n > MAX_REPEAT_INTERVAL) errors.repeat_interval = 'reminders.form.repeat.intervalInvalid'
    }
    if (form?.repeat && form.repeat !== 'never' && form?.end_repeat === 'on_date') {
        const until = String(form?.repeat_until ?? '').slice(0, 10)
        const start = String(form?.date_time ?? '').slice(0, 10)
        if (!until) errors.repeat_until = 'validation.thisFieldIsRequired'
        else if (start && until < start) errors.repeat_until = 'reminders.form.repeat.untilBeforeStart'
    }
    return errors
}

/**
 * What the form sends for the repeat. The custom rule only for "custom", the end
 * date only for a repeating reminder with "Stop: På dato"; otherwise sent empty,
 * so editing a reminder back clears them.
 */
export function repeatPayload(form: any): Record<string, unknown> {
    const repeat = form?.repeat || 'never'
    const custom = repeat === 'custom'
    return {
        repeat,
        repeat_frequency: custom ? form?.repeat_frequency || null : null,
        repeat_interval: custom ? Number(form?.repeat_interval) : null,
        repeat_until: repeat !== 'never' && form?.end_repeat === 'on_date' ? String(form?.repeat_until ?? '').slice(0, 10) || null : null,
    }
}

/**
 * The occurrence of a reminder to show as done / not done: today's (the latest
 * one that has come today, else today's first), else the latest that has come,
 * else the first. `due_dates` holds every occurrence in a recent window,
 * earliest first, so [0] is weeks back - a reminder completed then read as done
 * today.
 */
export function currentOccurrence(dueDates: any[] | null | undefined, now: Date = new Date()): any | null {
    const list = Array.isArray(dueDates) ? dueDates : []
    if (list.length === 0) return null
    const pad = (n: number) => String(n).padStart(2, '0')
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    const nowStr = `${today} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
    const day = (d: any) => String(d?.date ?? '').slice(0, 10)
    const todays = list.filter((d) => day(d) === today)
    const came = (d: any) => String(d?.date ?? '') <= nowStr
    if (todays.length) return [...todays].reverse().find(came) ?? todays[0]
    return [...list].reverse().find(came) ?? list[0]
}
