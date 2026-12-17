/**
 * What a predefined dental text does, for its tooltip: the text it inserts,
 * with "…" where something is filled in or chosen, then what it puts on the
 * tooth chart and the price estimate.
 */
import { choiceOptionLabel, parseChoiceLists } from './journalChoiceLists.ts'
import { resolveToothFields } from './journalToothFields.ts'

export function textTooltip(content: string | null | undefined, extras: Array<{ label: string; value?: string | null }> = []): string {
    const open = parseChoiceLists(content).map((segment) => segment.type === 'text' ? segment.html : '…').join('')
    const lines = resolveToothFields(open, { tooth: '…', surface: '…' })
        .split(/<\/(?:p|li|h[1-6]|blockquote)>|<br\s*\/?>/i)
        .map((line) => choiceOptionLabel(line))
        .filter(Boolean)

    return [...lines, ...extras.filter(({ value }) => value).map(({ label, value }) => `${label}: ${value}`)].join('\n')
}
