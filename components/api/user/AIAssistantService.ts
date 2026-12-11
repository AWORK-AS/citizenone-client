import BaseAPIService from '@/components/api/BaseAPIService'

class AIAssistantService extends BaseAPIService {
    // A file the user attached in Cody earlier, kept in the company's storage.
    // The server only hands it to the user who uploaded it.
    async downloadUpload(uuid: string): Promise<Blob | null> {
        return await this.requestBlob(`/user/chat-gpt/uploads/${uuid}`, 'GET')
    }

    async sendMessage(params: object): Promise<any> {
        return await this.request(`/user/chat-gpt`, 'POST', params)
    }

    // Same request as sendMessage, answered as it is generated. onEvent receives
    // 'delta' fragments and finally 'done' with the payload sendMessage returns.
    async streamMessage(params: FormData, onEvent: (event: string, data: any) => void, signal?: AbortSignal): Promise<void> {
        return await this.requestStream(`/user/chat-gpt/stream`, params, onEvent, signal)
    }

    async generateNote(params: object): Promise<any> {
        return await this.request(`/user/chat-gpt/journal-prompt`, 'POST', params)
    }

    /** "Skal Cody lave udkast?": a first draft of a mail, for the writer to read and edit. */
    async mailDraft(params: { mode: 'reply' | 'new', subject?: string, source_text?: string, instruction?: string, recipient_name?: string, citizen_uuid?: string, style?: 'shorter' | 'friendlier' | 'formal', draft?: string }): Promise<any> {
        return await this.request(`/user/chat-gpt/mail-draft`, 'POST', params)
    }

    async deleteThread(conversationId: string, params: object): Promise<any> {
        return await this.request(`/user/chat-gpt/thread/${conversationId}`, 'DELETE', params)
    }

    async previewPrompt(params: object): Promise<any> {
        return await this.request(`/user/chat-gpt/preview-prompt`, 'POST', params)
    }

    async generateHandover(params: object): Promise<any> {
        return await this.request(`/user/handover/summary`, 'POST', params)
    }

    async transcribeAudio(params: object): Promise<any> {
        return await this.request(`/user/chat-gpt/transcribe`, 'POST', params)
    }
}

export const aIAssistantService = new AIAssistantService()