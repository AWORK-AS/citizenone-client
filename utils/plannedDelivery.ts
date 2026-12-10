/**
 * Planned medicine deliveries (Roadmap #624): helpers shared by the new-delivery
 * form and the overview/adjust modal. Kept free of Vue so they can be unit tested.
 */

export const plannedDeliveryPurposes = ['weekend_leave', 'public_holiday', 'holiday', 'hospital_stay', 'other'] as const

export type PlannedDeliveryPurpose = typeof plannedDeliveryPurposes[number]

function toIsoDate(date: Date): string {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
}

/**
 * The most common case pre-filled: the coming weekend, Friday to Sunday. On a
 * Friday, Saturday or Sunday it starts today.
 */
export function defaultWeekendPeriod(today: Date): { start: string, end: string } {
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const day = start.getDay() // 0 = Sunday ... 6 = Saturday
    if (day >= 1 && day <= 4) {
        start.setDate(start.getDate() + (5 - day))
    }
    const end = new Date(start)
    const daysToSunday = (7 - end.getDay()) % 7
    end.setDate(end.getDate() + daysToSunday)
    return { start: toIsoDate(start), end: toIsoDate(end) }
}

export type PlannedDeliveryPhase = 'upcoming' | 'active' | 'ended'

export function plannedDeliveryPhase(delivery: { period_start: string, period_end: string }, todayIso: string): PlannedDeliveryPhase {
    if (delivery.period_start > todayIso) return 'upcoming'
    if (delivery.period_end < todayIso) return 'ended'
    return 'active'
}

/** Active first, then upcoming (soonest first), then ended (most recent first). */
export function sortPlannedDeliveries<T extends { period_start: string, period_end: string }>(deliveries: T[], todayIso: string): T[] {
    const rank: Record<PlannedDeliveryPhase, number> = { active: 0, upcoming: 1, ended: 2 }
    return [...deliveries].sort((a, b) => {
        const pa = plannedDeliveryPhase(a, todayIso)
        const pb = plannedDeliveryPhase(b, todayIso)
        if (pa !== pb) return rank[pa] - rank[pb]
        if (pa === 'upcoming') return a.period_start.localeCompare(b.period_start)
        return b.period_start.localeCompare(a.period_start)
    })
}

/**
 * The fields an adjustment form actually changed, so an unchanged field is
 * not sent (and the audit log only records real changes).
 */
export function plannedDeliveryAdjustmentPayload(
    original: { recipient?: string | null, purpose?: string | null, period_end: string, returned_amount?: number | null },
    form: { recipient: string, purpose: string | null, periodEnd: string, returnedAmount: string | number, comment: string },
): Record<string, any> {
    const payload: Record<string, any> = {}
    const recipient = form.recipient.trim() || null
    if (recipient !== (original.recipient ?? null)) payload.recipient = recipient
    const purpose = form.purpose || null
    if (purpose !== (original.purpose ?? null)) payload.purpose = purpose
    if (form.periodEnd && form.periodEnd !== original.period_end) payload.period_end = form.periodEnd
    const returned = form.returnedAmount === '' ? 0 : Number(form.returnedAmount)
    if (returned !== Number(original.returned_amount ?? 0)) payload.returned_amount = returned
    if (Object.keys(payload).length && form.comment.trim()) payload.comment = form.comment.trim()
    return payload
}
