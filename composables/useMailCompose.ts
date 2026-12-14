import type { MailDraft } from '@/components/api/user/MailDraftService'

/**
 * "Send e-mail" in the mail pages opens in the reading pane, not as a pop-up.
 * The folder column opens it and the pane shows it, so they share this state.
 */
export function useMailCompose() {
    const state = useState('mail-compose', () => ({
        isOpen: false,
        draft: null as MailDraft | null,
        // Bumped on every open, so opening again (or another draft) starts a fresh form.
        session: 0,
    }))

    function open(draft: MailDraft | null = null) {
        state.value.draft = draft
        state.value.isOpen = true
        state.value.session++
    }

    function close() {
        state.value.isOpen = false
        state.value.draft = null
    }

    return { state, open, close }
}
