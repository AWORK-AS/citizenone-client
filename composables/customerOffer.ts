/**
 * Pure helpers for "Tilbud i CitizenOne": a superadmin order sent to the
 * customer as an offer, accepted inside CitizenOne with an email code.
 *
 * Kept free of Nuxt auto-imports so they can be unit tested with `node --test`
 * (see tests/unit/customerOffer.test.mjs). Nothing here is access control: the
 * API decides who may see, accept or decline (`customer_offer_*`).
 */

/** The same limits as CustomerOfferService. */
export const DEFAULT_EXPIRY_DAYS = 14
export const MAX_EXPIRY_DAYS = 90

export type CustomerOfferStatus = 'sent' | 'expired' | 'declined' | 'awaiting_payment' | 'scheduled' | 'accepted'

export type RecipientType = 'admin' | 'signatory'

const pad = (value: number) => String(value).padStart(2, '0')

/** A local date as Y-m-d, the format the API takes for expires_on. */
export function isoDate(date: Date): string {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function addDays(date: Date, days: number): Date {
    const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate())
    copy.setDate(copy.getDate() + days)
    return copy
}

/** The expiry picker's default and its bounds: tomorrow to 90 days out. */
export function expiryBounds(today: Date = new Date()): { min: string; max: string; default: string } {
    return {
        min: isoDate(addDays(today, 1)),
        max: isoDate(addDays(today, MAX_EXPIRY_DAYS)),
        default: isoDate(addDays(today, DEFAULT_EXPIRY_DAYS)),
    }
}

/** An Enterprise offer may start later: from tomorrow, within a year. */
export function offerStartBounds(today: Date = new Date()): { min: string; max: string } {
    const max = new Date(today)
    max.setFullYear(max.getFullYear() + 1)
    return { min: isoDate(addDays(today, 1)), max: isoDate(max) }
}

export function startValid(value: unknown, today: Date = new Date()): boolean {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const { min, max } = offerStartBounds(today)
    return value >= min && value <= max
}

/** Y-m-d strings compare as text. */
export function expiryValid(value: unknown, today: Date = new Date()): boolean {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const { min, max } = expiryBounds(today)
    return value >= min && value <= max
}

/** A plain check so the button is not offered for an obvious typo; the API validates for real. */
export function emailLooksValid(value: unknown): boolean {
    return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

/** The body for POST .../offer/send, or null while the form is incomplete. */
export function sendOfferPayload(form: {
    recipientType: RecipientType | string
    recipientUserUuid?: string
    signatoryName?: string
    signatoryEmail?: string
    expiresOn: string
    message?: string
    /** Enterprise (invoice) only: the invoice split in 2-12 instalments; empty is one invoice. */
    installments?: number | string | null
    /** Enterprise (invoice) only: a later start, Y-m-d; empty starts when accepted. */
    startsOn?: string | null
}, today: Date = new Date()): Record<string, string> | null {
    if (!expiryValid(form.expiresOn, today)) return null

    const message = (form.message ?? '').trim()
    const base: Record<string, string> = { recipient_type: form.recipientType, expires_on: form.expiresOn }
    if (message) base.message = message
    const installments = Number(form.installments ?? 0)
    if (Number.isInteger(installments) && installments >= 2 && installments <= 12) base.installments = String(installments)
    // A date picked outside the window is not sent quietly: the form waits for a valid one.
    if (form.startsOn) {
        if (!startValid(form.startsOn, today)) return null
        base.starts_on = form.startsOn
    }

    if (form.recipientType === 'admin') {
        return form.recipientUserUuid ? { ...base, recipient_user_uuid: form.recipientUserUuid } : null
    }

    if (form.recipientType === 'signatory') {
        const name = (form.signatoryName ?? '').trim()
        const email = (form.signatoryEmail ?? '').trim()
        return name && emailLooksValid(email) ? { ...base, signatory_name: name, signatory_email: email } : null
    }

    return null
}

/**
 * The body for the preview: the send form as it stands, the recipient only when
 * it is complete. Null while the expiry or start date is not valid (as sending).
 */
export function previewOfferPayload(form: Parameters<typeof sendOfferPayload>[0], today: Date = new Date()): Record<string, string> | null {
    const full = sendOfferPayload(form, today)
    if (full) return full

    // Without a (complete) recipient: the same body, minus who it goes to.
    const payload = sendOfferPayload({ ...form, recipientType: 'signatory', signatoryName: 'x', signatoryEmail: 'x@x.dk' }, today)
    if (!payload) return null

    const { recipient_type: _type, signatory_name: _name, signatory_email: _email, ...rest } = payload
    return rest
}

/** ModulesSuperadminStatusPill-style variant for the customer's view. */
export function offerStatusVariant(status: unknown): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
    return ({
        sent: 'info',
        expired: 'warning',
        declined: 'danger',
        awaiting_payment: 'warning',
        scheduled: 'success',
        accepted: 'success',
    } as const)[status as CustomerOfferStatus] ?? 'neutral'
}

export function offerStatusKey(status: unknown): string {
    return ['sent', 'expired', 'declined', 'awaiting_payment', 'scheduled', 'accepted'].includes(status as string)
        ? `offers.status.${status}`
        : 'offers.status.sent'
}

/**
 * The seller's note on how accepting is paid: by card right after it, or by
 * invoice through our e-conomic, where a customer without a number is found
 * or created by CVR. Null when it is an invoice customer with a number.
 */
export function offerSetupKey(setup: { creates_customer?: boolean; pays_by_card?: boolean } | null | undefined): string | null {
    if (setup?.pays_by_card) return 'superadmin.companyOrders.offer.setupCard'
    if (setup?.creates_customer) return 'superadmin.companyOrders.offer.setupCustomer'
    return null
}

/** Whole days left before an offer expires, never below 0. */
export function daysLeft(expiresAt: string | null | undefined, now: Date = new Date()): number | null {
    if (!expiresAt) return null
    const end = new Date(expiresAt).getTime()
    if (!Number.isFinite(end)) return null
    return Math.max(0, Math.ceil((end - now.getTime()) / 86400000))
}

/** The accept button: terms ticked and a six-digit code typed. */
export function canSubmitAcceptance(acceptTerms: boolean, code: unknown): boolean {
    return acceptTerms === true && typeof code === 'string' && /^\d{6}$/.test(code.trim())
}

/** Open offers (still to answer) first, newest first within each group. */
export function sortOffers<T extends { status?: string; sent_at?: string | null }>(offers: T[]): T[] {
    return [...(offers ?? [])].sort((a, b) => {
        const isOpen = (status?: string) => status === 'sent' || status === 'awaiting_payment'
        const open = Number(isOpen(b.status)) - Number(isOpen(a.status))
        return open !== 0 ? open : String(b.sent_at ?? '').localeCompare(String(a.sent_at ?? ''))
    })
}

/** Saves a downloaded PDF (the acceptance receipt) under a file name. Browser only. */
export function downloadBlob(blob: Blob | null | undefined, fileName: string): void {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
}
