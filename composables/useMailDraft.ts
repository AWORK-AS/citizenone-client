import { mailDraftService } from '@/components/api/user/MailDraftService'
import type { MailDraft } from '@/components/api/user/MailDraftService'

/**
 * Keeps one unsent mail as a draft on the server: saved a few seconds after
 * the person stops typing, or at once with "Gem kladde". Nothing is kept in
 * the browser, as drafts often name a citizen. Passwords are never saved.
 */
export function useMailDraft(base: () => Record<string, any>) {
    const uuid = ref<string | null>(null)
    const savedAt = ref<Date | null>(null)
    const saving = ref(false)
    const failed = ref(false)
    let timer: ReturnType<typeof setTimeout> | null = null
    let lastSaved = ''

    const draftsChanged = () => {
        if (import.meta.client) window.dispatchEvent(new CustomEvent('mail-drafts-changed'))
    }

    async function save(fields: Record<string, any>): Promise<boolean> {
        if (timer) { clearTimeout(timer); timer = null }
        const payload = { ...base(), ...fields }
        const signature = JSON.stringify(payload)
        if (signature === lastSaved && uuid.value) return true
        saving.value = true
        failed.value = false
        try {
            const response = uuid.value
                ? await mailDraftService.updateDraft(uuid.value, payload)
                : await mailDraftService.createDraft(payload)
            uuid.value = response?.data?.uuid ?? uuid.value
            savedAt.value = new Date()
            lastSaved = signature
            draftsChanged()
            return true
        } catch {
            failed.value = true
            return false
        } finally {
            saving.value = false
        }
    }

    /** Saves after a pause in typing, and only when there is something worth keeping. */
    function scheduleSave(fields: Record<string, any>, hasContent: boolean) {
        if (timer) clearTimeout(timer)
        if (!hasContent && !uuid.value) return
        timer = setTimeout(() => save(fields), 2500)
    }

    async function discard() {
        if (timer) { clearTimeout(timer); timer = null }
        if (uuid.value) {
            try { await mailDraftService.deleteDraft(uuid.value) } catch { /* already gone */ }
            draftsChanged()
        }
        reset()
    }

    function adopt(draft: MailDraft | null) {
        uuid.value = draft?.uuid ?? null
        savedAt.value = draft?.updated_at ? new Date(draft.updated_at) : null
        lastSaved = ''
    }

    function reset() {
        if (timer) { clearTimeout(timer); timer = null }
        uuid.value = null
        savedAt.value = null
        failed.value = false
        lastSaved = ''
    }

    onBeforeUnmount(() => { if (timer) clearTimeout(timer) })

    return { uuid, savedAt, saving, failed, save, scheduleSave, discard, adopt, reset }
}
