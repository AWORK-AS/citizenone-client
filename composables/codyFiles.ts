/**
 * Files attached in Cody AI. The server keeps each file in the company's own
 * storage and says, per file, whether Cody could read it. Kept free of Vue so
 * it runs under node --test.
 */

export interface CodyFile {
    name: string
    size: number
    /** Set once the server has kept the file, so it can be downloaded again. */
    uuid?: string | null
    /** False when Cody could not read it (a scanned PDF, an empty sheet). */
    readable?: boolean
}

export interface KeptUpload {
    uuid: string
    file_name: string
    readable?: boolean
}

/** The server's limits: five files a question, 20 MB a file. */
export const MAX_FILES = 5
export const MAX_FILE_SIZE = 20 * 1024 * 1024

/**
 * The company's storage has no room for the attached files. Attached files are
 * kept in the customer's own storage, so nothing was read and nothing was asked.
 */
export function isStorageFull(error: any): boolean {
    return error?.code === 'storage_quota_exceeded'
}

/** Why a selection cannot be attached, or null when it can. */
export function fileSelectionProblem(current: number, incoming: Array<{ size: number }>): 'too_many' | 'too_large' | null {
    if (current + incoming.length > MAX_FILES) return 'too_many'
    if (incoming.some(file => file.size > MAX_FILE_SIZE)) return 'too_large'

    return null
}

/** A stored prompt's attachments, as the history returns them. */
export function filesFromHistory(attachments: unknown): CodyFile[] {
    if (!Array.isArray(attachments)) return []

    return attachments
        .filter((a: any) => a && typeof a.file_name === 'string')
        .map((a: any) => ({
            name: a.file_name,
            size: Number(a.size ?? 0),
            uuid: typeof a.uuid === 'string' ? a.uuid : null,
            readable: a.readable !== false,
        }))
}

/**
 * Gives a question's file chips the uuid and readable flag of the files the
 * server kept. Matched by name; two files with the same name each take one
 * kept file, in order.
 */
export function markKeptFiles(files: CodyFile[] | undefined, uploads: unknown): void {
    if (!files || !Array.isArray(uploads)) return

    const unused = uploads.filter((u: any) => u && typeof u.uuid === 'string' && typeof u.file_name === 'string') as KeptUpload[]

    for (const file of files) {
        const index = unused.findIndex(u => u.file_name === file.name)
        if (index === -1) continue

        const [kept] = unused.splice(index, 1)
        file.uuid = kept.uuid
        file.readable = kept.readable !== false
    }
}
