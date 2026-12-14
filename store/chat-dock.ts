import { defineStore } from 'pinia'

/**
 * Chats kept open at the bottom of every page ("Hold åben i bunden").
 * Only chat uuids are stored, per user, so a shared computer never shows the
 * next person someone else's chats. Never message text: drafts stay in memory.
 */
export const MAX_DOCKED_CHATS = 3

const keyFor = (userId: number | string | undefined) => `citizenone.chatDock.${userId ?? 'anon'}`

export const useChatDockStore = defineStore('chat-dock', {
    state: () => ({
        userId: undefined as number | string | undefined,
        uuids: [] as string[],
        openUuid: null as string | null,
    }),
    actions: {
        load(userId: number | string | undefined) {
            if (this.userId === userId) return
            this.userId = userId
            this.openUuid = null
            try {
                const saved = JSON.parse(localStorage.getItem(keyFor(userId)) || '[]')
                this.uuids = Array.isArray(saved) ? saved.filter((u) => typeof u === 'string').slice(0, MAX_DOCKED_CHATS) : []
            } catch {
                this.uuids = []
            }
        },
        save() {
            try { localStorage.setItem(keyFor(this.userId), JSON.stringify(this.uuids)) } catch { }
        },
        has(uuid: string) {
            return this.uuids.includes(uuid)
        },
        /** Adds the chat; the oldest goes when there are already three. */
        add(uuid: string) {
            if (!uuid || this.uuids.includes(uuid)) return
            this.uuids = [...this.uuids, uuid].slice(-MAX_DOCKED_CHATS)
            this.save()
        },
        remove(uuid: string) {
            this.uuids = this.uuids.filter((u) => u !== uuid)
            if (this.openUuid === uuid) this.openUuid = null
            this.save()
        },
        toggleOpen(uuid: string) {
            this.openUuid = this.openUuid === uuid ? null : uuid
        },
        close() {
            this.openUuid = null
        },
    },
})
