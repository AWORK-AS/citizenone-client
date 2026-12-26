/**
 * The "Mailingliste" app (Memox): the e-mail addresses the server returns for
 * the employee list, made ready for Outlook or a spreadsheet.
 *
 * - Outlook takes several addresses in To/Bcc separated by semicolons, and a
 *   contact group's "Add members" accepts the same text.
 * - The CSV has a header, quotes every field, and starts with a byte-order
 *   mark so Excel reads æ, ø and å correctly. Semicolon as separator, which is
 *   what Danish Excel expects.
 */

export interface MailingListRecipient {
    name: string
    email: string
}

export interface MailingListLeftOut {
    terminated: number
    do_not_contact: number
    no_email: number
    duplicate: number
}

export function outlookAddresses(recipients: MailingListRecipient[]): string {
    return recipients.map((r) => r.email).join('; ')
}

function csvField(value: string): string {
    // A leading =, +, - or @ would be read as a formula by Excel.
    const safe = /^[=+\-@]/.test(value) ? `'${value}` : value
    return `"${safe.replace(/"/g, '""')}"`
}

export function mailingListCsv(recipients: MailingListRecipient[], headers: { name: string, email: string }): string {
    const lines = [
        [headers.name, headers.email].map(csvField).join(';'),
        ...recipients.map((r) => [r.name ?? '', r.email ?? ''].map(csvField).join(';')),
    ]
    return '\uFEFF' + lines.join('\r\n') + '\r\n'
}

export function leftOutTotal(leftOut: Partial<MailingListLeftOut> | null | undefined): number {
    if (!leftOut) return 0
    return (leftOut.terminated ?? 0) + (leftOut.do_not_contact ?? 0) + (leftOut.no_email ?? 0) + (leftOut.duplicate ?? 0)
}
