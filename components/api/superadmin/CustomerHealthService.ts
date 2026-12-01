import BaseAPIService from '@/components/api/BaseAPIService'

/**
 * Customer health: who uses what, who is drifting, how new customers get
 * started. Counts and dates only. Both need view_companies.
 */
class CustomerHealthService extends BaseAPIService {
    async getOverview(): Promise<any> {
        return await this.request('/superadmin/customer-health', 'GET')
    }

    async getCompanyUsage(companyUuid: string): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/usage`, 'GET')
    }
}

export const customerHealthService = new CustomerHealthService()
