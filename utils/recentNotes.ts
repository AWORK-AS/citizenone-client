/**
 * Roadmap #187: the citizen's latest journal notes beside a status report or
 * a "Rapport", so the writer can look them up and quote one into the report.
 * Pure helpers; the panel is components/modules/user/citizen/journal/recent-notes-panel.vue.
 *
 * A note arrives as { uuid, date: 'YYYY-MM-DD', title, text (plain), author }.
 */

export type RecentNote = {
    uuid?: string
    date?: string | null
    title?: string | null
    text?: string | null
    author?: string | null
}

/** How many days back the period starts when there was no earlier report. */
export const DEFAULT_DAYS_BACK = 30

/** 'YYYY-MM-DD' as 'DD-MM-YYYY', the way dates are written in the reports. */
export function noteDate(date: unknown): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(date ?? ''))

    return match ? `${match[3]}-${match[2]}-${match[1]}` : ''
}

/** "12-11-2026 – Anne Hansen": who wrote the note and when. */
export function noteSource(note: RecentNote): string {
    return [noteDate(note?.date), (note?.author ?? '').trim()].filter(Boolean).join(' – ')
}

/** The note's text, or its title when it has none (a note with only a title). */
export function noteBody(note: RecentNote): string {
    const text = String(note?.text ?? '').trim()

    return text !== '' ? text : String(note?.title ?? '').trim()
}

/**
 * The quote for a plain text field of a status report. A text area keeps the
 * note's lines; a one-line text field gets it on one line.
 */
export function plainQuote(note: RecentNote, multiline = true): string {
    const head = `[${noteSource(note)}]`
    const body = noteBody(note)

    if (!multiline) {
        return [head, body.replace(/\s*\n+\s*/g, ' ')].filter((part) => part !== '').join(' ')
    }

    return body === '' ? head : `${head}\n${body}`
}

export function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
}

/** The quote for a "Rapport", whose text is a rich-text editor. */
export function htmlQuote(note: RecentNote): string {
    const lines = noteBody(note).split(/\n+/).map((line) => line.trim()).filter(Boolean)
    const paragraphs = lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('')

    return `<blockquote><p><strong>${escapeHtml(noteSource(note))}</strong></p>${paragraphs}</blockquote>`
}

/** Adds the quote after what is already written, with an empty line between. */
export function appendText(existing: unknown, quote: string): string {
    const before = typeof existing === 'string' ? existing.replace(/\s+$/, '') : ''

    return before === '' ? quote : `${before}\n\n${quote}`
}

/** The same for the rich-text editor: the quote goes at the end. */
export function appendHtml(existing: unknown, quote: string): string {
    const before = typeof existing === 'string' ? existing : ''

    return `${before}${quote}`
}

/** The status-report fields are named text_field_<n> and textarea_<n>. */
export function fieldIndexFromName(name: unknown): number | null {
    const match = /^(?:text_field|textarea)_(\d+)$/.exec(String(name ?? ''))

    return match ? Number(match[1]) : null
}

export function fieldType(formField: any): string {
    try {
        return JSON.parse(formField?.field ?? '{}')?.type ?? ''
    } catch {
        return ''
    }
}

/**
 * Which field of the status report a quote goes into: the text field the
 * writer was last in, else the first text area, else the first one-line text
 * field. -1 when the report has no text field at all.
 */
export function insertTargetIndex(formFields: any[], lastIndex: number | null): number {
    const fields = Array.isArray(formFields) ? formFields : []
    const isText = (index: number) => ['textarea', 'textfield'].includes(fieldType(fields[index]))

    if (lastIndex !== null && lastIndex >= 0 && lastIndex < fields.length && isText(lastIndex)) {
        return lastIndex
    }

    const area = fields.findIndex((field) => fieldType(field) === 'textarea')
    if (area !== -1) return area

    return fields.findIndex((field) => fieldType(field) === 'textfield')
}

/**
 * Puts the quote into the status report and returns the index it went into
 * (-1 if there was nowhere to put it). Changes formFields in place, so the
 * report's own v-model sees it.
 */
export function insertIntoFields(formFields: any[], lastIndex: number | null, note: RecentNote): number {
    const index = insertTargetIndex(formFields, lastIndex)
    if (index === -1) return -1

    const field = formFields[index]
    const multiline = fieldType(field) === 'textarea'
    field.responses = appendText(field.responses, plainQuote(note, multiline))

    return index
}

function isoDay(date: Date): string {
    const yyyy = date.getFullYear()
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const dd = String(date.getDate()).padStart(2, '0')

    return `${yyyy}-${mm}-${dd}`
}

/**
 * The period the panel opens with: from the previous report (or 30 days back
 * when there was none) until today.
 */
export function defaultPeriod(since: unknown, today: Date = new Date()): { start_date: string, end_date: string } {
    const end = isoDay(today)
    const valid = typeof since === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(since) && since <= end
    if (valid) return { start_date: since as string, end_date: end }

    const start = new Date(today)
    start.setDate(start.getDate() - DEFAULT_DAYS_BACK)

    return { start_date: isoDay(start), end_date: end }
}

/** A status report is filed on a sub-goal, a goal or a plan, the most specific first. */
export function planGoalSubgoalUuid(selection: any): string {
    return String(selection?.subgoal_uuid || selection?.goal_uuid || selection?.plan_uuid || '')
}

/** The query for "when was the previous report", per kind of report. */
export function sinceQueryForStatusReport(selection: any, excludeUuid?: string | null): Record<string, string> {
    const query: Record<string, string> = {}
    const formUuid = String(selection?.form_uuid ?? '')
    if (formUuid) query.form_uuid = formUuid
    const target = planGoalSubgoalUuid(selection)
    if (target) query.plan_goal_subgoal_uuid = target
    if (excludeUuid && excludeUuid !== 'null') query.exclude_uuid = String(excludeUuid)

    return query
}

export function sinceQueryForRapport(templateUuid?: string | null, excludeUuid?: string | null): Record<string, string> {
    const query: Record<string, string> = { report: '1' }
    if (templateUuid) query.report_template_uuid = String(templateUuid)
    if (excludeUuid) query.exclude_uuid = String(excludeUuid)

    return query
}
