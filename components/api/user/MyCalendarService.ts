import BaseAPIService from '@/components/api/BaseAPIService'

class MyCalendarService extends BaseAPIService {
    async getSchedules(params: object): Promise<any> {
        return await this.request(`/user/my-calendars`, 'GET', params)
    }

    // One event, for opening it from somewhere that only knows its uuid (the units overview, Roadmap #499).
    async getSchedule(scheduleUuid: string): Promise<any> {
        return await this.request(`/user/my-calendars/${scheduleUuid}`, 'GET')
    }

    async getCalendarShifts(params: object): Promise<any> {
        return await this.request(`/user/my-calendars/shifts/list`, 'GET', params)
    }

    async saveSchedule(params: object): Promise<any> {
        return await this.request(`/user/my-calendars`, 'POST', params)
    }

    async updateSchedule(scheduleUuid: any, params: object): Promise<any> {
        return await this.request(`/user/my-calendars/${scheduleUuid}`, 'PUT', params)
    }

    async deleteSchedule(scheduleUuid: any, params: object): Promise<any> {
        return await this.request(`/user/my-calendars/${scheduleUuid}`, 'DELETE', params)
    }

    async downloadCalendar(): Promise<any> {
        return await this.request(`/user/my-calendars/download/calendar`, 'GET')
    }

    // Roadmap #190: the calendar for a period as PDF, Excel or a calendar file (.ics).
    async exportCalendar(params: object, onHeaders?: (headers: Headers) => void): Promise<Blob | null> {
        return await this.requestBlob(`/user/my-calendars/export/period`, 'GET', params, onHeaders)
    }

    async getIcalToken(): Promise<any> {
        return await this.request(`/user/my-calendars/ical/fetch/token`, 'GET')
    }

    async refreshIcalToken(): Promise<any> {
        return await this.request(`/user/my-calendars/ical/token/refresh`, 'POST')
    }

    async getDutyScheduleIcalUrl(): Promise<any> {
        return await this.request(`/user/my-calendars/ical/duty-schedule/url`, 'GET')
    }

    async updateEventStatus(scheduleUuid: string, params: object): Promise<any> {
        return await this.request(`/user/my-calendars/${scheduleUuid}/status`, 'PUT', params)
    }

    async createJournalFromEvent(scheduleUuid: string, params: object): Promise<any> {
        return await this.request(`/user/my-calendars/${scheduleUuid}/journal`, 'POST', params)
    }

    // The case, responsible person and status shown above a note written from the booking.
    async getNoteContext(scheduleUuid: string): Promise<any> {
        return await this.request(`/user/my-calendars/${scheduleUuid}/note-context`, 'GET')
    }

    async getCompletionStatistics(params: object): Promise<any> {
        return await this.request(`/user/my-calendars/completion/statistics`, 'GET', params)
    }

    /** Cancels (aflyser) an event, with a reason, and moves it when reschedule_start/end are given. */
    async cancel(scheduleUuid: string, params: { reason?: string | null, reschedule_start?: string, reschedule_end?: string }): Promise<any> {
        return await this.request(`/user/my-calendars/${scheduleUuid}/cancel`, 'POST', params)
    }
}

export const myCalendarService = new MyCalendarService()