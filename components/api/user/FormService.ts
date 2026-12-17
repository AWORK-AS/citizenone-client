import BaseAPIService from '@/components/api/BaseAPIService'

class FormService extends BaseAPIService {
    async getForms(params: object): Promise<any> {
        return await this.request(`/user/forms`, 'GET', params)
    }

    async getForm(formUuid: any): Promise<any> {
        return await this.request(`/user/forms/${formUuid}`, 'GET')
    }

    async saveForm(params: object): Promise<any> {
        return await this.request(`/user/forms`, 'POST', params)
    }

    async updateForm(formUuid: any, params: object): Promise<any> {
        return await this.request(`/user/forms/${formUuid}`, 'PUT', params)
    }

    /** Roadmap #408: the form's own logo, used instead of the company logo. */
    async uploadLogo(formUuid: string, file: File): Promise<any> {
        const params = new FormData()
        params.append('logo', file, file.name)
        return await this.request(`/user/forms/${formUuid}/logo`, 'POST', params)
    }

    /** Roadmap #408: who signed the reports written from a form. */
    async getSignatures(formUuid: string): Promise<any> {
        return await this.request(`/user/forms/${formUuid}/signatures`, 'GET')
    }

    /** Roadmap #408: back to the company logo. */
    async removeLogo(formUuid: string): Promise<any> {
        return await this.request(`/user/forms/${formUuid}/logo`, 'DELETE')
    }

    async deleteForm(formUuid: any): Promise<any> {
        return await this.request(`/user/forms/${formUuid}`, 'DELETE')
    }

    async getAllForms(): Promise<any> {
        return await this.request(`/user/forms/all/list`, 'GET')
    }

    /** Templates shared by other CitizenOne companies that this company can still import. */
    async getCommunityTemplates(): Promise<any> {
        return await this.request(`/user/community-form-templates`, 'GET')
    }

    /** Copies a community template into the company as its own form. */
    async importCommunityTemplate(templateUuid: string): Promise<any> {
        return await this.request(`/user/community-form-templates/${templateUuid}/import`, 'POST')
    }

    /**
     * Task #94: the "Templates" library of a documents area - the standard
     * questionnaires (WHO-5, SCL-10) and the company's own forms.
     */
    async getTemplateLibrary(area: 'citizen' | 'company'): Promise<any> {
        return await this.request(`/user/form-template-library`, 'GET', { area })
    }

    /** The company's own copy of a standard template, made the first time it is used. */
    async useStandardTemplate(key: string, area: 'citizen' | 'company'): Promise<any> {
        return await this.request(`/user/form-template-library/${key}/use`, 'POST', { area })
    }

    // A KRAP worksheet's blank PDF (base64), for the PDF editor.
    async getPdfTemplate(key: string, area: 'citizen' | 'company'): Promise<any> {
        return await this.request(`/user/form-template-library/pdf/${key}`, 'GET', { area })
    }

    /** Renders the template as the document it will produce, including unsaved edits. */
    async previewForm(params: object): Promise<Blob | null> {
        return await this.requestBlob(`/user/forms/preview`, 'POST', params)
    }

    async getFormAssignments(params: object): Promise<any> {
        return await this.request(`/user/form-assignments`, 'GET', params)
    }

    async sendFormToPatient(formUuid: string, params: object): Promise<any> {
        return await this.request(`/user/forms/${formUuid}/assignments`, 'POST', params)
    }

    async withdrawFormAssignment(uuid: string): Promise<any> {
        return await this.request(`/user/form-assignments/${uuid}`, 'DELETE')
    }

    // A new link for a form sent by email or SMS; the old link stops working.
    async resendFormLink(uuid: string, params: object = {}): Promise<any> {
        return await this.request(`/user/form-assignments/${uuid}/resend`, 'POST', params)
    }
}

export const formService = new FormService()