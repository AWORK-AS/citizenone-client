import BaseAPIService from '@/components/api/BaseAPIService'

// AW-2026-11672: an employee's own shifts on their own citizens (manage_own_schedule).
class OwnShiftService extends BaseAPIService {
    async getOwnShifts(params: object = {}): Promise<any> {
        return await this.request(`/user/my-shifts`, 'GET', params)
    }

    async getOptions(): Promise<any> {
        return await this.request(`/user/my-shifts/options`, 'GET')
    }

    async createOwnShift(params: object): Promise<any> {
        return await this.request(`/user/my-shifts`, 'POST', params)
    }

    async moveOwnShift(shiftUuid: string, params: object): Promise<any> {
        return await this.request(`/user/my-shifts/${shiftUuid}`, 'PUT', params)
    }

    async cancelOwnShift(shiftUuid: string): Promise<any> {
        return await this.request(`/user/my-shifts/${shiftUuid}`, 'DELETE')
    }
}

export const ownShiftService = new OwnShiftService()
