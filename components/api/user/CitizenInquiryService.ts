import BaseAPIService from '@/components/api/BaseAPIService'

class CitizenInquiryService extends BaseAPIService {
    async getInquiries(params: object): Promise<any> {
        return await this.request(`/user/citizen-inquiries`, 'GET', params)
    }

    // The pipeline board, column by column: each stage's true count and its
    // newest cards. With stage + offset it returns the next cards of one column.
    async getBoard(params: object): Promise<any> {
        return await this.request(`/user/citizen-inquiries/board/columns`, 'GET', params)
    }

    async getSelectedInquiry(inquiryUuid: any): Promise<any> {
        return await this.request(`/user/citizen-inquiries/${inquiryUuid}`, 'GET')
    }

    async saveInquiry(params: object): Promise<any> {
        return await this.request(`/user/citizen-inquiries`, 'POST', params)
    }

    async updateInquiry(inquiryUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-inquiries/${inquiryUuid}`, 'PUT', params)
    }

    async getStageHistory(inquiryUuid: any): Promise<any> {
        return await this.request(`/user/citizen-inquiries/${inquiryUuid}/stage-history`, 'GET')
    }

    async updatePipelineStatus(inquiryUuid: any, params: object): Promise<any> {
        return await this.request(`/user/citizen-inquiries/${inquiryUuid}/pipeline-status`, 'PUT', params)
    }

    // Flags that the case needs a consultant recruited. Flagging it tells the
    // recruitment team, once.
    async updateNeedsRecruitment(inquiryUuid: any, needsRecruitment: boolean): Promise<any> {
        return await this.request(`/user/citizen-inquiries/${inquiryUuid}/needs-recruitment`, 'PUT', { needs_recruitment: needsRecruitment })
    }

    // Lost cases over a period: count and lost revenue per reason, and the cases.
    async getLostReport(params: object): Promise<any> {
        return await this.request(`/user/citizen-inquiries/reports/lost`, 'GET', params)
    }

    // Won, lost and still open among the inquiries received in a period.
    async getConversionReport(params: object): Promise<any> {
        return await this.request(`/user/citizen-inquiries/reports/conversion`, 'GET', params)
    }

    async deleteInquiry(inquiryUuid: any): Promise<any> {
        return await this.request(`/user/citizen-inquiries/${inquiryUuid}`, 'DELETE')
    }

    // AW-2026-12233: { citizen_uuid } joins an indsats with the same CPR, { create_new: true } makes a new one
    // anyway. Without either, a 409 lists the indsatser that already have the CPR.
    async convertInquiry(inquiryUuid: any, params: object = {}): Promise<any> {
        return await this.request(`/user/citizen-inquiries/${inquiryUuid}/convert-inquiry`, 'POST', params)
    }

    // Admins release an inquiry linked to the wrong intervention, so it can be converted again (AW-2026-12233).
    async unlinkCitizen(inquiryUuid: string): Promise<any> {
        return await this.request(`/user/citizen-inquiries/${inquiryUuid}/unlink-citizen`, 'PUT')
    }

    // The inquiries an indsats came from (AW-2026-12233); only for those with the Inquiries page.
    async getInquiriesForCitizen(citizenUuid: string): Promise<any> {
        return await this.request(`/user/citizen-inquiries/for-citizen/${citizenUuid}`, 'GET')
    }

    // Won cases that were converted but nobody has been put on yet.
    async getUnassignedConverted(): Promise<any> {
        return await this.request(`/user/citizen-inquiries/unassigned/converted`, 'GET')
    }

    // Without an employee the caller takes the cases; a leader can name someone else.
    // The coordinator role defaults to primary on the server; a role somebody
    // already holds is not moved and comes back in `skipped`.
    async assignSelf(inquiryUuids: string[], employeeUuid: string | null = null, coordinatorRole: string | null = null): Promise<any> {
        return await this.request(`/user/citizen-inquiries/assign/self`, 'POST', {
            inquiry_uuids: inquiryUuids,
            ...(employeeUuid ? { employee_uuid: employeeUuid } : {}),
            ...(coordinatorRole ? { coordinator_role: coordinatorRole } : {}),
        })
    }

    // Crisis Center inquiry specific endpoints
    async getAboutList(): Promise<any> {
        return await this.request(`/user/inquiry-topics/all/list`, 'GET')
    }

    async getAssessmentReasonList(): Promise<any> {
        return await this.request(`/user/inquiry-no-assessment-reasons/all/list`, 'GET')
    }

    async getGuidanceList(): Promise<any> {
        return await this.request(`/user/inquiry-guidances/all/list`, 'GET')
    }

    // Export inquiries
    async exportInquiries(params: object): Promise<any> {
        return await this.request(`/user/citizen-inquiries/export/download`, 'GET', params)
    }
}

export const citizenInquiryService = new CitizenInquiryService()