import BaseAPIService from '@/components/api/BaseAPIService'

class InterventionHoursService extends BaseAPIService {
    async getInterventionHours(params: any): Promise<any> {
        return await this.request(`/user/citizen-care-hours`, 'GET', params)
    }

    async getAllInterventionHours(params: any): Promise<any> {
        return await this.request(`/user/citizen-care-hours/all/list`, 'GET', params)
    }

    async getByEmployeeInterventionHours(employeeUuid: any, params: any): Promise<any> {
        return await this.request(`/user/citizen-care-hours/employee/${employeeUuid}`, 'GET', params)
    }

    async saveInterventionHours(params: object): Promise<any> {
        return await this.request(`/user/citizen-care-hours`, 'POST', params)
    }

    async updateInterventionHours(interventionHoursUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-care-hours/${interventionHoursUuid}`, 'PUT', params)
    }

    async deleteInterventionHours(interventionHoursUuid: any): Promise<any> {
        return await this.request(`/user/citizen-care-hours/${interventionHoursUuid}`, 'DELETE')
    }

    /** Reject instead of delete: kept for the audit trail, out of exports and billing. */
    async rejectInterventionHours(interventionHoursUuid: any, params: { reason: string }): Promise<any> {
        return await this.request(`/user/citizen-care-hours/${interventionHoursUuid}/reject`, 'POST', params)
    }

    async downloadInterventionHours(params: object): Promise<any> {
        return await this.request(`/user/citizen-care-hours/download/reports`, 'GET', params)
    }

    async downloadInterventionHoursReport(params: object): Promise<any> {
        return await this.request(`/user/citizen-care-hours/download/all/reports`, 'GET', params)
    }

    async downloadInterventionHoursEmployeeReport(employeeUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-care-hours/download/employee/${employeeUuid}/reports`, 'GET', params)
    }

    // The hour types a hand-made registration can take; empty unless the
    // company switched them on.
    async getHourTypes(): Promise<any> {
        return await this.request(`/user/citizen-care-hours/hour-types/list`, 'GET')
    }

    async getContributionMargin(citizenUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-care-hours/${citizenUuid}/contribution-margin`, 'GET', params)
    }

    // Registered hours per type, and per employee against their shifts.
    async getOverview(citizenUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-care-hours/${citizenUuid}/overview`, 'GET', params)
    }

    // Hours migrated from the previous system, per month and hour type. Admins only.
    async getHistory(citizenUuid: any): Promise<any> {
        return await this.request(`/user/citizen-care-hours/${citizenUuid}/history`, 'GET')
    }

    async getTimeAccount(citizenUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-care-hours/${citizenUuid}/summary-hours`, 'GET', params)
    }

    // The citizen's hours a week split on the employees, for the week of params.date.
    async getDistribution(citizenUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-care-hours/${citizenUuid}/distribution`, 'GET', params)
    }

    async checkin(citizenUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-care-hours/${citizenUuid}/time-in`, 'POST', params)
    }

    async checkout(citizenUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-care-hours/${citizenUuid}/time-out`, 'POST', params)
    }
}

export const interventionHoursService = new InterventionHoursService()