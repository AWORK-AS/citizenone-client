import BaseAPIService from '@/components/api/BaseAPIService'

class ScheduleRequestService extends BaseAPIService {
    async getScheduleRequests(params: object): Promise<any> {
        return await this.request(`/user/schedule-requests`, 'GET', params)
    }

    // Roadmap #321: every pending change time request the viewer may decide.
    async getPendingScheduleRequests(params: object): Promise<any> {
        return await this.request(`/user/schedule-requests/pending`, 'GET', params)
    }

    // Roadmap #321: pending counts of both request types, plus may_decide.
    async getPendingRequestsCount(): Promise<any> {
        return await this.request(`/user/schedule-requests/pending-count`, 'GET')
    }

    async saveScheduleRequest(params: object): Promise<any> {
        return await this.request(`/user/schedule-requests`, 'POST', params)
    }

    async approveScheduleRequest(scheduleRequestUuid: any): Promise<any> {
        return await this.request(`/user/schedule-requests/${scheduleRequestUuid}/approve`, 'POST')
    }

    async rejectScheduleRequest(scheduleRequestUuid: any): Promise<any> {
        return await this.request(`/user/schedule-requests/${scheduleRequestUuid}/reject`, 'POST')
    }
}

export const scheduleRequestService = new ScheduleRequestService()