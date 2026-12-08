// Roadmap #643: some dental patients are not billed the usual way, so the
// clinic needs to know before it invoices. Returns the warnings that apply to
// a patient, as keys under citizens.form.dental.payerWarning. An empty list
// means nothing to warn about: group 1, group 2 and anyone without a dental
// profile (every other industry).

export type PayerWarning = 'group4' | 'but' | 'foreign'

interface DentalProfileLike {
    sygesikring_group?: string | null
    is_foreign_patient?: boolean | number | string | null
}

export function payerWarnings(profile: DentalProfileLike | null | undefined): PayerWarning[] {
    if (!profile) return []

    const warnings: PayerWarning[] = []

    if (profile.sygesikring_group === 'group_4') warnings.push('group4')
    if (profile.sygesikring_group === 'but') warnings.push('but')

    // FormData round-trips can leave the flag as 1 or '1'.
    const foreign = profile.is_foreign_patient
    if (foreign === true || foreign === 1 || foreign === '1' || foreign === 'true') warnings.push('foreign')

    return warnings
}
