import BaseAPIService from '@/components/api/BaseAPIService'

class CompanyReferralService extends BaseAPIService {
    async getOverview(params: object): Promise<any> {
        return await this.request(`/superadmin/company-referrals`, 'GET', params)
    }

    async settleCredit(uuid: string, params: { status: 'applied' | 'void', note: string }): Promise<any> {
        return await this.request(`/superadmin/referral-credits/${uuid}`, 'PATCH', params)
    }

    // DropOne (Roadmap #65): take a referrer's extra storage back.
    async voidStorageBonus(referralUuid: string, params: { note: string }): Promise<any> {
        return await this.request(`/superadmin/company-referrals/${referralUuid}/storage-bonus`, 'PATCH', { status: 'void', ...params })
    }
}

export const superadminCompanyReferralService = new CompanyReferralService()
