import BaseAPIService from '@/components/api/BaseAPIService'

/** WebReq lab requisitions: open WebReq for a citizen, register orders, mark answers. */
class WebReqService extends BaseAPIService {
    async getSettings(): Promise<any> {
        return await this.request('/user/webreq-settings', 'GET')
    }

    async saveSettings(settings: object): Promise<any> {
        return await this.request('/user/webreq-settings', 'PUT', settings)
    }

    /** The WebReq address and the citizen's CPR number to paste there. Logged. */
    async open(citizenUuid: string): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/webreq/open`, 'POST')
    }

    async orders(citizenUuid: string): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/webreq/orders`, 'GET')
    }

    async openOrders(): Promise<any> {
        return await this.request('/user/webreq/open-orders', 'GET')
    }

    async register(citizenUuid: string, payload: object): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/webreq/orders`, 'POST', payload)
    }

    async answer(citizenUuid: string, orderUuid: string, answerNote: string | null): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/webreq/orders/${orderUuid}/answer`, 'POST', { answer_note: answerNote || null })
    }
}

export const webReqService = new WebReqService()
