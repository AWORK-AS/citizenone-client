/**
 * Roadmap #271: posting a shift as an open shift ("ledig vagt") when its
 * employee is taken off it - removed with a reason, deleted, changed to sick
 * or vacation, or covered by an approved leave request.
 */
export type ReleaseAudienceType = 'none' | 'everyone' | 'job_title' | 'employee'

export interface ReleaseAudience {
    audience_type: ReleaseAudienceType
    job_title_uuid: string[]
    job_specialty_uuid: string[]
    user_uuid: string | null
}

/** What the server did: posted it, took it back, or could not (a colleague has it). */
export type ReleaseResult = 'released' | 'withdrawn' | 'taken' | null

/** Sick or vacation: the types that take an employee off the shift. */
export const TAKEN_OFF_TYPES = ['sick-leave', 'vacation-leave']

/**
 * Whether an edit takes the employee off the shift: from a normal shift to
 * sick or vacation, or ticking "sovende sygdom".
 */
export function isTakingOff(fromSystemName: string | null | undefined, toSystemName: string | null | undefined, wasSleepingSick = false, isSleepingSick = false): boolean {
    const wasOff = TAKEN_OFF_TYPES.includes(fromSystemName ?? '') || wasSleepingSick
    const isOff = TAKEN_OFF_TYPES.includes(toSystemName ?? '') || isSleepingSick
    return !wasOff && isOff
}

/** The release result from a server response (`{ release: { result } }`). */
export function releaseResultOf(response: any): ReleaseResult {
    return response?.release?.result ?? response?.data?.release?.result ?? null
}
