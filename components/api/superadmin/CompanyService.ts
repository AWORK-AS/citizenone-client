import BaseAPIService from '@/components/api/BaseAPIService'

class CompanyService extends BaseAPIService {
    async getCompanies(params: object): Promise<any> {
        return await this.request(`/superadmin/companies`, 'GET', params)
    }

    async getCompany(companyUuid: any): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}`, 'GET')
    }

    async saveCompany(params: object): Promise<any> {
        return await this.request(`/superadmin/companies`, 'POST', params)
    }

    async updateCompany(companyUuid: any, params: object): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}`, 'PUT', params)
    }

    /** Dedicated endpoint (manage_financials). 422 when another company already uses the number. */
    async updateEconomicCustomerNumber(companyUuid: any, economicCustomerNumber: number | null): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/economic-customer-number`, 'PUT', {
            economic_customer_number: economicCustomerNumber,
        })
    }

    async activateDeactiveCompany(companyUuid: any, params: object): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/update-status`, 'PUT', params)
    }

    async getCompanyApps(companyUuid: any, params: object): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/apps`, 'GET', params)
    }

    // Every company that ordered FMK and how far its setup has come.
    async getFmkSetups(): Promise<any> {
        return await this.request(`/superadmin/fmk-setups`, 'GET')
    }

    // Orders FMK for the customer: raises the invoice for the setup.
    async orderFmkSetup(companyUuid: any): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/fmk-setup`, 'POST')
    }

    // Status none/awaiting_payment/ordered/live, and "FMK klar" marks it live.
    async getFmkStatus(companyUuid: any): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/fmk-status`, 'GET')
    }

    async markFmkLive(companyUuid: any): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/fmk-live`, 'POST')
    }

    async getInvoicesPerCompany(companyUuid: any, params: object): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/invoices`, 'GET', params)
    }

    async importCompanies(params: object): Promise<any> {
        return await this.request(`/superadmin/imports`, 'POST', params)
    }

    async downloadTemplate(): Promise<any> {
        return await this.request(`/superadmin/imports/download/template`, 'GET')
    }

    async downloadCompanies(params: object): Promise<any> {
        return await this.request(`/superadmin/companies/download/report`, 'GET', params)
    }

    // Impersonate: log in as this company's admin account
    async impersonateCompany(companyUuid: any): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/impersonate`, 'POST')
    }

    // Send a "update your payment card" email link to the company
    async sendCardUpdateLink(companyUuid: any): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/send-card-update-link`, 'POST')
    }
}

export const companyService = new CompanyService()
