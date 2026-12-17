/**
 * Pure helpers for the overview on a citizen's Indsatstimer. Free of Vue and
 * auto-imports so they can be tested with
 * `node --test tests/unit/careHoursOverview.test.mjs`.
 */

export type HoursByType = { uuid: string | null, name: string | null, is_transportation: boolean, hours: number }

export type HoursShare = { key: string, label: string, hours: number, percent: number, width: number }

/**
 * The split as bars, most hours first. `width` is against the largest type, so
 * the bars compare; `percent` is of the whole, in whole numbers that add up to
 * 100 (the largest remainders are rounded up).
 */
export function hoursShares(types: HoursByType[], withoutTypeLabel: string, transportLabel: string): HoursShare[] {
    const rows = (types ?? []).filter((type) => type.hours > 0).sort((a, b) => b.hours - a.hours)
    const total = rows.reduce((sum, type) => sum + type.hours, 0)
    if (!total) return []

    const exact = rows.map((type) => (type.hours / total) * 100)
    const percent = exact.map(Math.floor)
    const missing = 100 - percent.reduce((sum, value) => sum + value, 0)
    exact.map((value, index) => ({ index, rest: value - Math.floor(value) }))
        .sort((a, b) => b.rest - a.rest)
        .slice(0, missing)
        .forEach(({ index }) => { percent[index] = (percent[index] ?? 0) + 1 })

    return rows.map((type, index) => ({
        key: type.uuid ?? (type.is_transportation ? 'transport' : 'none'),
        label: type.name || (type.is_transportation ? transportLabel : withoutTypeLabel),
        hours: type.hours,
        percent: percent[index] ?? 0,
        width: (type.hours / rows[0]!.hours) * 100,
    }))
}
