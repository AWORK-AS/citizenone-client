import BaseAPIService from '@/components/api/BaseAPIService'

class DraftScheduleService extends BaseAPIService {
    async getDraftDutySchedules(params: object): Promise<any> {
        return await this.request(`/user/draft-schedules`, 'GET', params)
    }

    async getScheduleDraft(scheduleUuid: any): Promise<any> {
        return await this.request(`/user/draft-schedules/${scheduleUuid}`, 'GET')
    }

    async saveDraftDutySchedule(params: object): Promise<any> {
        return await this.request(`/user/draft-schedules`, 'POST', params)
    }

    async updateDraftDutySchedule(scheduleUuid: any, params: object): Promise<any> {
        return await this.request(`/user/draft-schedules/${scheduleUuid}`, 'PUT', params)
    }

    async deleteDraftDutySchedule(scheduleUuid: any, params: object = {}): Promise<any> {
        return await this.request(`/user/draft-schedules/${scheduleUuid}`, 'DELETE', params)
    }

    async getDraftDutyScheduleAbsencePercentage(params: object): Promise<any> {
        return await this.request(`/user/draft-schedules/show/percentage`, 'GET', params)
    }

    async getShiftTypesDistribution(params: object): Promise<any> {
        return await this.request(`/user/draft-schedules/employee/shift-distribution`, 'GET', params)
    }

    async copyEmployeeWeeklyDraftDutySchedule(params: object): Promise<any> {
        return await this.request(`/user/draft-schedules/employee/weekly/copy`, 'POST', params)
    }

    async copyMultipleWeeklyDraftDutySchedule(params: object): Promise<any> {
        return await this.request(`/user/draft-schedules/weekly/copy`, 'POST', params)
    }

    async publishSchedule(params: object): Promise<any> {
        return await this.request(`/user/draft-schedules/publish/all`, 'POST', params)
    }

    async getPublishStatus(): Promise<any> {
        return await this.request(`/user/draft-schedules/publish/status`, 'GET')
    }

    async pinSelfToTopOfSchedule(): Promise<any> {
        return await this.request(`/user/draft-schedules/employee/pin`, 'POST')
    }

    async scheduleValidation(params: object): Promise<any> {
        return await this.request(`/user/draft-schedules/schedule/validation`, 'POST', params)
    }

    async getCompensatoryReport(employeeUuid: any, params: object): Promise<any> {
        return await this.request(`/user/draft-schedules/compensatory-time/${employeeUuid}/report`, 'GET', params)
    }

    async getCompensatoryVacationHours(params: object): Promise<any> {
        return await this.request(`/user/draft-schedules/overview/compensatory-vacation-hours`, 'GET', params)
    }

    async getCompanyDraftSummary(): Promise<any> {
        return await this.request(`/user/draft-schedules/company/summary`, 'GET')
    }

    async deleteAllCompanyDraftSchedules(): Promise<any> {
        return await this.request(`/user/draft-schedules/company/all`, 'DELETE')
    }
}

export const draftScheduleService = new DraftScheduleService()