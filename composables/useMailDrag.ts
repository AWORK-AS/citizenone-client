/**
 * A mail being dragged from the list to a folder in the folder list. The ids
 * live here because a drop target cannot read the drag's data until the drop,
 * and the folder list has to know whether to light up while it is dragged over.
 */
export function useMailDrag() {
    const state = useState<{ ids: string[], from: string } | null>('mail-drag', () => null)

    return {
        state,
        start(ids: string[], from: string) { state.value = { ids, from } },
        end() { state.value = null },
        /** Hand the mails to the list they came from, which moves them. */
        drop(to: string) {
            const drag = state.value
            state.value = null
            if (!drag || drag.from === to) return false
            window.dispatchEvent(new CustomEvent('mail-drop-move', { detail: { ...drag, to } }))
            return true
        },
    }
}
