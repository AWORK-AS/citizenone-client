/**
 * Unit tests for utils/googleCalendarSection.ts: what the "Google Calendar"
 * part of the Subscribe to calendar window shows (Roadmap #655), and which
 * popup messages it trusts.
 *
 *   node --test tests/unit/googleCalendarSection.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
    googleCalendarSection,
    googleSignInSettled,
    GOOGLE_SIGN_IN_WAIT_MS,
    isGoogleCalendarConnectedMessage,
    googleCalendarSignal,
    readGoogleCalendarSignal,
    googleCalendarSignalFromStorage,
    GOOGLE_CALENDAR_SIGNAL_KEY,
    GOOGLE_CALENDAR_SIGNAL_CHANNEL,
    completionCodeFrom,
    googleCalendarCompletionOutcome,
} from '../../utils/googleCalendarSection.ts'

describe('google calendar section', () => {
    test('not available (no client id, or the company switch is off) hides it', () => {
        assert.deepEqual(googleCalendarSection({ available: false, status: 'not_connected', google_email: null }), { view: 'hidden' })
        assert.deepEqual(googleCalendarSection({ available: false, status: 'connected', google_email: 'a@b.dk' }), { view: 'hidden' })
    })

    test('available and not connected offers to connect', () => {
        assert.deepEqual(googleCalendarSection({ available: true, status: 'not_connected', google_email: null }), { view: 'connect' })
    })

    test('connected shows the Google account', () => {
        assert.deepEqual(
            googleCalendarSection({ available: true, status: 'connected', google_email: 'anna@gmail.com' }),
            { view: 'connected', email: 'anna@gmail.com' },
        )
        assert.deepEqual(
            googleCalendarSection({ available: true, status: 'connected', google_email: null }),
            { view: 'connected', email: null },
            'an account without a known email still shows as connected',
        )
        assert.deepEqual(
            googleCalendarSection({ available: true, status: 'connected', google_email: '  ' }),
            { view: 'connected', email: null },
        )
    })

    test('revoked or expired access asks to reconnect', () => {
        assert.deepEqual(
            googleCalendarSection({ available: true, status: 'needs_reconnect', google_email: 'anna@gmail.com' }),
            { view: 'reconnect', email: 'anna@gmail.com' },
        )
        assert.deepEqual(
            googleCalendarSection({ available: true, status: 'needs_reconnect', google_email: null }),
            { view: 'reconnect', email: null },
            'the warning shows without a known email too',
        )
        assert.deepEqual(
            googleCalendarSection({ data: { available: true, status: 'needs_reconnect', google_email: 'anna@gmail.com' } }),
            { view: 'reconnect', email: 'anna@gmail.com' },
        )
    })

    test('a reconnect the company has switched off since hides it', () => {
        assert.deepEqual(googleCalendarSection({ available: false, status: 'needs_reconnect', google_email: 'anna@gmail.com' }), { view: 'hidden' })
    })

    test('reads the response inside a data envelope too', () => {
        assert.deepEqual(
            googleCalendarSection({ data: { available: true, status: 'not_connected', google_email: null } }),
            { view: 'connect' },
        )
    })

    test('unknown extra fields are ignored', () => {
        assert.deepEqual(
            googleCalendarSection({ available: true, status: 'connected', google_email: 'anna@gmail.com', calendar_id: 'x', since: 3 }),
            { view: 'connected', email: 'anna@gmail.com' },
        )
    })

    test('a missing, failed or malformed response hides it, never throws', () => {
        for (const response of [undefined, null, '', 'oops', 0, true, [], {}, { data: null },
            { available: 'true', status: 'connected' },
            { available: 1, status: 'connected' },
            { available: true },
            { available: true, status: 'something_new' },
            { available: true, status: 42 },
            { message: 'Server Error' },
            new Error('Network error')]) {
            assert.deepEqual(googleCalendarSection(response), { view: 'hidden' }, String(JSON.stringify(response)))
        }
    })
})

describe('signal from the completion page (ticket 09)', () => {
    const web = 'https://app.example.dk'

    test('the signal keeps the popup message type the window knows', () => {
        assert.deepEqual(googleCalendarSignal(true), { type: 'google-calendar-connected', success: true })
        assert.deepEqual(googleCalendarSignal(false), { type: 'google-calendar-connected', success: false })
        assert.equal(GOOGLE_CALENDAR_SIGNAL_CHANNEL, 'citizenone-google-calendar')
        assert.equal(GOOGLE_CALENDAR_SIGNAL_KEY, 'citizenone-google-calendar-signal')
    })

    test('reads our signal as an object or as stored JSON, and nothing else', () => {
        assert.deepEqual(readGoogleCalendarSignal({ type: 'google-calendar-connected', success: true }), { success: true })
        assert.deepEqual(readGoogleCalendarSignal('{"type":"google-calendar-connected","success":true,"at":1}'), { success: true })
        assert.deepEqual(readGoogleCalendarSignal({ type: 'google-calendar-connected' }), { success: false }, 'no success flag counts as failed, still ends the wait')
        assert.deepEqual(readGoogleCalendarSignal({ type: 'google-calendar-connected', success: 'yes' }), { success: false })
        assert.equal(readGoogleCalendarSignal({ type: 'google-drive-auth-complete', success: true }), null)
        assert.equal(readGoogleCalendarSignal('google-calendar-connected'), null)
        assert.equal(readGoogleCalendarSignal('{not json'), null)
        assert.equal(readGoogleCalendarSignal(null), null)
        assert.equal(readGoogleCalendarSignal(['google-calendar-connected']), null)
    })

    test('a popup message counts only from the web app\'s own origin', () => {
        assert.equal(isGoogleCalendarConnectedMessage({ origin: web, data: { type: 'google-calendar-connected', success: true } }, web), true)
        assert.equal(isGoogleCalendarConnectedMessage({ origin: web, data: { type: 'google-calendar-connected', success: false } }, web), true, 'a failed sign-in still ends the wait')
    })

    test('ignores other origins (the API origin too), other types and junk', () => {
        assert.equal(isGoogleCalendarConnectedMessage({ origin: 'https://api.example.dk', data: { type: 'google-calendar-connected', success: true } }, web), false, 'the backend page no longer posts')
        assert.equal(isGoogleCalendarConnectedMessage({ origin: 'https://evil.example.com', data: { type: 'google-calendar-connected', success: true } }, web), false)
        assert.equal(isGoogleCalendarConnectedMessage({ origin: 'https://app.example.dk.evil.com', data: { type: 'google-calendar-connected', success: true } }, web), false)
        assert.equal(isGoogleCalendarConnectedMessage({ origin: web, data: { type: 'google-drive-auth-complete' } }, web), false)
        assert.equal(isGoogleCalendarConnectedMessage({ origin: web, data: null }, web), false)
        assert.equal(isGoogleCalendarConnectedMessage(null, web), false)
        assert.equal(isGoogleCalendarConnectedMessage({ origin: web, data: { type: 'google-calendar-connected' } }, undefined), false, 'no page origin, trust nothing')
        assert.equal(isGoogleCalendarConnectedMessage({ origin: '', data: { type: 'google-calendar-connected' } }, ''), false)
    })

    test('a storage event counts only for our key with a new value', () => {
        const value = JSON.stringify({ type: 'google-calendar-connected', success: true, at: 5 })
        assert.deepEqual(googleCalendarSignalFromStorage({ key: GOOGLE_CALENDAR_SIGNAL_KEY, newValue: value }), { success: true })
        assert.equal(googleCalendarSignalFromStorage({ key: GOOGLE_CALENDAR_SIGNAL_KEY, newValue: null }), null, 'the page removing the key again')
        assert.equal(googleCalendarSignalFromStorage({ key: '_token', newValue: value }), null)
        assert.equal(googleCalendarSignalFromStorage({ key: null, newValue: null }), null, 'localStorage.clear()')
        assert.equal(googleCalendarSignalFromStorage(null), null)
    })
})

describe('completion page (ticket 09)', () => {
    test('takes the completion code from the address only when it looks like one', () => {
        const code = 'aB3dE5gH7jK9mN1pQ3sT5vX7zA9cE1gI3kM5oQ7sU9wY1aC3'
        assert.equal(completionCodeFrom(code), code)
        assert.equal(completionCodeFrom([code]), null, 'a repeated query parameter')
        assert.equal(completionCodeFrom(''), null)
        assert.equal(completionCodeFrom(undefined), null)
        assert.equal(completionCodeFrom('abc<script>'), null)
        assert.equal(completionCodeFrom('a'.repeat(129)), null)
    })

    test('connected only on a 200 that says success', () => {
        assert.deepEqual(googleCalendarCompletionOutcome(200, { success: true, message: 'Google Calendar is connected.' }), { view: 'connected' })
        assert.deepEqual(googleCalendarCompletionOutcome(200, { message: 'odd' }), { view: 'failed', message: 'odd' })
        assert.deepEqual(googleCalendarCompletionOutcome(200, null), { view: 'failed', message: null })
    })

    test('a 401 means nobody is signed in in this browser', () => {
        assert.deepEqual(googleCalendarCompletionOutcome(401, { message: 'Unauthenticated.' }), { view: 'signedOut' })
    })

    test('any other answer fails with the backend\'s translated message, or none', () => {
        assert.deepEqual(googleCalendarCompletionOutcome(403, { success: false, message: 'Started by another user.' }), { view: 'failed', message: 'Started by another user.' })
        assert.deepEqual(googleCalendarCompletionOutcome(422, { success: false, message: 'Not connected.' }), { view: 'failed', message: 'Not connected.' })
        assert.deepEqual(googleCalendarCompletionOutcome(500, '<html>'), { view: 'failed', message: null }, 'a server page is never shown')
        assert.deepEqual(googleCalendarCompletionOutcome(500, { message: 'SQLSTATE secret' }), { view: 'failed', message: null }, 'a server error\'s text is never shown')
        assert.deepEqual(googleCalendarCompletionOutcome(404, { message: '   ' }), { view: 'failed', message: null })
    })
})

describe('waiting for the sign-in popup', () => {
    test('settles once the status shows the connection, not before', () => {
        assert.equal(googleSignInSettled(googleCalendarSection({ available: true, status: 'connected', google_email: 'a@b.dk' })), true)
        assert.equal(googleSignInSettled(googleCalendarSection({ available: true, status: 'not_connected' })), false, 'still signing in')
        assert.equal(googleSignInSettled(googleCalendarSection({ available: true, status: 'needs_reconnect' })), false, 'a reconnect still under way')
        assert.equal(googleSignInSettled(googleCalendarSection(null)), false)
    })

    test('waits no longer than the backend sign-in state lives (10 minutes)', () => {
        assert.equal(GOOGLE_SIGN_IN_WAIT_MS, 600000)
    })
})
