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
}

export const googleCalendarService = new GoogleCalendarService()
