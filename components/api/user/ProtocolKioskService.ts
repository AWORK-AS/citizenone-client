import BaseAPIService from '@/components/api/BaseAPIService'

/** Roadmap #397: the check-in tablets (card scanner kiosks) of the company, admin side. */
class ProtocolKioskService extends BaseAPIService {
    async getKiosks(): Promise<any> {
        return await this.request(`/user/protocol-kiosks`, 'GET')
    }

    /** Answers with the token, which is shown once and never stored in clear. */
    async createKiosk(params: object): Promise<any> {
        return await this.request(`/user/protocol-kiosks`, 'POST', params)
    }

    async renewToken(uuid: string): Promise<any> {
        return await this.request(`/user/protocol-kiosks/${uuid}/token`, 'POST')
    }

    async deleteKiosk(uuid: string): Promise<any> {
        return await this.request(`/user/protocol-kiosks/${uuid}`, 'DELETE')
    }
}

export const protocolKioskService = new ProtocolKioskService()
