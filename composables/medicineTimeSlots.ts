/**
 * Roadmap #610: filter a citizen's medication by time of day or exact time.
 *
 * The slots follow the dose windows every company already picks doses from
 * (backend TimeIntervalSeeder: "06:00 - 10:00", "10:00 - 13:00",
 * "13:00 - 17:00", "17:00 - 22:00", "22:00 - 06:00"), so a window dose falls
 * in exactly one slot and a point-time dose in the slot that holds it. A
 * window is placed by its start; "Nat" wraps midnight.
 *
 * Pure - no Nuxt, no Vue - so it is unit-tested with node --test and copied
 * as-is to the app (utils/medicineTimeSlots.ts).
 */

export type TimeSlotKey = 'morning' | 'noon' | 'afternoon' | 'evening' | 'night'

export interface TimeSlot {
    key: TimeSlotKey
    /** Inclusive, minutes after midnight. */
    start: number
    /** Exclusive, minutes after midnight; lower than start when it wraps midnight. */
    end: number
    /** "06-10", for the banner. */
    range: string
}

const at = (h: number) => h * 60

export const TIME_SLOTS: TimeSlot[] = [
    { key: 'morning', start: at(6), end: at(10), range: '06-10' },
    { key: 'noon', start: at(10), end: at(13), range: '10-13' },
    { key: 'afternoon', start: at(13), end: at(17), range: '13-17' },
    { key: 'evening', start: at(17), end: at(22), range: '17-22' },
    { key: 'night', start: at(22), end: at(6), range: '22-06' },
]

export interface MedicineTimeFilter {
    /** A slot, or null for "Alle". */
    slot: TimeSlotKey | null
    /** One exact dose time as the data has it ("08:00" or "06:00 - 10:00"), or null. */
    exact: string | null
    /** Show PN (as-needed) medicine while a time filter is on. */
    showPn: boolean
}

export const EMPTY_TIME_FILTER: MedicineTimeFilter = { slot: null, exact: null, showPn: false }

/** "08:00", "8:00", "08:00:00" or "06:00 - 10:00" → the (start) time in minutes; null when unreadable. */
export function startMinutes(time: string | null | undefined): number | null {
    if (typeof time !== 'string') return null
    const match = time.trim().match(/^(\d{1,2}):(\d{2})/)
    if (!match) return null
    const hours = Number(match[1])
    const minutes = Number(match[2])
    if (hours > 23 || minutes > 59) return null
    return hours * 60 + minutes
}

/** "8:00:00" → "08:00", "06:00-10:00" → "06:00 - 10:00": one spelling per dose time. */
export function normalizeTime(time: string | null | undefined): string | null {
    if (typeof time !== 'string') return null
    const parts = time.split('-').map((part) => part.trim()).filter(Boolean)
    const clock = (part: string) => {
        const minutes = startMinutes(part)
        if (minutes === null) return null
        return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
    }
    const normalized = parts.map(clock)
    if (!normalized.length || normalized.some((part) => part === null)) return null
    return normalized.join(' - ')
}

function inSlot(minutes: number, slot: TimeSlot): boolean {
    return slot.start < slot.end
        ? minutes >= slot.start && minutes < slot.end
        : minutes >= slot.start || minutes < slot.end
}

/** The slot a dose time belongs to (a window by its start); null when it has no readable time. */
export function slotOf(time: string | null | undefined): TimeSlotKey | null {
    const minutes = startMinutes(time)
    if (minutes === null) return null
    return TIME_SLOTS.find((slot) => inSlot(minutes, slot))?.key ?? null
}

/** The slot "now" is in, to highlight it. */
export function currentSlot(now: Date = new Date()): TimeSlotKey {
    return slotOf(`${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`) ?? 'night'
}

export function isTimeFilterActive(filter: MedicineTimeFilter | null | undefined): boolean {
    return !!(filter && (filter.slot || filter.exact))
}

/** Whether one dose passes the filter: its exact time, else its slot. */
export function doseMatches(dose: { time?: string | null } | null | undefined, filter: MedicineTimeFilter | null | undefined): boolean {
    if (!isTimeFilterActive(filter)) return true
    if (filter!.exact) return normalizeTime(dose?.time) === normalizeTime(filter!.exact)
    return slotOf(dose?.time) === filter!.slot
}

/** The doses that pass the filter (all of them when no time filter is on). */
export function filterDosesByTime<T extends { time?: string | null }>(doses: T[] | null | undefined, filter: MedicineTimeFilter | null | undefined): T[] {
    const list = Array.isArray(doses) ? doses : []
    return isTimeFilterActive(filter) ? list.filter((dose) => doseMatches(dose, filter)) : list
}

/**
 * Whether a medicine is shown: PN only with "Vis PN" while a time filter is
 * on (it has no fixed time); any other medicine when one of its doses on the
 * given dates passes the filter.
 */
export function medicineMatches(medicine: any, filter: MedicineTimeFilter | null | undefined, dates: string[]): boolean {
    if (!isTimeFilterActive(filter)) return true
    if (medicine?.is_pn_medicine) return !!filter!.showPn
    return dates.some((date) => filterDosesByTime(medicine?.dosage_status_by_date?.[date], filter).length > 0)
}

/** The distinct dose times on the given dates, in time order, for the exact-time list. */
export function distinctDoseTimes(medicines: any[] | null | undefined, dates: string[]): string[] {
    const times = new Set<string>()
    for (const medicine of medicines ?? []) {
        if (medicine?.is_pn_medicine) continue
        for (const date of dates) {
            for (const dose of medicine?.dosage_status_by_date?.[date] ?? []) {
                const time = normalizeTime(dose?.time)
                if (time) times.add(time)
            }
        }
    }
    return [...times].sort((a, b) => (startMinutes(a)! - startMinutes(b)!) || a.localeCompare(b))
}
