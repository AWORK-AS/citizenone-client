/**
 * API client for an offer sent to a company's authorised signatory (tegnings-
 * berettiget) who may have no CitizenOne login. Like PublicFormLinkClient it
 * does NOT extend BaseAPIService: no stored Bearer token rides along and a 401
 * never logs anyone out. The token in the URL finds the offer; a code sent to
 * the signatory's email opens a short session (header X-Offer-Session).
 */
export class PublicOfferLinkClient {
    private apiBaseURL: string

    private token: string

    session: string | null = null

    constructor(apiBaseURL: string, token: string) {
        this.apiBaseURL = apiBaseURL.replace(/\/$/, '')
        this.token = token
    }

    private get base(): string {
        return `/offer-links/${encodeURIComponent(this.token)}`
    }

    /** Sends a code to the signatory; returns the masked address. */
    async requestCode(): Promise<any> {
        return this.request(`${this.base}/code`, 'POST')
    }

    async verify(code: string): Promise<any> {
        const response = await this.request(`${this.base}/verify`, 'POST', { code })
        this.session = response?.data?.session ?? null
        return response
    }

    async show(): Promise<any> {
        return this.request(this.base)
    }

    async accept(version: number, acceptTerms: boolean): Promise<any> {
        return this.request(`${this.base}/accept`, 'POST', { version, accept_terms: acceptTerms })
    }

    /** MitID Erhverv instead of the code: answers `{ url }`, the broker's page. */
    async mitid(version: number, acceptTerms: boolean, returnPath: string): Promise<any> {
        return this.request(`${this.base}/mitid`, 'POST', { version, accept_terms: acceptTerms, return_path: returnPath })
    }

    async decline(reason: string | null): Promise<any> {
        return this.request(`${this.base}/decline`, 'POST', { reason })
    }

    async messages(): Promise<any> {
        return this.request(`${this.base}/messages`)
    }

    async postMessage(body: string): Promise<any> {
        return this.request(`${this.base}/messages`, 'POST', { body })
    }

    async pay(): Promise<any> {
        return this.request(`${this.base}/pay`, 'POST')
    }

    async verifyPayment(paymentId: string): Promise<any> {
        return this.request(`${this.base}/pay/verify`, 'POST', { payment_id: paymentId })
    }

    async receipt(): Promise<Blob> {
        const response = await fetch(`${this.apiBaseURL}${this.base}/receipt`, {
            credentials: 'omit',
            headers: this.headers(),
        })

        if (!response.ok) {
            const data = await response.json().catch(() => ({}))
            throw { status: response.status, message: data?.message, code: data?.code }
        }

        return response.blob()
    }

    private headers(): Record<string, string> {
        const headers: Record<string, string> = { 'Content-Type': 'application/json', 'Accept': 'application/json' }
        if (this.session) headers['X-Offer-Session'] = this.session
        return headers
    }

    private async request(path: string, method: string = 'GET', body?: object): Promise<any> {
        const response = await fetch(`${this.apiBaseURL}${path}`, {
            method,
            credentials: 'omit',
            headers: this.headers(),
            body: body ? JSON.stringify(body) : undefined,
        })

        const data = await response.json().catch(() => ({}))

        if (!response.ok) {
            throw { status: response.status, message: data?.message, code: data?.code, errors: data?.errors }
        }

        return data
    }
}
