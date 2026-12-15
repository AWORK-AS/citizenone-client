/**
 * Roadmap #507: when a dose was registered (given, delivered or a deviation),
 * so the medicine page shows it next to the planned time. The time comes from
 * the dose's history row (`logged_time`, already sent with each dose); nothing
 * here saves or changes anything.
 */

const REGISTERED_STATUSES = ['given', 'delivered', 'deviated']

/** "08:14" when the dose was registered with a time, otherwise null. */
export function registeredDoseTime(dosage: { status?: string | null, logged_time?: string | null } | null | undefined): string | null {
    if (!dosage || !REGISTERED_STATUSES.includes(dosage.status ?? '')) return null
    const match = /^(\d{1,2}):(\d{2})/.exec(String(dosage.logged_time ?? '').trim())
    if (!match) return null
    const hours = Number(match[1])
    const minutes = Number(match[2])
    if (hours > 23 || minutes > 59) return null
    return `${String(hours).padStart(2, '0')}:${match[2]}`
}

/** The text key for a registered dose with its time, by status. */
export function registeredDoseLabelKey(status: string | null | undefined): string | null {
    if (status === 'given') return 'citizens.medicineJournals.page.slotGivenAt'
    if (status === 'delivered') return 'citizens.medicineJournals.page.slotDeliveredAt'
    if (status === 'deviated') return 'citizens.medicineJournals.page.slotDeviationAt'
    return null
}
