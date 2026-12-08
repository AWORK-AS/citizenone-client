/**
 * Roadmap #190: the calendar for a period as PDF, Excel or a calendar file.
 * Pure helpers for the export window (components/modules/user/my-calendar/
 * modal-export.vue): the period it opens on, its limits, and what it sends.
 * The limits are the backend's (MyCalendarExportService).
 */

export const EXPORT_FORMATS = ['pdf', 'xlsx', 'ics'] as const
export type ExportFormat = typeof EXPORT_FORMATS[number]

export const MAX_DAYS = 366
export const MAX_DAYS_PDF = 93

export type ExportPeriod = { start_date: string, end_date: string }

const pad = (n: number) => String(n).padStart(2, '0')
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** '2026-12-8' (moment's 'Y-M-D', what the calendar keeps) or '2026-12-08…' → '2026-12-08'; '' when not a date. */
export function normalizeDate(value?: string | null): string {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(value ?? '').trim())
    return m ? `${m[1]}-${pad(Number(m[2]))}-${pad(Number(m[3]))}` : ''
}

function parse(value: string): Date {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y, m - 1, d)
}

function monthOf(day: Date): ExportPeriod {
    return { start_date: iso(new Date(day.getFullYear(), day.getMonth(), 1)), end_date: iso(new Date(day.getFullYear(), day.getMonth() + 1, 0)) }
}

/**
 * The period the window opens on: what is on screen.
 * - week view: that week;
 * - month (and day) view: the month shown. The calendar asks for the whole
 *   grid (Monday before the 1st to Sunday after the last), so the month is
 *   the one in the middle of that range, or the year/month the view reports
 *   (month 0-11, as the calendar keeps it);
 * - nothing known: this month.
 */
export function defaultExportPeriod(input: {
    view?: string,
    selectedDate?: { start_date?: string, end_date?: string } | null,
    year?: string | number | null,
    month?: string | number | null,
    today?: Date,
}): ExportPeriod {
    const today = input.today ?? new Date()
    const start = normalizeDate(input.selectedDate?.start_date)
    const end = normalizeDate(input.selectedDate?.end_date)

    if (input.view === 'week' && start && end) return { start_date: start, end_date: end }

    if (input.year !== undefined && input.year !== null && input.year !== '' && input.month !== undefined && input.month !== null && input.month !== '') {
        return monthOf(new Date(Number(input.year), Number(input.month), 1))
    }

    if (start && end) {
        const middle = new Date((parse(start).getTime() + parse(end).getTime()) / 2)
        return monthOf(middle)
    }

    return monthOf(today)
}

/** Days in the period, both ends counted; 0 when it is not a valid period. */
export function periodDays(period: Partial<ExportPeriod>): number {
    const start = normalizeDate(period.start_date)
    const end = normalizeDate(period.end_date)
    if (!start || !end || end < start) return 0
    return Math.round((parse(end).getTime() - parse(start).getTime()) / 86400000) + 1
}

export function maxDaysFor(format: ExportFormat | string): number {
    return format === 'pdf' ? MAX_DAYS_PDF : MAX_DAYS
}

/** Why the period can't be exported (an i18n key), or '' when it can. */
export function periodError(period: Partial<ExportPeriod>, format: ExportFormat | string): string {
    const start = normalizeDate(period.start_date)
    const end = normalizeDate(period.end_date)
    if (!start || !end) return 'calendar.export.periodRequired'
    if (end < start) return 'calendar.export.endBeforeStart'
    if (periodDays({ start_date: start, end_date: end }) > maxDaysFor(format)) {
        return format === 'pdf' ? 'calendar.export.tooLongPdf' : 'calendar.export.tooLong'
    }
    return ''
}

/**
 * The request: the calendar list's own filter params (as the page sends them
 * to /user/my-calendars), with the period, format and the description box.
 */
export function exportParams(
    filters: Record<string, unknown> | null | undefined,
    form: { start_date: string, end_date: string, format: ExportFormat | string, include_description?: boolean },
): Record<string, unknown> {
    const params: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(filters ?? {})) {
        // The list's date is the screen's; the export sends its own period.
        if (key === 'date' || value === undefined || value === null || value === '') continue
        params[key] = value
    }
    params.start_date = normalizeDate(form.start_date)
    params.end_date = normalizeDate(form.end_date)
    params.format = form.format
    params.include_description = form.include_description ? 1 : 0
    return params
}

// What the backend reads as "all departments" (App\Support\DepartmentScope::isAllToken).
const ALL_DEPARTMENT_TOKENS = ['all-departments', 'alle afdelinger', 'all departments', 'alle avdelinger', 'alla avdelningar', 'undefined', 'null', '']

/**
 * Whether the department switcher is on "all departments": then the department
 * does not narrow the calendar, and the export window shows no chip for it.
 */
export function isAllDepartments(name?: string | null, department?: { uuid?: string, name?: string } | null): boolean {
    if (department?.uuid === 'all-departments') return true
    return ALL_DEPARTMENT_TOKENS.includes(String(name ?? department?.name ?? '').trim().toLowerCase())
}

/** The file name when the server's Content-Disposition can't be read. */
export function fallbackFileName(period: ExportPeriod, format: ExportFormat | string): string {
    return `kalender-${normalizeDate(period.start_date)}-${normalizeDate(period.end_date)}.${format}`
}

/** The file name from a Content-Disposition header ('' when there is none). */
export function fileNameFromDisposition(disposition?: string | null): string {
    if (!disposition) return ''
    const encoded = disposition.match(/filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/i)
    if (encoded?.[1]) {
        try {
            return decodeURIComponent(encoded[1].trim().replace(/^"|"$/g, ''))
        } catch {
            // Fall through to the plain name.
        }
    }
    const plain = disposition.match(/filename\s*=\s*"([^"]+)"/i) || disposition.match(/filename\s*=\s*([^;]+)/i)
    return plain?.[1]?.trim() || ''
}
