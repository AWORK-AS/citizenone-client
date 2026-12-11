<template>
    <!-- Reply or forward, docked under the open mail like in a mail program.
         Replaces the four separate smtp/entra reply and forward forms. -->
    <section class="reply-composer rounded-xl border border-surface-200 bg-white shadow-sm"
        :aria-label="title" @keydown.esc.stop="close">
        <LoadingSpinner :isActive="state.isSending">
            <form @submit.prevent="submit" class="flex flex-col">
                <header class="flex items-center gap-2 border-b border-surface-200 px-4 py-2.5">
                    <!-- Back to the mail; like the X, it keeps what was written as a draft. -->
                    <button type="button" @click="close" :title="$t('mail.backToMail')" :aria-label="$t('mail.backToMail')"
                        class="reply-back -ml-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-primary hover:bg-primary-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                        <Icon name="ph:arrow-left" class="h-4 w-4" aria-hidden="true" />
                    </button>
                    <p class="min-w-0 grow truncate text-sm text-slate-900">
                        <span class="font-semibold">{{ title }}</span>
                        <span v-if="props.mode === 'reply' && props.replyToAddress" class="text-slate-500">
                            &lt;{{ props.replyToAddress }}&gt;</span>
                    </p>
                    <button type="button" @click="close"
                        class="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-surface-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        :aria-label="$t('close')">
                        <Icon name="ph:x" class="h-4 w-4" aria-hidden="true" />
                    </button>
                </header>

                <Alert type="danger" :text="state.error?.message" class="mx-4 mt-3"
                    v-if="state.error?.message && state.error.message.length > 0" />

                <div v-if="props.mode === 'forward'" class="grid grid-cols-[3.5rem_1fr] items-center gap-2 border-b border-surface-200 px-4 py-1.5">
                    <label for="forward-to" class="text-sm font-medium text-slate-500">{{ $t('mail.form.to') }}</label>
                    <div class="composer-field min-w-0">
                        <FormMultipleEmailAddresses id="forward-to" name="email" placeholder=""
                            v-model="state.form.recipients" />
                    </div>
                </div>
                <FormError class="px-4" :error="fieldError('recipients') || state.error?.errors?.email?.[0]" />

                <template v-if="props.mode === 'reply'">
                    <ModulesUserMailCodyDraft v-if="hasCody && ready" class="mx-4 mt-3" mode="reply"
                        :subject="props.sourceSubject" :source="props.sourceText" :recipientName="props.replyToName"
                        :typed="typedText()" :autoStart="props.autoCody"
                        :citizenUuid="props.citizenUuid" :citizenName="props.citizenName"
                        @draft="useCodyDraft" />
                    <label for="reply-content" class="sr-only">{{ $t('mail.form.message') }}</label>
                    <textarea id="reply-content" ref="textareaRef" v-model="state.form.content" rows="5"
                        :placeholder="$t('mail.drafts.writeReply')"
                        class="block w-full resize-none border-0 bg-transparent px-4 py-3 text-[14.5px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
                        @input="autoGrow" />
                    <FormError class="px-4" :error="fieldError('content') || state.error?.errors?.message?.[0]" />
                </template>

                <!-- Replies and forwards leave encrypted (AW-2026-2744): the
                     recipient opens them with this code. The code is never saved in a draft. -->
                <div class="mx-4 mb-3 mt-1 rounded-lg bg-surface-50 px-3 py-2.5">
                    <p class="mb-2 flex items-center gap-1.5 text-[12.5px] text-slate-600">
                        <Icon name="ph:lock-key-fill" class="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        {{ $t('mail.drafts.encrypted') }}
                    </p>
                    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div>
                            <label for="composer-password" class="sr-only">{{ $t('mail.form.createCode') }}</label>
                            <FormTextField id="composer-password" name="password" :placeholder="$t('mail.form.enterCode')"
                                v-model="state.form.password" />
                            <FormError :error="fieldError('password') || state.error?.errors?.password?.[0]" />
                        </div>
                        <div>
                            <label for="composer-hint" class="sr-only">{{ $t('mail.form.passwordHint') }}</label>
                            <FormTextField id="composer-hint" name="password_hint"
                                :placeholder="$t('mail.form.passwordHintPlaceholder')" v-model="state.form.password_hint" />
                            <FormError :error="fieldError('password_hint') || state.error?.errors?.password_hint?.[0]" />
                        </div>
                    </div>
                </div>

                <!-- Stays in view while the reply scrolls, so Send is never out of reach. -->
                <footer class="sticky bottom-0 z-[1] flex flex-wrap items-center gap-2 rounded-b-xl border-t border-surface-200 bg-white px-4 py-2.5">
                    <p class="mr-auto text-xs text-slate-500 tabular-nums" aria-live="polite">
                        <template v-if="draft.saving.value">{{ $t('mail.drafts.saving') }}</template>
                        <span v-else-if="draft.failed.value" class="text-red-600">{{ $t('mail.drafts.saveFailed') }}</span>
                        <template v-else-if="draft.savedAt.value">{{ $t('mail.drafts.savedAt', { time: savedTime }) }}</template>
                    </p>
                    <button type="button" v-if="draft.uuid.value" @click="discardDraft"
                        class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300">
                        <Icon name="ph:trash" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('mail.drafts.discard') }}
                    </button>
                    <FormButton type="button" buttonStyle="white" @click="saveDraft"
                        class="w-fit !rounded-lg !py-2 border border-surface-200 hover:border-primary-200">
                        <Icon name="ph:floppy-disk" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('mail.drafts.save') }}
                    </FormButton>
                    <FormButton type="submit" buttonStyle="primary" class="w-fit !rounded-lg !px-5">
                        <Icon name="ph:paper-plane-tilt" class="h-4 w-4" aria-hidden="true" />
                        {{ props.mode === 'reply' ? $t('mail.form.send') : $t('mail.forward') }}
                    </FormButton>
                </footer>
            </form>
        </LoadingSpinner>
    </section>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { mailSMTPService } from '@/components/api/user/MailSMTPService'
import { mailEntraService } from '@/components/api/user/MailEntraService'
import { mailDraftService } from '@/components/api/user/MailDraftService'
import type { MailProvider } from '@/components/api/user/MailDraftService'
import { useMailDraft } from '@/composables/useMailDraft'
import { useAlert } from '@/composables/alert'
import { useUserStore } from '@/store/user'
import { useI18n } from 'vue-i18n'
import type { Error } from '@/types'

const props = defineProps({
    mode: { type: String as PropType<'reply' | 'forward'>, required: true },
    provider: { type: String as PropType<MailProvider>, required: true },
    sourceUid: { type: [String, Number], required: true },
    sourceFolder: { type: String, default: 'inbox' },
    sourceSubject: { type: String, default: '' },
    replyToName: { type: String, default: '' },
    replyToAddress: { type: String, default: '' },
    /** The mail being answered, for Cody. */
    sourceText: { type: String, default: '' },
    /** The citizen the mail is linked to, for Cody. */
    citizenUuid: { type: String, default: '' },
    citizenName: { type: String, default: '' },
    /** Opened with "Lad Cody svare": Cody starts on a draft at once. */
    autoCody: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'sent'])
const { successAlert } = useAlert()
const { t } = useI18n()

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const state = reactive({
    error: {} as Error,
    isSending: false,
    validation: {} as Record<string, string>,
    form: { content: '', recipients: [] as string[], password: '', password_hint: '' },
})

const title = computed(() => props.mode === 'reply'
    ? t('mail.drafts.replyTo', { name: props.replyToName || props.replyToAddress })
    : t('mail.drafts.forwardTitle'))

const draft = useMailDraft(() => ({
    kind: props.mode,
    provider: props.provider,
    source_folder: props.sourceFolder,
    source_uid: String(props.sourceUid),
    source_subject: props.sourceSubject || null,
    source_from: props.replyToName || props.replyToAddress || null,
}))

const draftFields = () => ({ content: state.form.content, recipients: state.form.recipients })

// The default signature goes under a new reply, as in a new mail. Replies are
// plain text, so the signature's HTML is turned into lines of text.
const userStore = useUserStore() as any
const signatureText = (() => {
    const html = userStore.getUser?.default_signature?.signature
    if (!html || !import.meta.client) return ''
    const doc = new DOMParser().parseFromString(
        String(html).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h[1-6])>/gi, '\n'), 'text/html')
    return (doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim()
})()
const SIGNATURE_GAP = '\n\n'

/** Something worth keeping: more than the signature on its own. */
const hasContent = () => {
    const text = state.form.content.trim()
    const typed = !!text && (!signatureText || text !== signatureText)
    return typed || state.form.recipients.length > 0
}

const savedTime = computed(() => draft.savedAt.value
    ? draft.savedAt.value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '')

let loading = true
// Reactive twin of !loading, so Cody waits for a saved draft before offering to write.
const ready = ref(false)
const hasCody = computed(() => !!userStore.getUser?.has_ai_access)

/** What the writer typed, without the signature. */
function typedText(): string {
    const text = state.form.content.trim()
    return signatureText && text.endsWith(signatureText) ? text.slice(0, -signatureText.length).trim() : text
}

/** Cody's draft goes above the signature; the writer edits it before sending. */
function useCodyDraft(text: string) {
    state.form.content = text.trim() + (signatureText ? SIGNATURE_GAP + signatureText : '')
    nextTick(() => { autoGrow(); textareaRef.value?.focus(); textareaRef.value?.setSelectionRange(0, 0) })
}
watch(() => [state.form.content, state.form.recipients.length], () => {
    if (!loading) draft.scheduleSave(draftFields(), hasContent())
})

onMounted(async () => {
    try {
        const response = await mailDraftService.getDraftForSource({ kind: props.mode, provider: props.provider, source_uid: String(props.sourceUid), source_folder: props.sourceFolder })
        const saved = response?.data
        if (saved) {
            draft.adopt(saved)
            // Never overwrite what was typed while the saved draft was on its way.
            if (!hasContent()) {
                state.form.content = saved.content ?? ''
                state.form.recipients = saved.recipients ?? []
            }
        }
    } catch { /* start empty */ }
    if (props.mode === 'reply' && !draft.uuid.value && !state.form.content && signatureText) {
        state.form.content = SIGNATURE_GAP + signatureText
    }
    await nextTick()
    loading = false
    ready.value = true
    // Typing that happened before the lookup finished is saved now, not lost.
    if (hasContent()) draft.scheduleSave(draftFields(), true)
    autoGrow()
    textareaRef.value?.focus()
    // Start writing above the signature.
    if (state.form.content.startsWith(SIGNATURE_GAP)) textareaRef.value?.setSelectionRange(0, 0)
})

function autoGrow() {
    const el = textareaRef.value
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 320) + 'px'
}

function fieldError(field: string) {
    return state.validation[field] ?? ''
}

function validate(): boolean {
    const required = `${t('validation.thisFieldIsRequired')}.`
    const errors: Record<string, string> = {}
    if (props.mode === 'reply' && !state.form.content.trim()) errors.content = required
    if (props.mode === 'forward' && !state.form.recipients.length) errors.recipients = required
    if (!state.form.password) errors.password = required
    if (!state.form.password_hint) errors.password_hint = required
    state.validation = errors
    return Object.keys(errors).length === 0
}

async function saveDraft() {
    if (await draft.save(draftFields())) {
        successAlert(`${t('alert.success')}!`, t('mail.drafts.savedToast'))
    }
}

async function discardDraft() {
    finished = true
    await draft.discard()
    state.form.content = ''
    state.form.recipients = []
    emit('close')
}

/** Closing keeps the draft: anything typed is saved first. */
async function close() {
    if (hasContent()) await draft.save(draftFields())
    emit('close')
}

// Closed some other way (Esc in the list, another mail picked): keep what was written.
let finished = false
onBeforeUnmount(() => {
    if (!finished && !loading && hasContent()) draft.save(draftFields())
})

async function submit() {
    state.error = {}
    if (!validate()) return
    state.isSending = true
    try {
        const uid = props.sourceUid
        const secure = { password: state.form.password, password_hint: state.form.password_hint }
        const service: any = props.provider === 'entra' ? mailEntraService : mailSMTPService
        const response = props.mode === 'reply'
            ? await service.replyMail(uid, { message: state.form.content, folder: props.sourceFolder, ...secure })
            : await service.forwardMail(uid, { email: state.form.recipients, folder: props.sourceFolder, ...secure })
        if (response) {
            successAlert(`${t('alert.success')}!`, `${t('mail.form.alert.emailSuccessfullySent')}.`)
            finished = true
            await draft.discard()
            emit('sent')
            emit('close')
        }
    } catch (error: any) {
        state.error = error
    }
    state.isSending = false
}
</script>

<style>
/* The To field sits in the composer's own header row, so it loses its box. */
.reply-composer .composer-field input,
.reply-composer .composer-field [class*="border"] {
    border-color: transparent !important;
    box-shadow: none !important;
    background: transparent !important;
}
</style>
