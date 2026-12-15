/**
 * Roadmap #507: exporting given medicine to xlsx/csv. The pure parts of the
 * export window, kept apart so they can be tested without Nuxt. No imports:
 * dates are plain YYYY-MM-DD strings, compared as UTC days.
 */
export type GivenMedicineFormat = 'xlsx' | 'csv'

// Must match GivenMedicineExportRequest::MAX_DAYS on the server.
export const MAX_DAYS = 366

const DATE = /^\d{4}-\d{2}-\d{2}$/

function toDay(value: string): number | null {
    if (!DATE.test(value)) return null
    const time = Date.parse(`${value}T00:00:00Z`)
    if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) return null
    return time / 86400000
}

function fromDay(day: number): string {
    return new Date(day * 86400000).toISOString().slice(0, 10)
}

/** The window opens on the last 30 days, today included. */
export function defaultPeriod(today: string): { from: string, to: string } {
    const day = toDay(today)
    if (day === null) return { from: '', to: '' }
    return { from: fromDay(day - 29), to: today }
}

/** '' when the period can be exported, else the reason it cannot. */
export function periodProblem(from: string, to: string): '' | 'missing' | 'order' | 'tooLong' {
    const start = toDay(from || '')
    const end = toDay(to || '')
    if (start === null || end === null) return 'missing'
    if (end < start) return 'order'
    if (end - start + 1 > MAX_DAYS) return 'tooLong'
    return ''
}

/**
 * The query the server reads. Arrays go as "name[]" so PHP reads a list.
 * Medicines belong to one citizen, so they are only sent when that one
 * citizen is all that is chosen; otherwise every medicine is exported.
 */
export function exportParams(input: {
    format: GivenMedicineFormat, from: string, to: string,
    citizenUuids: string[], medicineUuids?: string[], includeNotRegistered: boolean,
}): Record<string, string | number | string[]> {
    const params: Record<string, string | number | string[]> = {
        format: input.format,
        from: input.from,
        to: input.to,
        'citizen_uuids[]': [...new Set(input.citizenUuids.filter(Boolean))],
        include_not_registered: input.includeNotRegistered ? 1 : 0,
    }
    const medicines = (input.medicineUuids ?? []).filter(Boolean)
    if (medicines.length > 0 && params['citizen_uuids[]'].length === 1) {
        params['medicine_uuids[]'] = [...new Set(medicines)]
    }
    return params
}
