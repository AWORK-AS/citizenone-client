// What a dental clinic needs to see about a patient at a glance: journal
// number, who pays and the risk profile. Shared by the patient header (every
// patient tab) and the strip on the tooth chart, so both say the same thing
// (Roadmap #643).

export interface DentalProfileLike {
    patient_number?: string | null
    sygesikring_group?: string | null
    is_member_of_sygeforsikring_danmark?: boolean | number | string | null
    danmark_group?: string | null
    municipal_subsidy?: string | null
    risk_profile?: string | null
}

export const RISK_COLORS: Record<string, string> = {
    green: '#16a34a',
    yellow: '#eab308',
    red: '#dc2626',
}

const SYGESIKRING_KEYS: Record<string, string> = {
    group_1: 'group1', group_2: 'group2', group_4: 'group4', but: 'but', foreign_insurance: 'foreignInsurance', other: 'other',
}

const DANMARK_KEYS: Record<string, string> = {
    basis: 'basis', group_1: 'group1', group_2: 'group2', group_5: 'group5',
}

// The stored values are snake_case; the translation keys are not.
export function sygesikringKey(value: string): string {
    return SYGESIKRING_KEYS[value] || 'other'
}

export function danmarkKey(value: string): string {
    return DANMARK_KEYS[value] || 'basis'
}

export function dentalRiskColor(profile: DentalProfileLike | null | undefined): string {
    return RISK_COLORS[profile?.risk_profile ?? ''] || '#d1d5db'
}

function isTrue(value: unknown): boolean {
    return value === true || value === 1 || value === '1' || value === 'true'
}

/**
 * Who carries the bill is the first thing asked at the chair, so the insurance
 * details are collapsed into one line rather than three fields. Empty when
 * nothing is on file.
 */
export function payerSummary(profile: DentalProfileLike | null | undefined, t: (key: string) => string): string {
    if (!profile) return ''

    const parts: string[] = []

    if (profile.sygesikring_group) {
        parts.push(t(`citizens.form.dental.sygesikringGroup.${sygesikringKey(profile.sygesikring_group)}`))
    }

    if (isTrue(profile.is_member_of_sygeforsikring_danmark)) {
        const group = profile.danmark_group
            ? ` ${t(`citizens.form.dental.danmarkGroup.${danmarkKey(profile.danmark_group)}`)}`
            : ''

        parts.push(`"danmark"${group}`)
    }

    if (profile.municipal_subsidy) {
        parts.push(t('citizens.form.dental.municipalSubsidy'))
    }

    return parts.join(' · ')
}

/** Whether there is anything worth showing in the header at all. */
export function hasDentalFacts(profile: DentalProfileLike | null | undefined): boolean {
    if (!profile) return false

    return !!(profile.patient_number || profile.risk_profile || profile.sygesikring_group
        || isTrue(profile.is_member_of_sygeforsikring_danmark) || profile.municipal_subsidy)
}
