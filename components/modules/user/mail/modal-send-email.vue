<template>
    <div :class="props.inline && 'flex min-h-0 grow flex-col'">
        <!-- In the mail pages it fills the reading pane; elsewhere (citizen contacts) it is a pop-up. -->
        <component :is="props.inline ? InlineShell : Modal" size="lg" :title="$t('mail.compose')"
            titleIcon="ph:pencil-simple" titleIconColor="0f4c75" :show="props.isModalOpen" @close="closeAndKeepDraft">
            <template #modal-body>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <form @submit.prevent="submitForm()" id="formEmail" class="relative"
                        @dragenter.prevent="onDragEnter" @dragover.prevent @dragleave="onDragLeave" @drop.prevent="onDrop">
                        <!-- Dropping files anywhere on the mail attaches them. -->
                        <div v-if="state.isDraggingFiles" aria-hidden="true"
                            class="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center rounded-2xl border-2 border-dashed border-primary-300 bg-primary-25/90">
                            <p class="flex items-center gap-2 text-sm font-semibold text-primary">
                                <Icon name="ph:paperclip" class="h-5 w-5" />
                                {{ $t('mail.form.attachFiles.dropHere') }}
                            </p>
                        </div>
                        <Alert type="danger" :text="state?.error?.message"
                            v-if="state.error?.message && state.error.message.length > 0" />
                        <div class="space-y-4">
                            <!-- The mail itself is one white sheet: recipients, subject, toolbar and text.
                                 It answers "where do I write?", and its edge turns blue while you write. -->
                            <div class="compose-sheet rounded-2xl bg-white px-5 pt-1 pb-2 ring-1 ring-surface-200 shadow-sm transition-shadow focus-within:ring-primary-200 focus-within:shadow">
                            <!-- Header rows, as in a mail program: label left, field right. -->
                            <div class="divide-y divide-surface-100 border-b border-surface-100">
                                <div class="grid grid-cols-[4rem_1fr] items-center gap-2 py-1.5">
                                    <label for="recipient" class="text-sm font-medium text-slate-500">{{ $t('mail.form.to') }}</label>
                                    <div class="compose-field min-w-0">
                                        <!-- No placeholder: the label beside it already says "Til". -->
                                        <FormMultipleEmailAddresses id="recipient" name="recipient"
                                            placeholder="" v-model="state.formEmail.recipient" />
                                    </div>
                                </div>
                                <div class="grid grid-cols-[4rem_1fr] items-center gap-2 py-1.5">
                                    <label for="subject" class="text-sm font-medium text-slate-500">{{ $t('mail.form.subject') }}</label>
                                    <div class="compose-field min-w-0">
                                        <FormTextField id="subject" name="subject" placeholder=""
                                            v-model="state.formEmail.subject" />
                                    </div>
                                </div>
                            </div>

                            <ModulesUserMailCodyDraft v-if="userStore.getUser?.has_ai_access" class="mt-3" mode="new"
                                :subject="state.formEmail.subject" :typed="typedText()" @draft="useCodyDraft" />

                            <!-- The signature button sits inside the editor's toolbar, on its right. -->
                            <div class="compose-editor relative mt-3">
                                <button type="button"
                                    class="absolute right-2 top-[5px] z-[1] inline-flex h-[30px] items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-primary hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                    @click="state.modal.isInsertSignatureOpen = true">
                                    <Icon name="ph:signature" class="h-4 w-4" aria-hidden="true" />
                                    {{ $t('mail.insertSignature') }}
                                </button>
                                <ckeditor :editor="editor" v-model="state.formEmail.content"
                                    :config="editorContentConfig">
                                </ckeditor>
                                <FormError :error="v$?.formEmail?.content?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.content?.[0]" />
                            </div>
                            </div>
                            <FormError :error="v$?.formEmail?.recipient?.$errors[0]?.$message.toString()" />
                            <FormError :error="state?.error?.errors?.recipient?.[0]" />
                            <FormError :error="v$?.formEmail?.subject?.$errors[0]?.$message.toString()" />
                            <FormError :error="state?.error?.errors?.subject?.[0]" />

                            <!--
                                Secure mail is always encrypted (AW-2026-2744): the
                                backend refuses an unencrypted send, so this states
                                the rule instead of offering a choice.
                            -->
                            <div class="rounded-xl border border-primary-100 bg-primary-25 p-4 space-y-3"
                                v-if="userStore.getUser?.is_secure_mail_active">
                                <div class="flex items-start gap-3">
                                    <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-primary ring-1 ring-primary-100">
                                        <Icon :name="allRecipientsTrusted ? 'ph:shield-check-fill' : 'ph:lock-key-fill'" class="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <div class="min-w-0">
                                        <p class="text-sm font-semibold text-slate-900">{{ $t('mail.form.secureTitle') }}</p>
                                        <p class="text-[13px] text-slate-600" v-if="allRecipientsTrusted && state.formEmail.encrypt_message">
                                            {{ $t('mail.form.trustedNoCode') }}</p>
                                        <p class="text-[13px] text-slate-600" v-else-if="someRecipientsTrusted && state.formEmail.encrypt_message">
                                            {{ $t('mail.form.trustedSomeNoCode') }}</p>
                                        <p class="text-[13px] text-slate-600" v-else>{{ $t('mail.form.alwaysEncrypted') }}</p>
                                    </div>
                                </div>
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-3"
                                    v-if="state.formEmail.encrypt_message && !allRecipientsTrusted">
                                    <div class="space-y-1">
                                        <FormLabel for="password" :label="$t('mail.form.createCode')" />
                                        <FormTextField id="password" name="password"
                                            :placeholder="$t('mail.form.enterCode')" v-model="state.formEmail.password" />
                                        <FormError :error="v$?.formEmail?.password?.$errors[0]?.$message.toString()" />
                                        <FormError :error="state?.error?.errors?.password?.[0]" />
                                    </div>
                                    <div class="space-y-1">
                                        <FormLabel for="confirm_password" :label="$t('mail.form.confirmCode')" />
                                        <FormTextField id="confirm_password" name="confirm_password"
                                            :placeholder="$t('mail.form.reenterCode')"
                                            v-model="state.formEmail.confirm_password" />
                                        <FormError
                                            :error="v$?.formEmail?.confirm_password?.$errors[0]?.$message.toString()" />
                                        <FormError :error="state?.error?.errors?.confirm_password?.[0]" />
                                    </div>
                                    <div class="space-y-1 md:col-span-2">
                                        <FormLabel for="password_hint" :label="$t('mail.form.passwordHint')" />
                                        <FormTextField id="password_hint" name="password_hint"
                                            :placeholder="$t('mail.form.passwordHintPlaceholder')"
                                            v-model="state.formEmail.password_hint" />
                                        <FormError :error="v$?.formEmail?.password_hint?.$errors[0]?.$message.toString()" />
                                        <FormError :error="state?.error?.errors?.password_hint?.[0]" />
                                    </div>
                                </div>
                            </div>

                            <!-- Attachments: one compact switch instead of three big cards. -->
                            <fieldset class="space-y-2">
                                <legend class="sr-only">{{ $t('mail.form.attachFiles.attachFiles') }}</legend>
                                <div class="flex flex-wrap items-center gap-3">
                                <Icon name="ph:paperclip" class="h-4 w-4 text-slate-400" aria-hidden="true" />
                                <div class="inline-flex flex-wrap gap-1 rounded-xl bg-surface-100 p-1">
                                    <label v-for="option in attachSources" :key="option.id"
                                        class="relative inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40"
                                        :class="state.formEmail.fileOption === option.id ? 'bg-white text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'">
                                        <input type="radio" name="attach-source" :value="option.id" class="sr-only"
                                            v-model="state.formEmail.fileOption" />
                                        <Icon :name="option.icon" class="h-4 w-4" aria-hidden="true" />
                                        {{ $t(option.label) }}
                                    </label>
                                </div>

                                <template v-if="state.formEmail.fileOption === 'Attach file from computer'">
                                    <input type="file" ref="file" @change="onFileChange" class="hidden" multiple />
                                    <button type="button" @click="triggerFileInput"
                                        class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-primary hover:bg-primary-25 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                                        <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                                        {{ $t('mail.form.attachFiles.chooseFiles') }}
                                    </button>
                                </template>
                                </div>
                                <div v-if="state.formEmail.fileOption === 'Attach file from computer'">
                                    <ul v-if="state.formEmail.files && state.formEmail.files.length" class="mt-2 flex flex-wrap gap-2">
                                        <li v-for="(file, fileIndex) in state.formEmail.files" :key="fileIndex"
                                            class="inline-flex items-center gap-2 rounded-full border border-surface-200 bg-white pl-3 pr-1 py-1 text-[12.5px] text-slate-700">
                                            <Icon name="ph:file" class="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                                            <span class="max-w-[220px] truncate">{{ file.name }}</span>
                                            <span class="text-slate-400 tabular-nums">{{ (file.size / 1024).toFixed(0) }} KB</span>
                                            <button type="button" @click="removeFile(fileIndex)"
                                                class="flex h-5 w-5 items-center justify-center rounded-full text-slate-400 hover:bg-surface-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                                :aria-label="$t('mail.secured.form.removeFile')">
                                                <Icon name="ph:x" class="h-3 w-3" aria-hidden="true" />
                                            </button>
                                        </li>
                                    </ul>
                                    <FormError :error="state?.error?.errors?.files?.[0]" />
                                </div>
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-3"
                                    v-if="state.formEmail.fileOption === 'Attach file from citizen\'s folder'">
                                    <div class="space-y-1">
                                        <FormLabel for="citizen_uuid" :label="$t('mail.form.attachFiles.citizen')" />
                                        <FormSelectMultiple id="citizen_uuid" v-model="state.formEmail.citizens_uuid"
                                            :options="state.options.citizens" />
                                        <FormError :error="v$?.formEmail?.citizens_uuid?.$errors[0]?.$message.toString()" />
                                        <FormError :error="state?.error?.errors?.citizens_uuid?.[0]" />
                                    </div>
                                    <div class="space-y-1">
                                        <FormLabel for="citizen_files" :label="$t('mail.form.attachFiles.citizenFiles')" />
                                        <FormSelectMultiple id="citizen_files" v-model="state.formEmail.citizen_files"
                                            :options="state.options.citizen_files" />
                                        <FormError :error="v$?.formEmail?.citizen_files?.$errors[0]?.$message.toString()" />
                                        <FormError :error="state?.error?.errors?.citizen_files?.[0]" />
                                    </div>
                                </div>
                                <div class="space-y-1"
                                    v-if="state.formEmail.fileOption === 'Attach file from organization\'s folder'">
                                    <FormLabel for="company_files" :label="$t('mail.form.attachFiles.organizationFiles')" />
                                    <FormSelectMultiple id="company_files" v-model="state.formEmail.company_files"
                                        :options="state.options.company_files" />
                                    <FormError :error="v$?.formEmail?.company_files?.$errors[0]?.$message.toString()" />
                                    <FormError :error="state?.error?.errors?.company_files?.[0]" />
                                </div>
                            </fieldset>
                        </div>
                        <div class="mt-6 flex flex-wrap items-center justify-end gap-2 pt-2"
                            :class="props.inline && 'sticky bottom-0 z-[2] -ml-8 -mr-14 bg-surface-50 pl-8 pr-14 py-4'">
                            <p class="mr-auto text-xs text-slate-500 tabular-nums" aria-live="polite">
                                <template v-if="draft.saving.value">{{ $t('mail.drafts.saving') }}</template>
                                <span v-else-if="draft.failed.value" class="text-red-600">{{ $t('mail.drafts.saveFailed') }}</span>
                                <template v-else-if="draft.savedAt.value">{{ $t('mail.drafts.savedAt', { time: draftSavedTime }) }}</template>
                            </p>
                            <button type="button" v-if="draft.uuid.value" @click="discardDraft"
                                class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300">
                                <Icon name="ph:trash" class="h-4 w-4" aria-hidden="true" />
                                {{ $t('mail.drafts.discard') }}
                            </button>
                            <FormButton type="button" buttonStyle="white" @click="saveDraftNow"
                                class="w-fit !rounded-lg !py-2 border border-surface-200 hover:border-primary-200">
                                <Icon name="ph:floppy-disk" class="h-4 w-4" aria-hidden="true" />
                                {{ $t('mail.drafts.save') }}
                            </FormButton>
                            <FormButton type="submit" buttonStyle="primary" class="w-fit !rounded-lg !px-6">
                                <Icon name="ph:paper-plane-tilt" class="h-4 w-4" aria-hidden="true" />
                                {{ $t('mail.form.send') }}
                            </FormButton>
                        </div>
                    </form>
                </LoadingSpinner>
                <ModulesUserMailSignatureModalInsertSignature :isModalOpen="state.modal.isInsertSignatureOpen"
                    @close="state.modal.isInsertSignatureOpen = false" @setSignature="setSignature" />
            </template>
        </component>
    </div>
</template>

<script setup lang="ts">
import ClassicEditor from '@/utils/editor'
import { citizenService } from '@/components/api/user/CitizenService'
import { citizenDocumentService } from '@/components/api/user/CitizenDocumentService'
import { documentService } from '@/components/api/user/DocumentService'
import { mailSMTPService } from '@/components/api/user/MailSMTPService'
import { useVuelidate } from '@vuelidate/core'
import { required, helpers, sameAs } from '@vuelidate/validators'
import { useAlert } from '@/composables/alert'
import { useUserStore } from '@/store/user'
import { useI18n } from 'vue-i18n'
import type { Error } from '@/types'
import { secureMailSendOutcome } from '@/composables/secureMailSendOutcome'
import { trustedMailDomainService } from '@/components/api/user/TrustedMailDomainService'
import type { PropType } from 'vue'
import type { MailDraft } from '@/components/api/user/MailDraftService'
import { useMailDraft } from '@/composables/useMailDraft'

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    selectedContact: {
        type: Object,
        required: false,
    },
    /** Shown in the mail window's reading pane instead of as a pop-up. */
    inline: {
        type: Boolean,
        default: false,
    },
    /** A saved draft to keep writing, from the Kladder folder. */
    draft: {
        type: Object as PropType<MailDraft | null>,
        default: null,
    },
})

const emit = defineEmits(['close', 'refreshSentEmails'])
const { successAlert, warningAlert } = useAlert()
const { t } = useI18n()
const userStore = useUserStore() as any
const file = ref<HTMLInputElement | null>(null)
const editor = ref(ClassicEditor)
const editorContentConfig = ref({
    // Add your custom configuration here
    toolbar: ['undo', 'redo', 'heading', '|', 'bold', 'italic', 'link', 'bulletedList', 'numberedList', 'blockQuote'],
    placeholder: t('mail.form.messagePlaceholder'),
    heading: {
        options: [
            { model: 'paragraph', title: 'Paragraph', class: 'ck-heading_paragraph' },
            { model: 'heading1', view: 'h1', title: 'Heading 1', class: 'ck-heading_heading1' },
            { model: 'heading2', view: 'h2', title: 'Heading 2', class: 'ck-heading_heading2' },
            { model: 'heading3', view: 'h3', title: 'Heading 3', class: 'ck-heading_heading3' },
            { model: 'heading4', view: 'h4', title: 'Heading 4', class: 'ck-heading_heading4' },
            { model: 'heading5', view: 'h5', title: 'Heading 5', class: 'ck-heading_heading5' },
            { model: 'heading6', view: 'h6', title: 'Heading 6', class: 'ck-heading_heading6' },
        ]
    },
    // extraPlugins: [ContentUploadAdapterPlugin],
    height: 500  // Set the editor height here
}) as any

const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    formEmail: {
        recipient: [] as any,
        subject: '',
        content: '',
        encrypt_message: true,
        password: '',
        confirm_password: '',
        password_hint: '',
        fileOption: 'Attach file from computer',
        files: [] as File[],
        citizens_uuid: [],
        citizen_files: [],
        company_files: [],
    },
    modal: {
        isInsertSignatureOpen: false,
    },
    isDraggingFiles: false,
    options: {
        attachFilesOptions: [
            { id: 'Attach file from computer', title: 'Attach file from computer' },
            { id: 'Attach file from citizen\'s folder', title: 'Attach file from citizen\'s folder' },
            { id: 'Attach file from organization\'s folder', title: 'Attach file from organization\'s folder' },
        ],
        citizens: [] as any,
        citizen_files: [] as any,
        company_files: [] as any,
    }
})

// Recipients on a domain the company's admin trusts (forced TLS) get a personal link and need no password.
// When every recipient is trusted, the password fields go away; the backend checks the same rule.
const trustedDomains = ref<string[]>([])

async function fetchTrustedDomains() {
    try {
        const response = await trustedMailDomainService.getAll()
        trustedDomains.value = (response?.data ?? []).map((item: any) => String(item.domain).toLowerCase())
    } catch {
        trustedDomains.value = []
    }
}

function isTrustedRecipient(email: string): boolean {
    const domain = String(email ?? '').split('@').pop()?.trim().toLowerCase()
    return !!domain && trustedDomains.value.includes(domain)
}

const allRecipientsTrusted = computed(() => {
    const recipients = state.formEmail.recipient ?? []
    return recipients.length > 0 && recipients.every((email: string) => isTrustedRecipient(email))
})

const someRecipientsTrusted = computed(() => (state.formEmail.recipient ?? []).some((email: string) => isTrustedRecipient(email)))

const rules = computed(() => {
    if (state.formEmail.encrypt_message && !allRecipientsTrusted.value) {
        return {
            formEmail: {
                recipient: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                subject: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                content: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                password: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                confirm_password: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                    sameAsPassword: helpers.withMessage(() => `${t('mail.form.alert.enteredCodeMismatched')}.`, sameAs(state.formEmail.password)),
                },
                password_hint: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
            },
        }
    } else {
        return {
            formEmail: {
                recipient: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                subject: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                content: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
            },
        }
    }
})

const v$ = useVuelidate(rules, state)

const Modal = resolveComponent('Modal')
const InlineShell = resolveComponent('ModulesUserMailComposeShell')

watch(() => props.isModalOpen, (isModalOpen: boolean) => {
    if (isModalOpen) onOpen()
})
// Inline it is mounted already open, so the watcher above never fires.
onMounted(() => {
    if (props.inline && props.isModalOpen) onOpen()
})

async function onOpen() {
    fetchTrustedDomains()
    draftReady = false
    if (props.draft) {
        draft.adopt(props.draft)
        state.formEmail.recipient = [...(props.draft.recipients ?? [])]
        state.formEmail.subject = props.draft.subject ?? ''
        state.formEmail.content = props.draft.content ?? ''
    }
    const userSignature = props.draft ? null : userStore.getUser?.default_signature?.signature
    if (userSignature) {
        const signatureDelimiter = '\n------------------------------\n'
        state.formEmail.content = state.formEmail.content.replace(/\n?------------------------------.*$/, '')
        await nextTick()
        if (!state.formEmail.content.includes(signatureDelimiter + userSignature)) {
            state.formEmail.content += signatureDelimiter + userSignature
        }
    }
    await nextTick()
    draftReady = true
}

// Drafts: saved on the server a moment after typing stops, and when the window
// is closed with something written. Codes and attachments are not part of a draft.
const draft = useMailDraft(() => ({ kind: 'new', provider: 'smtp' }))
let draftReady = false
const draftFields = () => ({
    recipients: state.formEmail.recipient,
    subject: state.formEmail.subject,
    content: state.formEmail.content,
})
function hasDraftContent(): boolean {
    const text = (state.formEmail.content || '').replace(/\n?------------------------------[\s\S]*$/, '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()
    // A recipient alone (for example prefilled from a contact) is not worth a draft.
    return !!text || !!state.formEmail.subject?.trim()
}
watch(() => [state.formEmail.content, state.formEmail.subject, state.formEmail.recipient?.length], () => {
    if (props.isModalOpen && draftReady) draft.scheduleSave(draftFields(), hasDraftContent())
})
const draftSavedTime = computed(() => draft.savedAt.value
    ? draft.savedAt.value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '')

async function saveDraftNow() {
    if (await draft.save(draftFields())) {
        successAlert(`${t('alert.success')}!`, t('mail.drafts.savedToast'))
    }
}

async function discardDraft() {
    await draft.discard()
    resetForm()
    closeModal()
}

// Inline, picking another mail closes the pane: keep what was written.
onBeforeUnmount(() => {
    if (props.inline && draftReady && hasDraftContent()) draft.save(draftFields())
})

/** Closing keeps what was written as a draft, so nothing is lost by a stray click. */
async function closeAndKeepDraft() {
    if (hasDraftContent()) await draft.save(draftFields())
    closeModal()
    resetForm()
}

watch(() => props.selectedContact, (selectedContact: any) => {
    if (selectedContact?.email) {
        state.formEmail.recipient = [selectedContact.email]
    }
})

watch(() => state.formEmail.fileOption, (fileOption: any) => {
    if (fileOption === 'Attach file from citizen\'s folder') {
        fetchAllCitizens()
        state.formEmail.citizen_files = []
    } else if (fileOption === 'Attach file from organization\'s folder') {
        fetchAllCompanyFiles()
    }
})

watch(() => state.formEmail.citizens_uuid, () => {
    fetchAllCitizenFiles()
})

function closeModal() {
    emit('close')
}

const SIGNATURE_PART = /\n?------------------------------[\s\S]*$/

/** What the writer typed, without the signature, as plain text. */
function typedText(): string {
    return (state.formEmail.content || '').replace(SIGNATURE_PART, '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Cody's draft replaces the text above the signature; the signature stays. */
function useCodyDraft(html: string) {
    const signature = (state.formEmail.content || '').match(SIGNATURE_PART)?.[0] ?? ''
    state.formEmail.content = html + signature
}

function setSignature(signature: any) {
    if (signature) {
        const signatureDelimiter = '\n------------------------------\n'
        state.formEmail.content = state.formEmail.content.replace(/\n?------------------------------.*$/, '')
        nextTick(() => {
            if (!state.formEmail.content.includes(signatureDelimiter + signature?.signature)) {
                state.formEmail.content += signatureDelimiter + signature?.signature
            }
        })
    }
}

const attachSources = [
    { id: 'Attach file from computer', icon: 'ph:desktop', label: 'mail.form.attachFiles.sourceComputer' },
    { id: 'Attach file from citizen\'s folder', icon: 'ph:user-circle', label: 'mail.form.attachFiles.sourceCitizen' },
    { id: 'Attach file from organization\'s folder', icon: 'ph:buildings', label: 'mail.form.attachFiles.sourceOrganization' },
]

// Drag and drop: dragenter/leave fire for every child, so count them to know when the files left the form.
let dragDepth = 0
const hasFiles = (ev: DragEvent) => Array.from(ev.dataTransfer?.types ?? []).includes('Files')
function onDragEnter(ev: DragEvent) {
    if (!hasFiles(ev)) return
    dragDepth++
    state.isDraggingFiles = true
}
function onDragLeave(ev: DragEvent) {
    if (!hasFiles(ev)) return
    dragDepth = Math.max(0, dragDepth - 1)
    if (dragDepth === 0) state.isDraggingFiles = false
}
function onDrop(ev: DragEvent) {
    dragDepth = 0
    state.isDraggingFiles = false
    const files = Array.from(ev.dataTransfer?.files ?? [])
    if (!files.length) return
    state.formEmail.fileOption = 'Attach file from computer'
    state.formEmail.files = [...state.formEmail.files, ...files]
}

function removeFile(index: number) {
    state.formEmail.files = state.formEmail.files.filter((_: any, i: number) => i !== index)
}

function triggerFileInput() {
    if (file.value) {
        file.value.click()
    }
}

function onFileChange(event: Event) {
    const input = event.target as HTMLInputElement
    const files = input.files ? Array.from(input.files) : []
    // Add to what is already chosen, so picking twice does not drop the first files.
    state.formEmail.files = [...state.formEmail.files, ...files]
    input.value = ''
}

async function fetchAllCitizens() {
    state.error = {}
    state.isPageLoading = true
    try {
        const params = {}
        const response = await citizenService.getAllCitizensPerCurrentUserAssignment(params)
        if (response.data) {
            let options: any = []
            response.data.forEach(
                (item: any) => options.push({
                    value: item?.uuid,
                    label: item.firstname + " " + (item.lastname ? item.lastname : ''),
                })
            )
            state.options.citizens = options
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function fetchAllCitizenFiles() {
    state.error = {}
    state.isPageLoading = true
    try {
        const params = {
            citizens_uuid: Array(state.formEmail.citizens_uuid),
        }
        const response = await citizenDocumentService.getAllFilesPerCitizen(params)
        if (response) {
            let options: any = []
            response.data.forEach(
                (item: any) => options.push({
                    value: item.uuid,
                    label: item.name,
                })
            )
            state.options.citizen_files = options
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function fetchAllCompanyFiles() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await documentService.getAllFiles()
        if (response) {
            let options: any = []
            response.data.forEach(
                (item: any) => options.push({
                    value: item.uuid,
                    label: item.name,
                })
            )
            state.options.company_files = options
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

function submitForm() {
    state.error = {}
    v$.value.$validate()
    if (!v$.value.$error) {
        sendEmail()
    }
}

async function sendEmail() {
    state.error = {}
    state.isPageLoading = true
    try {
        const formData = new FormData()
        formData.append('recipient', JSON.stringify(state.formEmail.recipient))
        formData.append('subject', state.formEmail.subject)
        formData.append('content', state.formEmail.content)
        if (state.formEmail.encrypt_message) {
            formData.append('is_encrypted', String(state.formEmail.encrypt_message))
            if (!allRecipientsTrusted.value) {
                formData.append('password', state.formEmail.password)
                formData.append('password_hint', state.formEmail.password_hint)
            }
        }
        state.formEmail.files.forEach((file: any) => formData.append('files[]', file))
        state.formEmail.citizen_files.forEach((file: any) => formData.append('citizen_files[]', file))
        state.formEmail.company_files.forEach((file: any) => formData.append('company_files[]', file))
        const response = await mailSMTPService.sendMail(formData)
        if (secureMailSendOutcome(response).kind === 'sent') {
            closeModal()
            successAlert(`${t('alert.success')}!`, `${t('mail.form.alert.emailSuccessfullySent')}.`)
            emit('refreshSentEmails')
            await draft.discard()
            resetForm()
        }
    } catch (error: any) {
        const outcome = secureMailSendOutcome(undefined, error)
        if (outcome.kind === 'saved_not_delivered') {
            closeModal()
            warningAlert(t('alert.warning'), outcome.message)
            emit('refreshSentEmails')
            await draft.discard()
            resetForm()
        } else {
            state.error = error
        }
    }
    state.isPageLoading = false
}

function resetForm() {
    draft.reset()
    draftReady = false
    state.formEmail = {
        recipient: [],
        subject: '',
        content: '',
        encrypt_message: true,
        password: '',
        confirm_password: '',
        password_hint: '',
        fileOption: 'Attach file from computer',
        files: [],
        citizens_uuid: [],
        citizen_files: [],
        company_files: [],
    }
    v$.value.$reset()
}
</script>

<style>
/* Til/Emne sit in one panel like a mail program's header, so their own boxes go. */
#formEmail .compose-field input,
#formEmail .compose-field .multiselect,
#formEmail .compose-field [class*="border"] {
    border-color: transparent !important;
    box-shadow: none !important;
    background: transparent !important;
}

#formEmail .compose-field input {
    padding-left: 0.25rem !important;
}

#formEmail .compose-editor .ck-editor__editable_inline {
    min-height: 280px;
}

/* No frames around the editor: a soft toolbar strip and plain writing space. */
#formEmail .compose-editor .ck.ck-editor {
    border: 0 !important;
    border-radius: 0 !important;
    overflow: visible !important;
}

#formEmail .compose-editor .ck.ck-editor__main > .ck-editor__editable,
#formEmail .compose-editor .ck.ck-editor__main > .ck-editor__editable.ck-focused,
#formEmail .compose-editor .ck.ck-toolbar {
    border: 0 !important;
    box-shadow: none !important;
}

#formEmail .compose-editor .ck.ck-toolbar {
    border-radius: 10px !important;
    background: #f8fafc !important;
    /* Room on the right for "Indsæt underskrift", so formatting buttons never run under it. */
    padding-right: 11rem !important;
}

#formEmail .compose-editor .ck.ck-editor__main > .ck-editor__editable {
    padding: 0.75rem 0.75rem !important;
    background: transparent !important;
}

#formEmail .multiselect-dropdown {
    max-height: 5rem !important;
}
</style>