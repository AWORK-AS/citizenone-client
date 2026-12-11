import BaseAPIService from '@/components/api/BaseAPIService'

class MailSMTPService extends BaseAPIService {
    async getMails(params: object): Promise<any> {
        return await this.request(`/user/emails`, 'GET', params)
    }

    async getSecuredMails(params: object): Promise<any> {
        return await this.request(`/user/encrypted-emails`, 'GET', params)
    }

    async getSentMails(params: object): Promise<any> {
        return await this.request(`/user/emails/sent/list`, 'GET', params)
    }

    async getMail(emailUuid: any): Promise<any> {
        return await this.request(`/user/emails/${emailUuid}`, 'GET')
    }

    async sendMail(params: object): Promise<any> {
        return await this.request(`/user/emails`, 'POST', params)
    }

    async deleteMail(emailUuid: any): Promise<any> {
        return await this.request(`/user/emails/${emailUuid}`, 'DELETE')
    }

    async replyMail(emailUid: any, params: object): Promise<any> {
        return await this.request(`/user/emails/${emailUid}/send-reply`, 'POST', params)
    }

    async replySecuredMail(emailUuid: any, params: object): Promise<any> {
        return await this.request(`/user/encrypted-emails/${emailUuid}/send-reply`, 'POST', params)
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

    async markUnread(emailUid: any, folder: string = 'inbox'): Promise<any> {
        return await this.request(`/user/emails/${emailUid}/mark-unread?folder=${folder}`, 'PUT')
    }

    async readMail(emailUid: any, folder: string = 'inbox'): Promise<any> {
        return await this.request(`/user/emails/${emailUid}/mark-read?folder=${folder}`, 'PUT')
    }

    async readSecuredMail(emailUuid: any): Promise<any> {
        return await this.request(`/user/encrypted-emails/${emailUuid}/mark-read`, 'PUT')
    }

    async forwardMail(emailUid: any, params: object): Promise<any> {
        return await this.request(`/user/emails/${emailUid}/forward`, 'POST', params)
    }

    async downloadAttachment(params: object): Promise<any> {
        return await this.request(`/user/emails/attachment/download`, 'GET', params)
    }
}
export const mailSMTPService = new MailSMTPService()