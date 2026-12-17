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
 * Ticket 09: the sign-in popup ends on the web app's own page
 * (pages/google-calendar/complete.vue), which finishes the connection signed
 * in as the employee and then tells the window how it went. Google's sign-in
 * pages often cut `window.opener`, so it tells the window three ways, all on
 * the web origin: a BroadcastChannel, a localStorage write (the window gets a
 * storage event), and postMessage when the opener survived. The message type
 * stays the one the window has always listened for.
 */
export const GOOGLE_CALENDAR_SIGNAL_TYPE = 'google-calendar-connected'
export const GOOGLE_CALENDAR_SIGNAL_CHANNEL = 'citizenone-google-calendar'
export const GOOGLE_CALENDAR_SIGNAL_KEY = 'citizenone-google-calendar-signal'

export function googleCalendarSignal(success: boolean): { type: string, success: boolean } {
    return { type: GOOGLE_CALENDAR_SIGNAL_TYPE, success: success === true }
}

/** Our signal, as sent (an object) or as stored (JSON); null for anything else. */
export function readGoogleCalendarSignal(data: unknown): { success: boolean } | null {
    let value = data
    if (typeof value === 'string') {
        try {
            value = JSON.parse(value)
        } catch {
            return null
        }
    }
    if (!isObject(value) || value.type !== GOOGLE_CALENDAR_SIGNAL_TYPE) return null
    return { success: value.success === true }
}

/**
 * True for the completion page's postMessage, and only when it comes from
 * the web app's own origin (the page's origin). The backend's callback no
 * longer posts anything, so the API origin is not trusted.
 */
export function isGoogleCalendarConnectedMessage(
    event: { origin?: string, data?: unknown } | null | undefined,
    pageOrigin: unknown,
): boolean {
    if (!event || typeof pageOrigin !== 'string' || pageOrigin === '') return false
    if (event.origin !== pageOrigin) return false
    return readGoogleCalendarSignal(event.data) !== null
}

/** The signal in a storage event (only ever from the same origin), or null. */
export function googleCalendarSignalFromStorage(
    event: { key?: string | null, newValue?: string | null } | null | undefined,
): { success: boolean } | null {
    if (!event || event.key !== GOOGLE_CALENDAR_SIGNAL_KEY || typeof event.newValue !== 'string') return null
    return readGoogleCalendarSignal(event.newValue)
}

/** The completion code in the page's address (`?code=`), when it looks like one the backend makes. */
export function completionCodeFrom(query: unknown): string | null {
    return typeof query === 'string' && /^[A-Za-z0-9]{1,128}$/.test(query) ? query : null
}

export type GoogleCalendarCompletionOutcome =
    | { view: 'connected' }
    | { view: 'signedOut' }
    | { view: 'failed', message: string | null }

/**
 * What the completion page shows for the answer to
 * POST /user/google-calendar/complete (`{ success, message }`). A 401 means
 * nobody is signed in in this browser. Other refusals carry the backend's
 * translated message; a server error's text is never shown.
 */
export function googleCalendarCompletionOutcome(status: number, body: unknown): GoogleCalendarCompletionOutcome {
    if (status === 200 && isObject(body) && body.success === true) return { view: 'connected' }
    if (status === 401) return { view: 'signedOut' }
    const message = status < 500 && isObject(body) && typeof body.message === 'string' && body.message.trim() !== ''
        ? body.message.trim()
        : null
    return { view: 'failed', message }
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
