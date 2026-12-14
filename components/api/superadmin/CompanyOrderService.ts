import BaseAPIService from '@/components/api/BaseAPIService'

/**
 * Superadmin orders: several lines, one invoice, one fee, one e-conomic
 * draft for finance to book and send.
 */
class CompanyOrderService extends BaseAPIService {
    async list(params: object): Promise<any> {
        return await this.request(`/superadmin/company-orders`, 'GET', params)
    }

    async products(companyUuid: string): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/orders/products`, 'GET')
    }

    async create(companyUuid: string, params: object = {}): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/orders`, 'POST', params)
    }

    async show(orderUuid: string): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}`, 'GET')
    }

    async setTerm(orderUuid: string, term: string): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}`, 'PATCH', { term })
    }

    async addLine(orderUuid: string, params: object): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/lines`, 'POST', params)
    }

    async updateLine(orderUuid: string, lineUuid: string, quantity: number): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/lines/${lineUuid}`, 'PATCH', { quantity })
    }

    /** 0 removes the discount; above 0 needs a reason. */
    async setDiscount(orderUuid: string, lineUuid: string, params: { discount_percent: number; discount_reason: string | null; discount_on_renewal: boolean }): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/lines/${lineUuid}/discount`, 'PUT', params)
    }

    async removeLine(orderUuid: string, lineUuid: string): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/lines/${lineUuid}`, 'DELETE')
    }

    async complete(orderUuid: string): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/complete`, 'POST')
    }

    async retry(orderUuid: string): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/retry`, 'POST')
    }

    /** A new draft with this order's lines and discounts, for the same customer or `companyUuid`. */
    async copy(orderUuid: string, companyUuid: string | null = null): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/copy`, 'POST', companyUuid ? { company_uuid: companyUuid } : {})
    }

    async cancel(orderUuid: string): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/cancel`, 'POST')
    }

    /* Tilbud i CitizenOne: the order sent to the customer as an offer. */

    /** The company's administrators an offer can go to. */
    async offerRecipients(companyUuid: string): Promise<any> {
        return await this.request(`/superadmin/companies/${companyUuid}/offer-recipients`, 'GET')
    }

    /** The offer as the customer will see it; nothing is saved or sent. */
    async previewOffer(orderUuid: string, params: object): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/offer/preview`, 'POST', params)
    }

    async sendOffer(orderUuid: string, params: object): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/offer/send`, 'POST', params)
    }

    async extendOffer(orderUuid: string, expiresOn: string): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/offer/extend`, 'POST', { expires_on: expiresOn })
    }

    /** Back to a draft; the customer's link stops working. */
    async withdrawOffer(orderUuid: string): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/offer/withdraw`, 'POST')
    }

    async offerMessages(orderUuid: string): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/offer/messages`, 'GET')
    }

    async postOfferMessage(orderUuid: string, body: string): Promise<any> {
        return await this.request(`/superadmin/company-orders/${orderUuid}/offer/messages`, 'POST', { body })
    }

    /** Customer messages not read yet on the offers I sent. */
    async offerUnreadCount(): Promise<any> {
        return await this.request(`/superadmin/offers/unread-count`, 'GET')
    }

    async offerReceipt(orderUuid: string): Promise<Blob | null> {
        return await this.requestBlob(`/superadmin/company-orders/${orderUuid}/offer/receipt`, 'GET')
    }
}

export const companyOrderService = new CompanyOrderService()
