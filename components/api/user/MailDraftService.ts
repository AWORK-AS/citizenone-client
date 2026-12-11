import BaseAPIService from '@/components/api/BaseAPIService'

export type MailDraftKind = 'new' | 'reply' | 'forward'
export type MailProvider = 'smtp' | 'entra'

export type MailDraft = {
    uuid: string
    kind: MailDraftKind
    provider: MailProvider
    source_folder: string | null
    source_uid: string | null
    source_subject: string | null
    source_from: string | null
    recipients: string[]
    subject: string | null
    content: string | null
    updated_at: string
}

class MailDraftService extends BaseAPIService {
    async getDrafts(params: object = {}): Promise<any> {
        return await this.request(`/user/mail-drafts`, 'GET', params)
    }

    async getDraftForSource(params: { kind: MailDraftKind; provider: MailProvider; source_uid: string; source_folder?: string }): Promise<any> {
        return await this.request(`/user/mail-drafts/for-source`, 'GET', params)
    }

    async createDraft(params: object): Promise<any> {
        return await this.request(`/user/mail-drafts`, 'POST', params)
    }

    async updateDraft(uuid: string, params: object): Promise<any> {
        return await this.request(`/user/mail-drafts/${uuid}`, 'PUT', params)
    }

    async deleteDraft(uuid: string): Promise<any> {
        return await this.request(`/user/mail-drafts/${uuid}`, 'DELETE')
    }
}

export const mailDraftService = new MailDraftService()
