/**
 * Roadmap #124: a user's own arrangement of the Daily Overview boxes - the
 * order they dragged them into and the size each one was given. Plain
 * functions, so the rules can be tested with
 * `node --test tests/unit/dailyOverviewArrangement.test.mjs`.
 *
 * Saved on the user as `daily_overview_arrangement`
 * ({ order: string[], sizes: { [key]: { w?, h? } } }); null is the default
 * arrangement below, which is the page as it looked before boxes could move.
 * Keys are the same as the show/hide filter's: a built-in flag such as
 * "showLatestJournal", or "custom:{uuid}" for an admin's custom box.
 */

export type BoxWidth = 'third' | 'half' | 'two_thirds' | 'full'
export type BoxHeight = 'auto' | 'compact' | 'tall'
export type BoxSize = { w: BoxWidth; h: BoxHeight }
export type Arrangement = {
    order?: string[]
    sizes?: Record<string, Partial<BoxSize>> | any[]
} | null | undefined

/** Mirrors DailyOverviewBoxes::ARRANGEMENT_WIDTHS / ARRANGEMENT_HEIGHTS. */
export const BOX_WIDTHS: BoxWidth[] = ['third', 'half', 'two_thirds', 'full']
export const BOX_HEIGHTS: BoxHeight[] = ['auto', 'compact', 'tall']

/** Columns each width takes on the six-column grid (large screens). */
export const WIDTH_SPANS: Record<BoxWidth, number> = { third: 2, half: 3, two_thirds: 4, full: 6 }

/** A fixed height scrolls its content; auto is as tall as the content. */
export const HEIGHT_PIXELS: Record<Exclude<BoxHeight, 'auto'>, number> = { compact: 320, tall: 640 }

/**
 * The built-in boxes in the order the page has always shown them. Custom
 * boxes come first (they are what the admin decided matters most).
 */
export const DEFAULT_ORDER = [
    'showNextShift',
    'showOnDutyToday',
    'showCitizensDailyEvents',
    'showLatestJournal',
    'showDailyMedicineOverview',
    'showReminders',
    'showCitizensFollowUpReminders',
    'showTreatments',
    'showMyDailyEvents',
    'showBulletBoard',
    'showScheduleSlots',
    'showPlansAndGoals',
]

/** The width each box had in the fixed layout: three to a row for these, two for the rest. */
const DEFAULT_WIDTHS: Record<string, BoxWidth> = {
    showTreatments: 'third',
    showMyDailyEvents: 'third',
    showBulletBoard: 'third',
}

export function defaultSize(key: string): BoxSize {
    return { w: DEFAULT_WIDTHS[key] ?? 'half', h: 'auto' }
}

function savedSizes(arrangement: Arrangement): Record<string, Partial<BoxSize>> {
    const sizes = arrangement?.sizes
    // An empty JSON object can come back from PHP as [].
    return sizes && !Array.isArray(sizes) ? sizes : {}
}

export function sizeOf(arrangement: Arrangement, key: string): BoxSize {
    const saved = savedSizes(arrangement)[key] ?? {}
    const fallback = defaultSize(key)
    return {
        w: BOX_WIDTHS.includes(saved.w as BoxWidth) ? saved.w as BoxWidth : fallback.w,
        h: BOX_HEIGHTS.includes(saved.h as BoxHeight) ? saved.h as BoxHeight : fallback.h,
    }
}

/**
 * The boxes to show, in the user's order. `visible` is already in the default
 * order; a box the user never placed (a new custom box, one they had hidden)
 * keeps its default place among its neighbours rather than dropping to the
 * end, so it shows up where they would expect it.
 */
export function orderedKeys(visible: string[], arrangement: Arrangement): string[] {
    const saved = (arrangement?.order ?? []).filter((key) => visible.includes(key))
    if (saved.length === 0) return [...visible]

    const result = [...saved]
    visible.forEach((key, index) => {
        if (result.includes(key)) return
        // After the nearest earlier box (in the default order) the user placed.
        const before = visible.slice(0, index).reverse().find((other) => result.includes(other))
        result.splice(before ? result.indexOf(before) + 1 : 0, 0, key)
    })
    return result
}

/** Moves `key` to where `target` is now - before it when moving up, after it when moving down. */
export function moveKey(keys: string[], key: string, target: string): string[] {
    const from = keys.indexOf(key)
    const to = keys.indexOf(target)
    if (from === -1 || to === -1 || from === to) return [...keys]
    const result = [...keys]
    result.splice(from, 1)
    result.splice(to, 0, key)
    return result
}

/** One step earlier (-1) or later (+1), for the keyboard buttons. */
export function shiftKey(keys: string[], key: string, step: -1 | 1): string[] {
    const from = keys.indexOf(key)
    const to = from + step
    if (from === -1 || to < 0 || to >= keys.length) return [...keys]
    return moveKey(keys, key, keys[to])
}

/** The width closest to a box dragged to `pixels` wide in a grid `gridPixels` wide. */
export function snapWidth(pixels: number, gridPixels: number): BoxWidth {
    if (gridPixels <= 0) return 'full'
    const columns = (pixels / gridPixels) * 6
    return BOX_WIDTHS.reduce((best, width) =>
        Math.abs(WIDTH_SPANS[width] - columns) < Math.abs(WIDTH_SPANS[best] - columns) ? width : best)
}

/**
 * The height closest to a box dragged to `pixels` tall. Past the tall height
 * plus a margin it lets go of the box: back to as tall as its content.
 */
export function snapHeight(pixels: number): BoxHeight {
    if (pixels > HEIGHT_PIXELS.tall + 160) return 'auto'
    return Math.abs(pixels - HEIGHT_PIXELS.compact) <= Math.abs(pixels - HEIGHT_PIXELS.tall) ? 'compact' : 'tall'
}

/**
 * What to save: the full order on screen and only the sizes that differ from
 * the default, so a later change to a default reaches users who never touched
 * that box.
 */
export function buildArrangement(keys: string[], sizes: Record<string, BoxSize>): { order: string[]; sizes: Record<string, Partial<BoxSize>> } {
    const changed: Record<string, Partial<BoxSize>> = {}
    for (const key of keys) {
        const size = sizes[key]
        if (!size) continue
        const fallback = defaultSize(key)
        const diff: Partial<BoxSize> = {}
        if (size.w !== fallback.w) diff.w = size.w
        if (size.h !== fallback.h) diff.h = size.h
        if (Object.keys(diff).length > 0) changed[key] = diff
    }
    return { order: [...keys], sizes: changed }
}
