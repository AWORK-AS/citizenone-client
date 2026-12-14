import { defineStore } from 'pinia'

/**
 * What you had typed in each conversation and not sent yet, so switching
 * chats neither loses it nor carries it into the next chat (it used to do
 * both: the field kept its text from one conversation to the next).
 *
 * Memory only, like the Cody drafts in store/chat-draft: the text can name a
 * citizen, so it is never written to localStorage and is gone after a reload.
 */
export const useChatUnsentStore = defineStore('chatUnsentStore', {
    state: () => ({
        byChat: {} as Record<string, string>,
    }),
    actions: {
        set(chatUuid: string, text: string) {
            if (!chatUuid) return
            if (text.trim()) this.byChat[chatUuid] = text
            else delete this.byChat[chatUuid]
        },
        get(chatUuid: string): string {
            return this.byChat[chatUuid] ?? ''
        },
    },
})
