import { journalContentService } from '@/components/api/user/JournalContentService'
import { matchShortcuts, type ShortcutText } from '@/composables/journalShortcutMatch'

export interface ShortcutFeedItem extends ShortcutText {
    // CKEditor requires an id starting with the marker.
    id: string
    text: string
}

/**
 * The "/" menu in a journal note: the company's predefined texts, found by
 * shortcut or name. Fetched the first time it opens and kept, so the menu
 * answers while typing; `refresh` forgets them after a text has been added.
 */
export function useShortcutFeed() {
    let texts: Promise<ShortcutText[]> | null = null

    function load(): Promise<ShortcutText[]> {
        texts ??= journalContentService.getJournalContentList()
            .then((response: any) => response?.data ?? [])
            .catch(() => {
                // Try again next time rather than staying empty.
                texts = null
                return []
            })
        return texts as Promise<ShortcutText[]>
    }

    async function feed(term: string): Promise<ShortcutFeedItem[]> {
        return matchShortcuts(await load(), term).map((item) => ({
            ...item,
            id: `/${item.shortcut || item.name}`,
            text: `/${item.shortcut || item.name}`,
        }))
    }

    return { feed, refresh: () => { texts = null } }
}

/** `tooltip` says what the text does, for the mouse resting on it. */
export function renderShortcutItem(item: ShortcutFeedItem, tooltip = ''): HTMLElement {
    const row = document.createElement('span')
    row.classList.add('co-mention-item', 'co-shortcut-item')
    row.title = tooltip

    const name = document.createElement('span')
    name.classList.add('co-mention-item__name')
    name.textContent = item.name
    row.appendChild(name)

    if (item.shortcut) {
        const badge = document.createElement('span')
        badge.classList.add('co-mention-item__badge')
        badge.textContent = `/${item.shortcut}`
        row.appendChild(badge)
    }

    return row
}

/**
 * Picking a text hands it to `onPick` instead of leaving a mention behind:
 * the typed "/fyld" is removed, and the cursor stays where it was.
 */
export function onShortcutPicked(editor: any, onPick: (item: ShortcutFeedItem) => void) {
    editor.commands.get('mention')?.on('execute', (event: any, [options]: any) => {
        if (options?.marker !== '/') return

        event.stop()
        editor.model.change((writer: any) => {
            writer.setSelection(options.range.start)
            writer.remove(options.range)
        })
        onPick(options.mention)
    }, { priority: 'highest' })
}
