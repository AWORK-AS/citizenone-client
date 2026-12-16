// The next step under an answer. Pure, for node --test.
//
// An answer about a citizen is rarely the end of it: something has to be
// written down, remembered or told to a colleague. Cody AI can do all three, but
// only for a citizen the user points at, and the tag from the question is gone
// once it is sent. A button puts the tag back and starts the sentence. It never
// sends anything: what to write is for the user to say.

export interface FollowUpCitizen {
    uuid: string
    label: string
}

export interface FollowUp {
    /** A starter: its label is assistants.quick.*, its sentence assistants.quickPrompts.*. */
    key: 'citizenNote' | 'newTask' | 'message'
    icon: string
}

export interface FollowUpAccess {
    hasModule: (name: string) => boolean
    tasksEnabled: boolean
}

interface AnswerLike {
    type: string
    failed?: boolean
    about?: FollowUpCitizen | null
    cards?: unknown[]
    receipts?: Array<{ tool: string, ok?: boolean }>
}

/** Answers that go through many citizens: worth a task or a message, not one note. */
const OVERVIEW_TOOLS = ['since_last_shift', 'daily_brief']

/**
 * The one citizen an answer is about, or null. Those the user tagged decide.
 * With none tagged it is the one whose record the search read. Never a guess
 * between several: a note in the wrong citizen's journal is the worst outcome.
 */
export function citizenOfAnswer(tagged: FollowUpCitizen[], sources: unknown): FollowUpCitizen | null {
    const candidates = tagged.length ? tagged : (Array.isArray(sources) ? sources : [])
        .map((source: any) => ({ uuid: source?.uuid, label: source?.name, type: source?.type }))

    if (candidates.length !== 1) return null

    const [only] = candidates as Array<FollowUpCitizen & { type?: string }>
    if (!only.uuid || !only.label || (only.type && only.type !== 'citizen')) return null

    return { uuid: only.uuid, label: only.label }
}

/** The buttons for this answer. None under a card: that already is the next step. */
export function followUpsFor(message: AnswerLike | null | undefined, access: FollowUpAccess): FollowUp[] {
    if (!message || message.type !== 'bot' || message.failed || message.cards?.length) return []

    const overview = (message.receipts ?? []).some((receipt) => receipt.ok !== false && OVERVIEW_TOOLS.includes(receipt.tool))
    if (!message.about && !overview) return []

    const followUps: FollowUp[] = []
    if (message.about && access.hasModule('Journals')) followUps.push({ key: 'citizenNote', icon: 'ph:pencil-simple-line' })
    if (access.tasksEnabled && access.hasModule('Tasks')) followUps.push({ key: 'newTask', icon: 'ph:plus-circle' })
    if (access.hasModule('Messages')) followUps.push({ key: 'message', icon: 'ph:chat-circle-text' })

    return followUps
}

/** Never over something the user is writing, only over another button's sentence. */
export function mayReplaceDraft(draft: string, prompts: string[]): boolean {
    return draft.trim() === '' || prompts.includes(draft)
}
