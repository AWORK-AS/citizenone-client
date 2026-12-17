/**
 * The "Google Calendar" part of the Subscribe to calendar window (Roadmap #655).
 *
 * GET /user/google-calendar/status answers
 * `{ available, status: 'not_connected' | 'connected' | 'needs_reconnect', google_email }`.
 * Anything else (a failed call, an older backend without the route, an
 * unknown status) hides the section, so the window looks as it did before.
 * Erasable TypeScript only: tests/unit imports this file with plain Node.
 */
export type GoogleCalendarSection =
    | { view: 'hidden' }
    | { view: 'connect' }
    | { view: 'connected', email: string | null }
    | { view: 'reconnect', email: string | null }

const HIDDEN: GoogleCalendarSection = { view: 'hidden' }

function isObject(value: unknown): value is Record<string, any> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function emailOf(body: Record<string, any>): string | null {
    const email = body.google_email
    return typeof email === 'string' && email.trim() !== '' ? email.trim() : null
}

/** What the section shows for a status response, or for none. */
export function googleCalendarSection(response: unknown): GoogleCalendarSection {
    if (!isObject(response)) return HIDDEN
    const body = response.available === undefined && isObject(response.data) ? response.data : response
    if (body.available !== true) return HIDDEN

    switch (body.status) {
        case 'not_connected':
            return { view: 'connect' }
        case 'connected':
            return { view: 'connected', email: emailOf(body) }
        case 'needs_reconnect':
            return { view: 'reconnect', email: emailOf(body) }
        default:
            return HIDDEN
    }
}

/**
 * The origin the backend's callback page posts from: the API base URL's
 * scheme, host and port. A relative base is on the page's own origin.
 */
export function apiOrigin(apiBaseURL: unknown, pageOrigin?: string): string | null {
    if (typeof apiBaseURL !== 'string' || apiBaseURL === '') return null
    try {
        return new URL(apiBaseURL, pageOrigin).origin
    } catch {
        return null
    }
}

/**
 * True for the message the sign-in popup posts when it is done
 * (`{ type: 'google-calendar-connected', success }`), and only when it comes
 * from the API origin.
 */
export function isGoogleCalendarConnectedMessage(
    event: { origin?: string, data?: unknown } | null | undefined,
    apiBaseURL: unknown,
    pageOrigin?: string,
): boolean {
    if (!event) return false
    const expected = apiOrigin(apiBaseURL, pageOrigin)
    if (!expected || event.origin !== expected) return false
    return isObject(event.data) && event.data.type === 'google-calendar-connected'
}

/**
 * How long the window keeps waiting for a sign-in it opened: as long as the
 * backend's sign-in state lives (10 minutes); after that the callback refuses.
 */
export const GOOGLE_SIGN_IN_WAIT_MS = 10 * 60 * 1000

/**
 * True once a reloaded status shows the sign-in has done its job (the
 * connection is in place), so the window stops reloading on focus.
 */
export function googleSignInSettled(section: GoogleCalendarSection): boolean {
    return section.view === 'connected'
}
