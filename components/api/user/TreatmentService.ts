import BaseAPIService from '@/components/api/BaseAPIService'

class TreatmentService extends BaseAPIService {
    async getTreatments(params: object): Promise<any> {
        return await this.request(`/user/treatments`, 'GET', params)
    }

    // Roadmap #626: treatments across all the company's citizens, plus active/overdue/completed counts.
    async getCompanyTreatments(params: object): Promise<any> {
        return await this.request(`/user/treatments/company/list`, 'GET', params)
    }

    async saveTreatment(params: object): Promise<any> {
        return await this.request(`/user/treatments`, 'POST', params)
    }

    async updateTreatment(treatmentUuid: any, params: object): Promise<any> {
        return await this.request(`/user/treatments/${treatmentUuid}`, 'PUT', params)
    }

    async deleteTreatment(treatmentUuid: any): Promise<any> {
        return await this.request(`/user/treatments/${treatmentUuid}`, 'DELETE')
    }

    async downloadTreatments(params: object): Promise<any> {
        return await this.requestBlob(`/user/treatments/overview/download`, 'GET', params)
    }
}

export const treatmentService = new TreatmentService()