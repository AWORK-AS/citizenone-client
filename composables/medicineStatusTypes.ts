// Roadmap #317: which status types a dose dialog offers.
//
// A company switches status types off under the medicine form settings
// (FormFieldConfig citizen_medicine_history / status_types, read from
// GET /user/form-field-configs). The rules, the same as the backend's
// App\Support\Medicine\MedicineStatusTypes and mirrored by the app:
//
// - Given is always offered (the settings page can't switch it off).
// - Settings that failed to load (null), or a type missing from them, count
//   as on, so a failed request never blocks logging a dose.
// - While the settings are still loading, only Given (plus an entry's own
//   type) is offered, so a switched-off type never flashes up in a dialog
//   (see effectiveStatusTypeFields).
// - A new dose only offers the types that are on.
// - An existing entry also offers its own type, even if it has since been
//   switched off, so a care worker can correct an old Deviated entry.
//
// Every dose dialog reads the settings through useMedicineStatusTypes()
// (composables/useMedicineStatusTypes.ts), which applies these rules.
//
// Kept dependency-free (no vue / Nuxt auto-imports), like
// composables/medicineSelfAdministration.ts, so tests/unit/*.test.mjs can
// import this .ts file directly under `node --test`.

export type MedicineStatusType = 'given' | 'delivered' | 'deviated'

export type StatusTypeFields = Record<string, boolean> | null | undefined

export const MEDICINE_STATUS_TYPES: readonly MedicineStatusType[] = ['given', 'delivered', 'deviated']

/** The settings a dialog uses while the real ones are still loading: only Given is on. */
export const PENDING_STATUS_TYPE_FIELDS: Readonly<Record<string, boolean>> = Object.freeze({
    delivered: false,
    deviated: false,
})

/**
 * The settings to apply: the pending ones (only Given) until the request has
 * finished, then what it returned (null after a failed request = every type on).
 */
export function effectiveStatusTypeFields(loaded: boolean, fields: StatusTypeFields): StatusTypeFields {
    return loaded ? fields : PENDING_STATUS_TYPE_FIELDS
}

/** Whether a new dose may use this type. */
export function isStatusTypeEnabled(fields: StatusTypeFields, type: string): boolean {
    if (type === 'given') return true
    return fields?.[type] !== false
}

/**
 * The types to offer, in the standard order. Pass the entry's own type
 * (or a list of them) when editing something already logged.
 */
export function offeredStatusTypes(
    fields: StatusTypeFields,
    currentType?: string | null | Array<string | null | undefined>,
): MedicineStatusType[] {
    const own = Array.isArray(currentType) ? currentType : [currentType]
    return MEDICINE_STATUS_TYPES.filter((type) => isStatusTypeEnabled(fields, type) || own.includes(type))
}

/**
 * A dialog's own type options (label, icon, ...) narrowed to the offered
 * types, keeping the dialog's order.
 */
export function statusTypeOptions<T extends { value: string }>(
    fields: StatusTypeFields,
    options: readonly T[],
    currentType?: string | null | Array<string | null | undefined>,
): T[] {
    const offered: string[] = offeredStatusTypes(fields, currentType)
    return options.filter((option) => offered.includes(option.value))
}

/**
 * The type a choice should hold once the settings and/or the day's history
 * are in (history form, Roadmap #317 tickets 12-13). Safe to run after each
 * arrival, in either order:
 * - a type that is switched off is cleared, unless it is the entry's (or the
 *   logged row's) own type;
 * - an empty type gets the default for a new dose (pass '' for none, for
 *   example while the settings are still loading or when editing).
 * Anything else is returned unchanged (a type the user picked, or a null that
 * marks a row as not logged yet).
 */
export function settledDoseType<V extends string | null | undefined>(
    type: V,
    ownType: string | null | undefined,
    fields: StatusTypeFields,
    defaultType: string,
): V | string {
    const switchedOff = !!type && type !== ownType && !isStatusTypeEnabled(fields, type as string)
    const current = switchedOff ? '' : type
    return !current && defaultType ? defaultType : current
}
