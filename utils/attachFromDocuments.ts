/**
 * Roadmap #172: attach files from the citizen's documents to a journal note, a
 * risk assessment, an incident or a use-of-force report. The backend copies the
 * document; the upload endpoints take `citizen_file_uuid` instead of `file`.
 * Pure helpers for the picker and the forms.
 */

export type PickedDocument = { uuid: string, name: string }

/** What an attach sends: a file from the computer, or a citizen document. */
export function attachFormData(source: File | PickedDocument, extra: Record<string, string> = {}): FormData {
    const params = new FormData()
    if (typeof File !== 'undefined' && source instanceof File) {
        params.append('file', source)
    } else {
        params.append('citizen_file_uuid', (source as PickedDocument).uuid)
    }
    for (const [key, value] of Object.entries(extra)) {
        params.append(key, value)
    }
    return params
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export function escapeHtml(text: unknown): string {
    return String(text ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c])
}

/** The link a note gets for an attachment, its name and address escaped. */
export function attachmentLinkHtml(url: unknown, name: unknown): string {
    return `<p><a href="${escapeHtml(url)}" target="_blank">${escapeHtml(name)}</a></p>`
}

/** The documents list's search: the words as a JSON list, '' for none. */
export function searchParam(text: string | null | undefined): string {
    const words = String(text ?? '').trim().split(/\s+/).filter(Boolean)
    return words.length ? JSON.stringify(words) : ''
}

/** The answer a full storage gives, in any language (the upgrade modal opens). */
export function isStorageFullError(error: any): boolean {
    const message = String(error?.message ?? '')
    return [
        'You do not have enough storage space to upload new files.',
        'Du har ikke nok lagerplads til at uploade nye filer.',
    ].includes(message) || /not enough storage|nok lagerplads|tillräckligt med lagring|nok lagringsplass/i.test(message)
}

/**
 * Attaches the picked documents one by one (one request each, so each answer
 * is the endpoint's usual one). Stops at a full storage; otherwise the ones
 * that fail are reported and the rest go on.
 */
export async function attachEach<T>(
    documents: PickedDocument[],
    send: (document: PickedDocument) => Promise<T>,
): Promise<{ attached: T[], failed: { document: PickedDocument, error: any }[], storageFull: boolean }> {
    const attached: T[] = []
    const failed: { document: PickedDocument, error: any }[] = []
    for (const document of documents) {
        try {
            attached.push(await send(document))
        } catch (error: any) {
            if (isStorageFullError(error)) {
                return { attached, failed: [...failed, { document, error }], storageFull: true }
            }
            failed.push({ document, error })
        }
    }
    return { attached, failed, storageFull: false }
}

/**
 * Whether the attach buttons offer the citizen's documents: a citizen to pick
 * from, the Documents page (the company's module and the user's role, as the
 * Dokumenter tab), and the right to download documents, since the copy can be
 * saved from the note. The backend checks the citizen, the folders and the
 * download right again.
 */
export function canAttachFromDocuments(user: any, citizenUuid: unknown, mayDownload: boolean): boolean {
    if (!user || !citizenUuid || !mayDownload) return false
    const modules = user?.company?.module_pages
    const companyHas = !Array.isArray(modules) || modules.length === 0 || modules.includes('Documents')
    const userHas = Array.isArray(user?.pages) && user.pages.some((page: any) => page?.name === 'Documents')
    return companyHas && userHas
}

/**
 * What a form shows after attachEach: null when all went well. A full storage
 * gives its own answer (the upgrade dialog adds to it); otherwise the files
 * that failed, by name, and the first reason.
 */
export function attachFailure(
    result: { failed: { document: PickedDocument, error: any }[], storageFull: boolean },
    describe: (names: string) => string,
): { message: string } | null {
    if (!result.failed.length) return null
    if (result.storageFull) {
        return { message: String(result.failed[result.failed.length - 1].error?.message ?? '') }
    }
    const names = result.failed.map((failed) => failed.document.name).join(', ')
    const reason = String(result.failed[0].error?.message ?? '').trim()
    return { message: [describe(names), reason].filter(Boolean).join(' ') }
}
