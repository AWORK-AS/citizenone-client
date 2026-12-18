import BaseAPIService from '@/components/api/BaseAPIService'

class CitizenProtocolService extends BaseAPIService {
    async getCitizenProtocols(params: object): Promise<any> {
        return await this.request(`/user/citizen-protocols`, 'GET', params)
    }

    async updateCitizenProtocol(citizenProtocolUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-protocols/${citizenProtocolUuid}`, 'PUT', params)
    }

    // Roadmap #200: one more absence on the same day's entry.
    async addCitizenProtocolAbsence(citizenProtocolUuid: string, params: object): Promise<any> {
        return await this.request(`/user/citizen-protocols/${citizenProtocolUuid}/absences`, 'POST', params)
    }

    async removeCitizenProtocolAbsence(citizenProtocolUuid: string, absenceUuid: string): Promise<any> {
        return await this.request(`/user/citizen-protocols/${citizenProtocolUuid}/absences/${absenceUuid}`, 'DELETE')
    }

    async deleteCitizenProtocol(citizenProtocolUuid: any): Promise<any> {
        return await this.request(`/user/citizen-protocols/${citizenProtocolUuid}`, 'DELETE')
    }

    async downloadCitizenProtocol(citizenProtocolUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-protocols/${citizenProtocolUuid}/download`, 'GET', params)
    }

    // Attendance — check-in/out
    async checkInCitizen(citizenProtocolUuid: string, params: object = {}): Promise<any> {
        return await this.request(`/user/citizen-protocols/${citizenProtocolUuid}`, 'PUT', params)
    }

    async checkOutCitizen(citizenProtocolUuid: string, params: object = {}): Promise<any> {
        return await this.request(`/user/citizen-protocols/${citizenProtocolUuid}`, 'PUT', params)
    }

    // Attendance — reports
    async getWeeklyAttendanceReport(params: object): Promise<any> {
        return await this.request(`/user/attendance-reports/weekly`, 'GET', params)
    }

    // Attendance and absence per citizen and department, as an .xlsx file.
    async exportAttendance(params: object): Promise<Blob | null> {
        return await this.requestBlob(`/user/attendance-reports/export`, 'GET', params)
    }

    async getMonthlyAttendanceReport(params: object): Promise<any> {
        return await this.request(`/user/attendance-reports/monthly`, 'GET', params)
    }
}

export const citizenProtocolService = new CitizenProtocolService()