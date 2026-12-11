import BaseAPIService from '@/components/api/BaseAPIService'

class MailSettingService extends BaseAPIService {
    async getMailSettings(): Promise<any> {
        return await this.request(`/user/email-settings`, 'GET')
    }

    async saveUpdateMailSettings(params: object): Promise<any> {
        return await this.request(`/user/email-settings`, 'POST', params)
    }

    // Removes the signed-in user's own mailbox connection.
    async disconnectMailSettings(): Promise<any> {
        return await this.request(`/user/email-settings`, 'DELETE')
    }

    // Every mailbox the user has connected; one of them is active.
    async listAccounts(): Promise<any> {
        return await this.request(`/user/email-accounts`, 'GET')
    }

    async activateAccount(uuid: string): Promise<any> {
        return await this.request(`/user/email-accounts/${uuid}/activate`, 'PUT')
    }

    async microsoftCallback(params: object): Promise<any> {
        return await this.request(`/user/entra/auth/microsoft/callback`, 'POST', params)
    }
}
export const mailSettingService = new MailSettingService()