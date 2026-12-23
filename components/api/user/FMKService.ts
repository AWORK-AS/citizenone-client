import BaseAPIService from '@/components/api/BaseAPIService'

class FMKService extends BaseAPIService {
    /** The citizen's FMK medicine card lined up with their CitizenOne medicines. */
    /** includeWithdrawn: also withdrawn and expired drug medications (GK 3.9). */
    async getMedicineCard(citizenUuid: string, includeWithdrawn = false): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/medicine-card`, 'GET', includeWithdrawn ? { include_withdrawn: 1 } : undefined)
    }

    /** Takes a drug medication from FMK over into CitizenOne (as a draft). */
    /** GK 4.3: the card including privacy-marked medication, on the citizen's consent or værdispring. */
    async getMedicineCardWithNegativeConsent(citizenUuid: string, reason: 'consent' | 'emergency'): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/medicine-card/negative-consent`, 'POST', { reason })
    }

    /** GK 7.3: the dose dispensing card, current and coming periods (only when staff ask). */
    async getDoseDispensingCard(citizenUuid: string): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/dose-dispensing-card`, 'GET')
    }

    /** The citizen in the CPR register with their own GP (Det Gode CPR-opslag via NSP). */
    async getCprPerson(citizenUuid: string): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/cpr-person`, 'GET')
    }

    /** GK 16.3: prescription requests sent for the citizen. */
    async getPrescriptionRequests(citizenUuid: string): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/prescription-requests`, 'GET')
    }

    /** GK 16.1: ask a doctor for a new prescription for one drug medication. */
    async requestPrescription(citizenUuid: string, payload: object): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/prescription-requests`, 'POST', payload)
    }

    /** GK 16.4: cancel an own request ("Receptanmodning fortrudt"). */
    async cancelPrescriptionRequest(citizenUuid: string, requestId: string, cardVersion?: string | null): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/prescription-requests/${requestId}${cardVersion ? `?card_version=${encodeURIComponent(cardVersion)}` : ''}`, 'DELETE')
    }

    /** GK 16.5: the order basket. */
    async getBasket(citizenUuid: string): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/basket`, 'GET')
    }

    async addToBasket(citizenUuid: string, fmkDrugMedicationId: string, cardVersion?: string | null): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/basket`, 'POST', { fmk_drug_medication_id: fmkDrugMedicationId, card_version: cardVersion ?? undefined })
    }

    async removeFromBasket(citizenUuid: string, itemUuid: string): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/basket/${itemUuid}`, 'DELETE')
    }

    /** GK 16.2/16.5: one order to the pharmacy for the ready items. */
    async orderBasket(citizenUuid: string, payload: object): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/basket/order`, 'POST', payload)
    }

    /** Sikker browseropstart: login URL and form fields that sign the staff member in to sundhed.dk. */
    async openSundhedDk(): Promise<any> {
        return await this.request('/user/fmk-sundhed-dk', 'POST')
    }

    /** GK 3.14.2: orders at the pharmacy, newest first. */
    async getOrders(citizenUuid: string): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/orders`, 'GET')
    }

    /** GK 13.3.2: the next effectuations after the last one received. */
    async getMoreEffectuations(citizenUuid: string, fmkDrugMedicationId: string, lastReceived: string, negativeConsent?: 'consent' | 'emergency' | null): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/drug-medications/${fmkDrugMedicationId}/effectuations`, 'GET', { last_received: lastReceived, ...(negativeConsent ? { negative_consent: negativeConsent } : {}) })
    }

    /** GK 6.1.6: dispensed and remaining amount on one prescription. */
    async getResidualAmount(citizenUuid: string, prescriptionId: string): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/prescriptions/${prescriptionId}/residual-amount`, 'GET')
    }

    /** GK 12.6/7.3.5: FMK's PDF print of the card ("læge" or "borger") or of the dose dispensing card. */
    async getMedicineCardPdf(citizenUuid: string, type: 'læge' | 'borger' | 'dosiskort' = 'læge'): Promise<Blob | null> {
        return await this.requestBlob(`/user/citizens/${citizenUuid}/fmk/medicine-card/pdf${type === 'læge' ? '' : `?type=${type}`}`, 'GET')
    }

    // cardVersion: the card version staff saw; FMK changes since then are refused with 409 fmk_card_changed (GK 1.5).
    async takeOver(citizenUuid: string, fmkDrugMedicationId: string, cardVersion?: string | null): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/take-over`, 'POST', { fmk_drug_medication_id: fmkDrugMedicationId, card_version: cardVersion ?? undefined })
    }

    /** Staff have checked what changed in FMK since the medicine was taken over. */
    async acknowledge(citizenUuid: string, fmkDrugMedicationId: string, cardVersion?: string | null): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/acknowledge`, 'POST', { fmk_drug_medication_id: fmkDrugMedicationId, card_version: cardVersion ?? undefined })
    }

    /** MitID Erhverv login via SEB: where to send the browser. */
    /** One drug medication's versions in FMK, to show what changed (only when staff ask). */
    async getDrugMedicationHistory(citizenUuid: string, fmkDrugMedicationId: string): Promise<any> {
        return await this.request(`/user/citizens/${citizenUuid}/fmk/drug-medications/${fmkDrugMedicationId}/history`, 'GET')
    }

    async startLogin(returnPath: string): Promise<any> {
        return await this.request(`/user/fmk-login`, 'POST', { return_path: returnPath })
    }

    async getLoginSession(): Promise<any> {
        return await this.request(`/user/fmk-login/session`, 'GET')
    }

    async chooseLoginRole(key: string): Promise<any> {
        return await this.request(`/user/fmk-login/session/role`, 'POST', { key })
    }

    // "Get started with FMK": the setup guide for the company's admins.
    async getSetup(): Promise<any> {
        return await this.request(`/user/fmk-setup`, 'GET')
    }

    async saveSetup(answers: object): Promise<any> {
        return await this.request(`/user/fmk-setup`, 'PUT', answers)
    }

    async getSettings(): Promise<any> {
        return await this.request(`/user/fmk-settings`, 'GET')
    }

    async saveSettings(settings: object): Promise<any> {
        return await this.request(`/user/fmk-settings`, 'PUT', settings)
    }

    async getLicences(): Promise<any> {
        return await this.request(`/user/fmk-settings/licences`, 'GET')
    }

    async assignLicence(userUuid: string): Promise<any> {
        return await this.request(`/user/fmk-settings/licences`, 'POST', { user_uuid: userUuid })
    }

    async releaseLicence(userUuid: string): Promise<any> {
        return await this.request(`/user/fmk-settings/licences/${userUuid}`, 'DELETE')
    }

    /** Assistant on behalf of an authorised colleague; requested_role null = own authorisation. */
    async setStaffRole(userUuid: string, payload: { requested_role: string | null, on_behalf_of_authorisation?: string, on_behalf_of_name?: string }): Promise<any> {
        return await this.request(`/user/fmk-settings/staff/${userUuid}/role`, 'PUT', payload)
    }

    async logout(): Promise<any> {
        return await this.request(`/user/fmk-login/session`, 'DELETE')
    }
}

export const fMKService = new FMKService()
