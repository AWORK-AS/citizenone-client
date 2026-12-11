import BaseAPIService from '@/components/api/BaseAPIService'

class MailEntraService extends BaseAPIService {
    async getMails(params: object): Promise<any> {
        return await this.request(`/user/entra/fetch/emails`, 'GET', params)
    }

    async getSentMails(params: object): Promise<any> {
        return await this.request(`/user/entra/fetch/sent-emails`, 'GET', params)
    }

    /** Arkivér, Slet (to Papirkurv) or Flyt til indbakke; the backend knows the mailbox type. */
    async moveMail(emailId: any, params: { from: string, to: string }): Promise<any> {
        return await this.request(`/user/emails/${encodeURIComponent(emailId)}/move`, 'PUT', params)
    }

    /** Several at once, or one; each moved mail's new id comes back for "Fortryd". */
    async moveMails(ids: string[], params: { from: string, to: string }): Promise<any> {
        return await this.request(`/user/emails/move`, 'PUT', { uids: ids, ...params })
    }

    /** "Tøm papirkurven". */
    async emptyTrash(): Promise<any> {
        return await this.request(`/user/emails/trash/empty`, 'DELETE')
    }

    /** Only from Papirkurv. */
    async deleteForever(emailId: any): Promise<any> {
        return await this.request(`/user/emails/${encodeURIComponent(emailId)}/forever`, 'DELETE')
    }

    async markUnread(emailId: any): Promise<any> {
        return await this.request(`/user/entra/${emailId}/mark-as-unread`, 'PUT')
    }

    async readMail(emailId: any): Promise<any> {
        return await this.request(`/user/entra/${emailId}/mark-as-read`, 'PUT')
    }

    async replyMail(emailId: any, params: object): Promise<any> {
        return await this.request(`/user/entra/${emailId}/send-reply`, 'POST', params)
    }

    async forwardMail(emailId: any, params: object): Promise<any> {
        return await this.request(`/user/entra/${emailId}/forward`, 'POST', params)
    }

    async downloadAttachment(params: object): Promise<any> {
        return await this.request(`/user/entra/attachment/download`, 'GET', params)
    }
}
export const mailEntraService = new MailEntraService()