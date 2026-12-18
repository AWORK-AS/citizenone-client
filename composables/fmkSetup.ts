/**
 * FMK's setup guide ("Get started with FMK"), shared by the customer's page and
 * superadmin. The form for SEB is only needed when staff without their own
 * authorisation will use FMK; SEB finds an authorisation by itself at sign-in.
 */
export type FmkSetupState = {
    status: 'none' | 'awaiting_payment' | 'ordered'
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

/** The last FMK mail to the customer's admins, as the superadmin API gives it. */
export type FmkCustomerMail = {
    customer_mailed_at?: string | null
    customer_mailed_kind?: string | null
    customer_mailed_to?: string[] | null
}

const MAIL_KIND: Record<string, string> = {
    pay: 'Mail om at betale opsætningen',
    guide: 'Mail med guiden',
    ready: 'Mail om at FMK er klar',
}

/**
 * For the seller (superadmin, Danish only): which mail went out, when and to
 * whom. `warning` when no admin had an e-mail, so nobody was told.
 */
export function fmkMailedText(fmk: FmkCustomerMail | null | undefined): { text: string, warning: boolean } | null {
    if (!fmk?.customer_mailed_at) return null
    const to = fmk.customer_mailed_to ?? []
    if (!to.length) {
        return { text: 'Ingen mail sendt: kunden har ingen administrator med en e-mailadresse.', warning: true }
    }
    const at = new Date(fmk.customer_mailed_at)
    const date = at.toLocaleDateString('da-DK', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Copenhagen' })
    const time = at.toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Copenhagen' })
    const kind = MAIL_KIND[fmk.customer_mailed_kind ?? ''] ?? 'Mail'
    return { text: `${kind} sendt ${date} kl. ${time} til ${to.join(', ')}`, warning: false }
}

/**
 * After a purchase: FMK was bought (next=fmk-setup) and the buyer is an
 * administrator, who may open the guide. Someone who may only buy licences
 * stays on the receipt; the admins get the guide by mail.
 */
export function fmkGuideAfterPurchase(next: unknown, roles: { name?: string }[] | null | undefined): boolean {
    return next === 'fmk-setup' && !!roles?.some((role) => role?.name === 'Admin')
}
