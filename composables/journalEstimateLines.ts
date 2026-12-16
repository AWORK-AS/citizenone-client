/**
 * What a dental text puts on the patient's price estimate when the note is
 * saved: the text carries the service, the person inserting it the tooth. The
 * price is read from the clinic's price list by the backend.
 */
export interface TextService {
    uuid: string
    name: string
    unit_price: number | null
    is_active?: boolean
}

export interface EstimateLine {
    service_uuid: string
    name: string
    tooth_uuid: string | null
    fdi_number: number | null
}

/** One line per tooth, or one for the mouth when the text has no tooth in it. */
export function estimateLinesFor(service: TextService, teeth: any[]): EstimateLine[] {
    const places = teeth.length > 0 ? teeth : [{ uuid: null, fdi_number: null }]
    return places.map((tooth) => ({
        service_uuid: service.uuid, name: service.name, tooth_uuid: tooth.uuid, fdi_number: tooth.fdi_number,
    }))
}

/**
 * The draft the lines will be added to, or null when it becomes a new estimate.
 * Same rule as DentalPriceEstimateRepository::findOpenDraftByCitizenId: one the
 * patient has been shown is never changed. Estimates come newest first.
 */
export function openDraft(estimates: any[], today: string): any | null {
    return estimates.find((estimate) => estimate.status === 'draft' && !estimate.sent_at
        && (!estimate.valid_until || estimate.valid_until >= today)) ?? null
}

/** The numbers of the estimates that already hold this work and are still waiting for it. */
export function alreadyOnEstimate(estimates: any[], lines: EstimateLine[]): string[] {
    return estimates
        .filter((estimate) => ['draft', 'sent', 'accepted'].includes(estimate.status))
        .filter((estimate) => (estimate.lines ?? []).some((existing: any) => existing.status === 'planned'
            && lines.some((line) => line.service_uuid === existing.service_uuid && line.tooth_uuid === (existing.tooth_uuid ?? null))))
        .map((estimate) => estimate.estimate_number)
}

export interface AgreedLine extends EstimateLine {
    line_uuid: string
    estimate_number: string
}

/**
 * The work that is already agreed with the patient: a planned line on an
 * accepted estimate, one for each tooth. `taken` are lines this note marks
 * already, so a second filling does not mark the same one again.
 */
export function agreedLines(estimates: any[], lines: EstimateLine[], taken: string[] = []): AgreedLine[] {
    const planned = estimates
        .filter((estimate) => estimate.status === 'accepted')
        .flatMap((estimate) => (estimate.lines ?? [])
            .filter((line: any) => line.status === 'planned' && !taken.includes(line.uuid))
            .map((line: any) => ({ ...line, estimate_number: estimate.estimate_number })))
    return lines.flatMap((line) => {
        const match = planned.find((entry) => entry.service_uuid === line.service_uuid && (entry.tooth_uuid ?? null) === line.tooth_uuid)
        return match ? [{ ...line, line_uuid: match.uuid, estimate_number: match.estimate_number }] : []
    })
}
