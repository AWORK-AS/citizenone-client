// Which conversation with Cody AI was open, so a reload comes back to it instead of an empty thread.
//
// Only the conversation's uuid is kept, never what was said: the messages are fetched again from the
// server, which answers for the signed-in user alone. In sessionStorage, like a journal note draft
// (journalNoteDraft.ts): care-home computers are shared, so it stays in this tab, is keyed to the
// user, expires after a shift and is removed on log out. Pure apart from the storage passed in, for
// node --test.

export const RESUME_TTL_MS = 8 * 60 * 60 * 1000
const PREFIX = 'cody-open-conversation:'

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>

/** Keeps the open conversation, or forgets it when there is none (new chat, deleted). */
export function rememberConversation(storage: Storage, userUuid: string | null | undefined, uuid: string | null, now = Date.now()): void {
    if (!userUuid) return
    try {
        if (uuid) storage.setItem(PREFIX + userUuid, JSON.stringify({ uuid, savedAt: now }))
        else storage.removeItem(PREFIX + userUuid)
    } catch { /* storage blocked: the conversation is still in the history */ }
}

export function rememberedConversation(storage: Storage, userUuid: string | null | undefined, now = Date.now()): string | null {
    if (!userUuid) return null
    try {
        const kept = JSON.parse(storage.getItem(PREFIX + userUuid) ?? 'null')
        if (typeof kept?.uuid !== 'string' || typeof kept?.savedAt !== 'number') return null
        if (now - kept.savedAt > RESUME_TTL_MS) {
            storage.removeItem(PREFIX + userUuid)
            return null
        }
        return kept.uuid
    } catch {
        return null
    }
}

/** On log out: nothing is reopened for whoever signs in next. */
export function forgetConversations(storage: Storage): void {
    try {
        const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index))
        for (const key of keys) if (key?.startsWith(PREFIX)) storage.removeItem(key)
    } catch { /* nothing stored, nothing to remove */ }
}
