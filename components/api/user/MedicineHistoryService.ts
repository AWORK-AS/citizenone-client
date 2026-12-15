import BaseAPIService from '@/components/api/BaseAPIService'

class MedicineHistoryService extends BaseAPIService {
    async getMedicineHistories(params: object): Promise<any> {
        return await this.request(`/user/citizen-medicine-histories`, 'GET', params)
    }

    // Roadmap #507: given medicine for the chosen citizens and period, as xlsx/csv.
    async exportGivenMedicine(params: object, onHeaders?: (headers: Headers) => void): Promise<Blob | null> {
        return await this.requestBlob(`/user/citizen-medicine-histories/export`, 'GET', params, onHeaders)
    }

    async getMedicineHistoriesByCitizen(citizenUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-medicine-histories/${citizenUuid}/citizen-medicine-histories/give-medicine`, 'GET', params)
    }

    async getMedicineHistoryByMedicineUuid(medicineUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-medicine-histories/${medicineUuid}/give-medicine`, 'GET', params)
    }

    async saveMedicineHistory(params: object): Promise<any> {
        return await this.request(`/user/citizen-medicine-histories`, 'POST', params)
    }

    async saveAllMedicineHistory(params: object): Promise<any> {
        return await this.request(`/user/citizen-medicine-histories/save/all`, 'POST', params)
    }

    async previewBatchDispenseMedicineHistory(params: object): Promise<any> {
        return await this.request(`/user/citizen-medicine-histories/batch-dispense`, 'POST', { ...params, preview: true })
    }

    async saveBatchDispenseMedicineHistory(params: object): Promise<any> {
        return await this.request(`/user/citizen-medicine-histories/batch-dispense`, 'POST', { ...params, preview: false })
    }

    async undoBatchDispenseMedicineHistory(batchUuid: string): Promise<any> {
        return await this.request(`/user/citizen-medicine-histories/batch-dispense/${batchUuid}`, 'DELETE')
    }

    async updateMedicineHistory(medicineHistoryUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-medicine-histories/${medicineHistoryUuid}`, 'PUT', params)
    }

    async deleteMedicineHistory(medicineHistoryUuid: any): Promise<any> {
        return await this.request(`/user/citizen-medicine-histories/${medicineHistoryUuid}`, 'DELETE')
    }
}

export const medicineHistoryService = new MedicineHistoryService()