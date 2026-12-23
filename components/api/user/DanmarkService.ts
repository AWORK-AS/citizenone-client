import BaseAPIService from '@/components/api/BaseAPIService'

/** Sygeforsikringen "danmark": settings, ydelser and the bill for an invoice. */
class DanmarkService extends BaseAPIService {
    async getSettings(): Promise<any> {
        return await this.request(`/user/danmark-settings`, 'GET')
    }

    async updateSettings(params: object): Promise<any> {
        return await this.request(`/user/danmark-settings`, 'PUT', params)
    }

    /** One ydernummer per licence of the app. */
    async createProviderNumber(params: object): Promise<any> {
        return await this.request(`/user/danmark-provider-numbers`, 'POST', params)
    }

    async updateProviderNumber(uuid: string, params: object): Promise<any> {
        return await this.request(`/user/danmark-provider-numbers/${uuid}`, 'PUT', params)
    }

    async deleteProviderNumber(uuid: string): Promise<any> {
        return await this.request(`/user/danmark-provider-numbers/${uuid}`, 'DELETE')
    }

    /** Has the clinic approved CitizenOne in d-service to report on this ydernummer? */
    async checkPermission(uuid: string): Promise<any> {
        return await this.request(`/user/danmark-provider-numbers/${uuid}/check-permission`, 'POST')
    }

    async getTreatmentTypes(): Promise<any> {
        return await this.request(`/user/danmark/treatment-types`, 'GET')
    }

    /** Whether the patient wants bills sent to danmark, who took the answer and when. */
    async getConsent(citizenUuid: string): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/danmark-consent`, 'GET')
    }

    async updateConsent(citizenUuid: string, given: boolean): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/danmark-consent`, 'PUT', { given })
    }

    /** What would be sent for the invoice, what stops it, and what was sent before. */
    async getInvoice(invoiceUuid: string): Promise<any> {
        return await this.request(`/user/citizen-invoices/${invoiceUuid}/danmark`, 'GET')
    }

    /** Treatment dates, other payer and grant for this one bill. */
    async updateInvoice(invoiceUuid: string, params: object): Promise<any> {
        return await this.request(`/user/citizen-invoices/${invoiceUuid}/danmark`, 'PUT', params)
    }

    /** The grants the patient has that the clinic may bill against. */
    async getGrants(invoiceUuid: string, providerUuid: string | null = null): Promise<any> {
        const query = providerUuid ? `?provider_uuid=${providerUuid}` : ''

        return await this.request(`/user/citizen-invoices/${invoiceUuid}/danmark/grants${query}`, 'GET')
    }

    async submit(invoiceUuid: string, providerUuid: string | null = null, confirmIdentical = false): Promise<any> {
        return await this.request(`/user/citizen-invoices/${invoiceUuid}/danmark`, 'POST', {
            ...(providerUuid ? { provider_uuid: providerUuid } : {}),
            ...(confirmIdentical ? { confirm_identical: true } : {}),
        })
    }

    /** For a bill that got no answer: did it reach danmark? */
    async settle(invoiceUuid: string, received: boolean): Promise<any> {
        return await this.request(`/user/citizen-invoices/${invoiceUuid}/danmark/settle`, 'POST', { received })
    }

    async refresh(invoiceUuid: string): Promise<any> {
        return await this.request(`/user/citizen-invoices/${invoiceUuid}/danmark/refresh`, 'POST')
    }
}

export const danmarkService = new DanmarkService()
