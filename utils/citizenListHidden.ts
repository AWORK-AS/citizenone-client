/**
 * TKT-000254: what the citizen list hides, read from the backend's
 * `list_context`. Kept out of the page so it can be tested on its own.
 *
 * - `unfiltered_total` is only sent while a filter or search is on.
 * - `archived_matches` is only sent for a search, to those who may unarchive.
 */
export interface CitizenListContext {
    unfiltered_total?: number | null
    archived_matches?: { count?: number, citizens?: ArchivedMatch[] } | null
}

export interface ArchivedMatch {
    uuid: string
    name: string
    date_archived: string | null
    archived_by: string | null
}

/** How many citizens the filters or search keep off the list; 0 when unknown. */
export function hiddenByFilters(context: CitizenListContext | null | undefined, shown: number): number {
    const total = context?.unfiltered_total
    if (typeof total !== 'number' || !Number.isFinite(total)) return 0
    return Math.max(0, total - (Number(shown) || 0))
}

/** The archived matches the list names. */
export function archivedMatches(context: CitizenListContext | null | undefined): ArchivedMatch[] {
    const citizens = context?.archived_matches?.citizens
    return Array.isArray(citizens) ? citizens : []
}

/** Archived matches beyond the ones named, for "N more in the archive". */
export function archivedMoreCount(context: CitizenListContext | null | undefined): number {
    const count = Number(context?.archived_matches?.count ?? 0) || 0
    return Math.max(0, count - archivedMatches(context).length)
}
