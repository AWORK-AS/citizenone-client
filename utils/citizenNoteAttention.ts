/**
 * Roadmap #403: a citizen's note marked "Opmærksomhed" is shown clearly, at
 * the top of the profile and as a sign in the citizen list. Pure helpers.
 */

const ENTITIES: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'" }

/** The note as plain text: tags out, the common entities decoded, spaces collapsed. */
export function notePlainText(note: unknown): string {
    return String(note ?? '')
        .replace(/<(br|\/p|\/div|\/li|\/h\d)\s*\/?>/gi, ' ')
        .replace(/<[^>]*>/g, '')
        .replace(/&(nbsp|amp|lt|gt|quot|apos|#39);/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? entity)
        .replace(/[\s ]+/g, ' ')
        .trim()
}

/** Whether there is a note at all; the editor leaves "<p>&nbsp;</p>" when emptied. */
export function noteHasText(note: unknown): boolean {
    return notePlainText(note) !== ''
}

/**
 * Whether the profile shows the note as an attention note: the person may see
 * the note, it is marked, and it has text. (A note the person may not see is
 * not sent to them; the access check is for the field settings in the browser.)
 */
export function showAttentionNote(citizen: any, hasNoteAccess: boolean): boolean {
    return !!hasNoteAccess && !!citizen?.note_attention && noteHasText(citizen?.note)
}

/** The list's tooltip: the note as plain text, cut at `max` characters. */
export function attentionTooltip(note: unknown, max = 200): string {
    const text = notePlainText(note)
    return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}
