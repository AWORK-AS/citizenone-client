/**
 * What a dental text puts on the tooth chart when the note is saved: the text
 * carries the status ("filling"), the person inserting it the tooth and the
 * surfaces (see composables/journalToothFields).
 */
import { SURFACE_LETTERS } from './journalToothFields.ts'

/** Kept in sync with CitizenToothStatus::STATUSES on the backend. */
export const TOOTH_STATUSES = [
    'healthy', 'caries', 'filling', 'crown', 'bridge', 'root_canal', 'implant', 'veneer',
    'sealant', 'fracture', 'extracted', 'missing', 'planned', 'observation', 'not_erupted',
]

/** Work done on a tooth, as opposed to something seen on it. Kept in sync with CitizenToothStatus::TREATMENTS. */
export const TOOTH_TREATMENTS = ['filling', 'crown', 'bridge', 'root_canal', 'implant', 'veneer', 'sealant', 'extracted']

export interface ToothFinding {
    tooth_uuid: string
    fdi_number: number
    status: string
    surfaces: string[]
}

/** One finding per tooth, with "MO" as its surfaces. No letters means the whole tooth. */
export function findingsFor(teeth: any[], code: string, status: string): ToothFinding[] {
    const surfaces = SURFACE_LETTERS.filter(({ letter }) => code.includes(letter)).map(({ surface }) => surface)
    return teeth.map((tooth) => ({ tooth_uuid: tooth.uuid, fdi_number: tooth.fdi_number, status, surfaces }))
}

export function surfaceLetters(surfaces: string[]): string {
    return SURFACE_LETTERS.filter(({ surface }) => surfaces.includes(surface)).map(({ letter }) => letter).join('')
}

/**
 * What stands on the chart now and goes away with these findings. A tooth has
 * either surfaces or a status for the whole of it, so the one clears the other,
 * the same rule as on the chart itself.
 */
export function replacedOnChart(recorded: any[], findings: ToothFinding[]): { fdi_number: number; status: string; surface: string }[] {
    return findings.flatMap((finding) => recorded
        .filter((row) => row.tooth_uuid === finding.tooth_uuid)
        .filter((row) => finding.surfaces.length === 0 || row.surface === 'whole' || finding.surfaces.includes(row.surface))
        .filter((row) => !(row.status === finding.status && (row.surface === 'whole' ? finding.surfaces.length === 0 : finding.surfaces.includes(row.surface))))
        .map((row) => ({ fdi_number: finding.fdi_number, status: row.status, surface: row.surface })))
}
