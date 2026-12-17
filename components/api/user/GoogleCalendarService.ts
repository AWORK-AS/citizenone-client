import BaseAPIService from '@/components/api/BaseAPIService'

// Roadmap #655: the employee's own Google Calendar connection (one way, into a
// separate "CitizenOne" calendar in Google). Read the status through
// utils/googleCalendarSection.ts, which hides the section on anything unexpected.
class GoogleCalendarService extends BaseAPIService {
    /** `{ available, status: 'not_connected' | 'connected' | 'needs_reconnect', google_email }` */
    async status(): Promise<any> {
        return await this.request('/user/google-calendar/status', 'GET')
    }

    /** `{ url }`: Google's sign-in page, opened in a popup. 403 when not available. */
    async authUrl(): Promise<any> {
        return await this.request('/user/google-calendar/auth-url', 'GET')
    }

    /** Removes the CitizenOne calendar from Google and forgets the connection. Idempotent. */
    async disconnect(): Promise<any> {
        return await this.request('/user/google-calendar/disconnect', 'POST')
    }

    /**
     * Ticket 09: the completion page in the sign-in popup hands back the code
     * the backend's callback put in its address, signed in as the employee.
     * Answers `{ success, message }`; read it with googleCalendarCompletionOutcome().
     * Plain fetch, not this.request(): an ended session (401) would send the
     * popup through the sign-in page, and the page says so itself instead.
     * Resolves with any HTTP answer; rejects only when there is none.
     */
    async complete(code: string): Promise<{ status: number, body: unknown }> {
        const token = localStorage.getItem('_token')
        const response = await fetch(`${useRuntimeConfig().public.apiBaseURL}/user/google-calendar/complete`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ code }),
        })
        let body: unknown = null
        try {
            body = await response.json()
        } catch {
            body = null
        }
        return { status: response.status, body }
    }
}

export const googleCalendarService = new GoogleCalendarService()
