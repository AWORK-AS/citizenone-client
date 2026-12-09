import BaseAPIService from '@/components/api/BaseAPIService'

/**
 * Tilbud i CitizenOne, the customer's side: offers CitizenOne sales sent to
 * this company. Only Admins see them; the API refuses everyone else.
 */
class CustomerOfferService extends BaseAPIService {
    async list(): Promise<any> {
        return await this.request('/user/offers', 'GET')
    }

    async show(uuid: string): Promise<any> {
        return await this.request(`/user/offers/${uuid}`, 'GET')
    }

    /** Sends a six-digit code to the signed-in admin's email. */
    async requestCode(uuid: string): Promise<any> {
        return await this.request(`/user/offers/${uuid}/code`, 'POST')
    }

    async accept(uuid: string, params: { version: number; accept_terms: boolean; code: string }): Promise<any> {
        return await this.request(`/user/offers/${uuid}/accept`, 'POST', params)
    }

    /** MitID Erhverv instead of the code: answers `{ url }`, the broker's page; it sends the person back to return_path. */
    async mitid(uuid: string, params: { version: number; accept_terms: boolean; return_path: string }): Promise<any> {
        return await this.request(`/user/offers/${uuid}/mitid`, 'POST', params)
    }

    async decline(uuid: string, reason: string | null): Promise<any> {
        return await this.request(`/user/offers/${uuid}/decline`, 'POST', { reason })
    }

    async messages(uuid: string): Promise<any> {
        return await this.request(`/user/offers/${uuid}/messages`, 'GET')
    }

    async postMessage(uuid: string, body: string): Promise<any> {
        return await this.request(`/user/offers/${uuid}/messages`, 'POST', { body })
    }

    /** An accepted card offer: starts the Nexi checkout, answers `{ payment_id, amount }`. */
    async pay(uuid: string): Promise<any> {
        return await this.request(`/user/offers/${uuid}/pay`, 'POST')
    }

    async verifyPayment(uuid: string, paymentId: string): Promise<any> {
        return await this.request(`/user/offers/${uuid}/pay/verify`, 'POST', { payment_id: paymentId })
    }

    async receipt(uuid: string): Promise<Blob | null> {
        return await this.requestBlob(`/user/offers/${uuid}/receipt`, 'GET')
    }
}

export const customerOfferService = new CustomerOfferService()
