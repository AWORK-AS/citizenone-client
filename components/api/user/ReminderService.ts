import BaseAPIService from '@/components/api/BaseAPIService'

class ReminderService extends BaseAPIService {
    async getReminders(): Promise<any> {
        return await this.request(`/user/reminders`, 'GET')
    }

    async getReminder(reminderUuid: any): Promise<any> {
        return await this.request(`/user/reminders/${reminderUuid}`, 'GET')
    }

    async saveReminder(params: object): Promise<any> {
        return await this.request(`/user/reminders`, 'POST', params)
    }

    async updateReminder(reminderUuid: any, params: object): Promise<any> {
        return await this.request(`/user/reminders/${reminderUuid}`, 'PUT', params)
    }

    async deleteReminder(reminderUuid: any): Promise<any> {
        return await this.request(`/user/reminders/${reminderUuid}`, 'DELETE')
    }

    // Roadmap #490: my reminders as calendar items for a period, repeats expanded.
    async getCalendarOccurrences(params: object, signal?: AbortSignal): Promise<any> {
        return await this.request(`/user/reminders/calendar/occurrences`, 'GET', params, signal)
    }

    async toggleReminderCompleteIncomplete(params: object): Promise<any> {
        return await this.request(`/user/reminders/toggle/status`, 'POST', params)
    }
}

export const reminderService = new ReminderService()