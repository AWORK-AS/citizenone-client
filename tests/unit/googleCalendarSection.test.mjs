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
    apiOrigin,
    isGoogleCalendarConnectedMessage,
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

describe('popup message', () => {
    const api = 'https://api.example.dk/api'

    test('the API origin is the scheme, host and port of the API base URL', () => {
        assert.equal(apiOrigin('https://api.example.dk/api'), 'https://api.example.dk')
        assert.equal(apiOrigin('http://127.0.0.1:8000/api'), 'http://127.0.0.1:8000')
        assert.equal(apiOrigin('/api', 'https://app.example.dk'), 'https://app.example.dk', 'a relative base is on the page origin')
        assert.equal(apiOrigin(undefined), null)
        assert.equal(apiOrigin(''), null)
        assert.equal(apiOrigin('/api'), null, 'relative with no page origin')
    })

    test('trusts only our type from the API origin', () => {
        assert.equal(isGoogleCalendarConnectedMessage({ origin: 'https://api.example.dk', data: { type: 'google-calendar-connected', success: true } }, api), true)
        assert.equal(isGoogleCalendarConnectedMessage({ origin: 'https://api.example.dk', data: { type: 'google-calendar-connected', success: false } }, api), true, 'a failed sign-in still ends the wait')
    })

    test('ignores other origins, other types and junk', () => {
        assert.equal(isGoogleCalendarConnectedMessage({ origin: 'https://evil.example.com', data: { type: 'google-calendar-connected', success: true } }, api), false)
        assert.equal(isGoogleCalendarConnectedMessage({ origin: 'https://api.example.dk.evil.com', data: { type: 'google-calendar-connected', success: true } }, api), false)
        assert.equal(isGoogleCalendarConnectedMessage({ origin: 'https://api.example.dk', data: { type: 'google-drive-auth-complete' } }, api), false)
        assert.equal(isGoogleCalendarConnectedMessage({ origin: 'https://api.example.dk', data: 'google-calendar-connected' }, api), false)
        assert.equal(isGoogleCalendarConnectedMessage({ origin: 'https://api.example.dk', data: null }, api), false)
        assert.equal(isGoogleCalendarConnectedMessage(null, api), false)
        assert.equal(isGoogleCalendarConnectedMessage({ origin: 'https://api.example.dk', data: { type: 'google-calendar-connected' } }, undefined), false, 'no API base, trust nothing')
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
