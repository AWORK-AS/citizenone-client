/** A predefined journal text as the "/" menu needs it. */
export interface ShortcutText {
    uuid: string
    name: string
    shortcut: string | null
    content: string
    tooth_status?: string | null
    service?: { uuid: string; name: string; unit_price: number | null; is_active?: boolean } | null
}

/**
 * The texts for what has been typed after the slash. The shortcut somebody
 * types in full comes first, so Enter always takes the one they meant, then
 * shortcuts that start that way, then names. With nothing typed, the texts
 * that have a shortcut lead.
 */
export function matchShortcuts(texts: ShortcutText[], term: string): ShortcutText[] {
    const typed = term.trim().toLowerCase()

    const rank = (text: ShortcutText): number => {
        const shortcut = text.shortcut?.toLowerCase() ?? ''
        const name = text.name.toLowerCase()
        if (!typed) return shortcut ? 0 : 1
        if (shortcut === typed) return 0
        if (shortcut.startsWith(typed)) return 1
        if (name.startsWith(typed)) return 2
        return name.includes(typed) ? 3 : -1
    }

    return texts
        .map((text) => ({ text, rank: rank(text) }))
        .filter((match) => match.rank >= 0)
        .sort((a, b) => a.rank - b.rank || a.text.name.localeCompare(b.text.name))
        .map((match) => match.text)
}
