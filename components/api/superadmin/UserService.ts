import BaseAPIService from '@/components/api/BaseAPIService'

class UserService extends BaseAPIService {
    async getUsers(params: object): Promise<any> {
        return await this.request(`/superadmin/users`, 'GET', params)
    }

    async getUser(userUuid: any): Promise<any> {
        return await this.request(`/superadmin/users/${userUuid}`, 'GET')
    }

    async saveUser(params: object): Promise<any> {
        return await this.request(`/superadmin/users`, 'POST', params)
    }

    async updateUser(userUuid: any, params: object): Promise<any> {
        return await this.request(`/superadmin/users/${userUuid}`, 'PUT', params)
    }

    async deleteUser(userUuid: any): Promise<any> {
        return await this.request(`/superadmin/users/${userUuid}`, 'DELETE')
    }

    // Own 2FA setup (QR + manual key), then the first code turns it on.
    async getTwoFactorSetup(): Promise<any> {
        return await this.request(`/superadmin/2fa/setup`, 'GET')
    }

    async confirmTwoFactor(params: { code: string }): Promise<any> {
        return await this.request(`/superadmin/2fa/confirm`, 'POST', params)
    }

    // A colleague who lost their phone; needs manage_team, never oneself.
    async resetTwoFactor(userUuid: any): Promise<any> {
        return await this.request(`/superadmin/users/${userUuid}/reset-2fa`, 'POST')
    }

    /** Own name and phone: every colleague, whatever their role. */
    async updateMe(params: { firstname: string; lastname: string; phone: string | null }): Promise<any> {
        return await this.request(`/superadmin/me`, 'PUT', params)
    }

    /** Own photo: the face customers see on the offers this colleague sends. */
    async uploadMyPhoto(photo: File): Promise<any> {
        const form = new FormData()
        form.append('photo', photo)
        return await this.requestFormData(`/superadmin/me/photo`, form)
    }

    /** A colleague's photo (manage_team). */
    async uploadUserPhoto(userUuid: string, photo: File): Promise<any> {
        const form = new FormData()
        form.append('photo', photo)
        return await this.requestFormData(`/superadmin/users/${userUuid}/photo`, form)
    }

    async getCurrentUser(): Promise<any> {
        return await this.request(`/superadmin`, 'GET')
    }
}

export const userService = new UserService()