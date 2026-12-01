import BaseAPIService from '@/components/api/BaseAPIService'

/** Real finance figures from the API. Needs view_financials. */
class FinanceService extends BaseAPIService {
    /** The finance page for a window (date_from, date_to): MRR, invoices, customers, plans, top customers. */
    async getOverview(params: Record<string, string>): Promise<any> {
        return await this.request('/superadmin/finance/overview', 'GET', params)
    }

    /** Contract MRR split by card, invoice, Leverandørservice and e-conomic, with the customers in each. */
    async getPaymentMethods(): Promise<any> {
        return await this.request('/superadmin/finance/payment-methods', 'GET')
    }
}

export const financeService = new FinanceService()
