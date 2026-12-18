/**
 * FMK's setup guide ("Get started with FMK"), shared by the customer's page and
 * superadmin. The form for SEB is only needed when staff without their own
 * authorisation will use FMK; SEB finds an authorisation by itself at sign-in.
 */
export type FmkSetupState = {
    status: 'none' | 'awaiting_payment' | 'ordered' | 'live'
    needs_seb_form: boolean | null
    form_open: boolean
    administrator_ready_at: string | null
    form_ready_at: string | null
    form_sent_at: string | null
    seb_created_at: string | null
}

export const FMK_STEPS = ['administrator_ready', 'form_ready', 'form_sent', 'seb_created'] as const
export type FmkStep = typeof FMK_STEPS[number]

export const SEB_PAGE = 'https://www.digitalsundheddanmark.dk/infrastruktur-og-sikkerhed/sundhedsvaesenets-elektroniske-brugerstyring/brugeradministratorer/'

const HELP_SLUGS: Record<string, string> = {
    dk: 'fmk-seb-blanket-brugeradministrator',
    en: 'fmk-seb-form-user-administrator',
    sv: 'fmk-seb-blankett-anvandaradministrator',
    no: 'fmk-seb-skjema-brukeradministrator',
}

export function fmkHelpUrl(locale: string): string {
    return `https://citizenone.dk/support/${HELP_SLUGS[locale] ?? HELP_SLUGS.dk}`
}

export function fmkStepDone(setup: FmkSetupState, step: FmkStep): boolean {
    return !!setup[`${step}_at`]
}

/** The form may only be sent when we open for it, and SEB can only create you after that. */
export function fmkStepLocked(setup: FmkSetupState, step: FmkStep): boolean {
    if (fmkStepDone(setup, step)) return false
    if (step === 'form_sent') return !setup.form_open
    if (step === 'seb_created') return !fmkStepDone(setup, 'form_sent')

    return false
}

/** Nothing more for the customer to do right now. */
export function fmkCustomerDone(setup: FmkSetupState): boolean {
    return setup.needs_seb_form === false || (setup.needs_seb_form === true && fmkStepDone(setup, 'seb_created'))
}

/** One Danish line for superadmin: how far the customer has come. */
export function fmkProgressText(setup: FmkSetupState): string {
    if (setup.needs_seb_form === false) return 'Blanket til SEB: ikke nødvendig'
    if (setup.needs_seb_form !== true) return 'Blanket til SEB: kunden har ikke svaret endnu'
    if (setup.seb_created_at) return 'Blanket til SEB: kunden er oprettet i SEB'
    if (setup.form_sent_at) return 'Blanket til SEB: sendt, venter på SEB'
    if (setup.form_ready_at) return 'Blanket til SEB: udfyldt, ikke sendt'

    return 'Blanket til SEB: skal bruges, ikke udfyldt endnu'
}
