import BaseAPIService from '@/components/api/BaseAPIService'

class AuthService extends BaseAPIService {
    async login(params: object): Promise<any> {
        return await this.request(`/auth/login`, 'POST', params)
    }
    
    // Microsoft single sign-on, through the company's own Entra tenant.
    // client=desktop sends the browser back to the desktop app after Microsoft.
    async microsoftSso(email: string, client?: 'desktop'): Promise<any> {
        return await this.request(`/auth/sso/microsoft`, 'GET', client ? { email, client } : { email })
    }

    // MitID for citizens and relatives, through a MitID broker. The callback
    // returns ?mitid_code=, spent with mitidExchange for the same answer as
    // the emailed code (token and user).
    async mitidStatus(): Promise<any> {
        return await this.request(`/auth/mitid/status`, 'GET')
    }

    // lang: the login page's language, so a refusal comes back in it.
    async mitidStart(client?: 'desktop', lang?: string): Promise<any> {
        return await this.request(`/auth/mitid`, 'GET', { ...(client ? { client } : {}), ...(lang ? { lang } : {}) })
    }

    async mitidExchange(code: string): Promise<any> {
        return await this.request(`/auth/mitid/exchange`, 'POST', { code })
    }

    // A signed-in citizen or relative links or unlinks their own MitID.
    async portalMitId(): Promise<any> {
        return await this.request(`/portal/mitid`, 'GET')
    }

    async portalMitIdLink(returnPath: string, client?: 'desktop'): Promise<any> {
        return await this.request(`/portal/mitid/link`, 'POST', client ? { return_path: returnPath, client } : { return_path: returnPath })
    }

    async portalMitIdUnlink(): Promise<any> {
        return await this.request(`/portal/mitid`, 'DELETE')
    }

    // The one-time code the SSO callback hands back, for a login token.
    async ssoExchange(code: string): Promise<any> {
        return await this.request(`/auth/sso/exchange`, 'POST', { code })
    }
  
    // "Create your free account to save your progress": email code, then the pending identity.
    async signupEmail(params: object): Promise<any> {
        return await this.request(`/auth/signup/email`, 'POST', params)
    }

    async signupEmailVerify(email: string, otp: string): Promise<any> {
        return await this.request(`/auth/signup/email/verify`, 'POST', { email, otp })
    }

    async getSignup(signup: string): Promise<any> {
        return await this.request(`/auth/signup/${encodeURIComponent(signup)}`, 'GET')
    }

    async completeSignup(params: object): Promise<any> {
        return await this.request(`/auth/signup/complete`, 'POST', params)
    }

    async googleLogin(): Promise<any> {
        return await this.request(`/auth/google/login`, 'GET')
    }
  
    async verify2faCode(params: object): Promise<any> {
        return await this.request(`/auth/2fa/verify/code`, 'POST', params)
    }

    async register(params: object): Promise<any> {
        return await this.request(`/auth/register`, 'POST', params)
    }

    async registerInvitation(params: object): Promise<any> {
        return await this.request(`/auth/register-invitation`, 'POST', params)
    }

    async logout(): Promise<any> {
        return await this.request(`/auth/logout`, 'POST')
    }

    async forgotPassword(params: object): Promise<any> {
        return await this.request(`/auth/forgot-password`, 'POST', params)
    }

    async verifyResetPassword(token: string): Promise<any> {
        return await this.request(`/auth/verify-token`, 'POST', { token })
    }

    async resetPassword(params: object): Promise<any> {
        return await this.request(`/auth/reset-password`, 'POST', params)
    }

    async setPassword(params: object): Promise<any> {
        return await this.request(`/auth/set-password`, 'POST', params)
    }

    // The signup mail's link when the password was chosen on the form.
    async confirmEmail(token: string): Promise<any> {
        return await this.request(`/auth/confirm-email`, 'POST', { token })
    }

    async verifyEmail(token: any): Promise<any> {
        return await this.request(`/auth/verify-email/${token}`, 'POST')
    }

    // Sign in with a 6-digit code mailed to a portal user. The first call always
    // answers with the same generic message, whether or not a code was sent.
    async requestEmailLoginCode(email: string): Promise<any> {
        return await this.request(`/auth/email-login`, 'POST', { email })
    }

    async verifyEmailLoginCode(params: { email: string, otp: string }): Promise<any> {
        return await this.request(`/auth/email-login/verify`, 'POST', params)
    }

    async verifyIpOtp(params: object): Promise<any> {
        return await this.request(`/auth/verify-ip-otp`, 'POST', params)
    }

    async verifyDeviceOtp(params: object): Promise<any> {
        return await this.request(`/auth/verify-device-otp`, 'POST', params)
    }
}
export const authService = new AuthService()