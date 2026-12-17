import BaseAPIService from '@/components/api/BaseAPIService'

/**
 * Roadmap #379: the citizen's own appointments, read-only (portal section "calendar").
 */
class CitizenCalendarService extends BaseAPIService {
    async getEvents(params: object): Promise<any> {
        return await this.request(`/citizen/calendar/events`, 'GET', params)
    }
}

export const citizenCalendarService = new CitizenCalendarService()
