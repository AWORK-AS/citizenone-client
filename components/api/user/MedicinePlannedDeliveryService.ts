import BaseAPIService from '@/components/api/BaseAPIService'

class MedicinePlannedDeliveryService extends BaseAPIService {
    async createPlannedDelivery(citizenMedicineUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-medicines/${citizenMedicineUuid}/planned-deliveries`, 'POST', params)
    }

    // Roadmap #624: one delivery covering several medicines (all-or-nothing).
    async createBulk(params: object): Promise<any> {
        return await this.request('/user/citizen-medicines/planned-deliveries/bulk', 'POST', params)
    }

    // Scheduled quantity per medicine for a period, to pre-fill amounts.
    async suggest(params: object): Promise<any> {
        return await this.request('/user/citizen-medicines/planned-deliveries/suggest', 'POST', params)
    }

    async listForCitizen(citizenUuid: any): Promise<any> {
        return await this.request(`/user/citizen-medicines/planned-deliveries/citizen/${citizenUuid}`, 'GET')
    }

    async adjust(deliveryUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-medicines/planned-deliveries/${deliveryUuid}`, 'PUT', params)
    }
}

export const medicinePlannedDeliveryService = new MedicinePlannedDeliveryService()
