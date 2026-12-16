// Where the conversation scrolls to. Pure, for node --test.
//
// The thread never scrolled by itself: once it was longer than the panel, a new
// question and its answer landed below the edge, and Cody AI looked silent. Now
// it follows what is written, but only until the question reaches the top, so
// a long answer is read from its first line and not from its last.

/** Kept free above the question. */
export const TOP_MARGIN = 12

/** Closer to the end than this counts as being there. */
export const NEAR_END = 24

export interface ThreadLayout {
    scrollHeight: number
    clientHeight: number
    /** Distances from the top of the content, whatever is scrolled. Null when there is none. */
    questionTop: number | null
    answerTop: number | null
}

export function followTarget({ scrollHeight, clientHeight, questionTop, answerTop }: ThreadLayout): number {
    const end = Math.max(0, scrollHeight - clientHeight)
    if (questionTop === null) return end

    // A question longer than the panel must not push its own answer out of it.
    const keepAnswer = answerTop === null ? 0 : answerTop - clientHeight / 2

    return Math.max(0, Math.min(end, Math.max(questionTop - TOP_MARGIN, keepAnswer)))
}

/** The next position on the way down. Never back up: that is the reader's to do. */
export function glideStep(current: number, target: number): number {
    const left = target - current
    if (left <= 1) return Math.max(current, target)

    return current + Math.max(1, left * 0.2)
}

export function nearEnd(scrollTop: number, scrollHeight: number, clientHeight: number): boolean {
    return scrollHeight - clientHeight - scrollTop <= NEAR_END
}
