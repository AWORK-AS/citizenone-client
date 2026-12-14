<template>
    <div>
        <Modal size="sm" :title="$t('mail.connectYourMail')" :show="props.isModalOpen" @close="closeModal">
            <template #modal-body>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <form @submit.prevent="submitForm()" id="formConfigureSMTP">
                        <Alert type="danger" :text="state?.error?.message"
                            v-if="state.error?.message && state.error.message.length > 0" />
                        <p class="mb-3 text-xs text-gray-600">{{ $t('mail.settings.help.findSettings') }}</p>
                        <!-- Roadmap #260: most people don't know their server names. One click fills them in. -->
                        <div class="mb-4 space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
                            <p class="text-xs font-medium text-gray-700">{{ $t('mail.settings.providers.title') }}</p>
                            <div class="flex flex-wrap gap-2">
                                <button v-for="provider in MAIL_PROVIDERS" :key="provider.name" type="button"
                                    class="rounded-full border px-3 py-1 text-xs font-medium transition-colors"
                                    :class="state.provider === provider.name ? 'border-primary bg-primary/10 text-primary' : 'border-gray-300 bg-white text-gray-700 hover:border-primary'"
                                    @click="useProvider(provider)">
                                    {{ provider.name }}
                                </button>
                            </div>
                            <p class="text-xs text-gray-500">{{ $t('mail.settings.providers.hint') }}</p>
                        </div>
                        <div class="space-y-3">
                            <div class="space-y-1">
                                <FormLabelWithHelp for="smtp_host" :label="$t('mail.settings.smtpHost')"
                                    :help="$t('mail.settings.help.smtpHost')"
                                    :helpLabel="$t('mail.settings.help.ariaLabel', { field: $t('mail.settings.smtpHost') })" />
                                <FormTextField id="smtp_host" name="smtp_host"
                                    :placeholder="$t('mail.settings.smtpHost')" v-model="state.formEmail.smtp_host" />
                                <p class="text-xs text-gray-500">{{ $t('mail.settings.hint.smtpHost') }}</p>
                                <FormError :error="v$?.formEmail?.smtp_host?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.smtp_host?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabelWithHelp for="smtp_port" :label="$t('mail.settings.smtpPort')"
                                    :help="$t('mail.settings.help.smtpPort')"
                                    :helpLabel="$t('mail.settings.help.ariaLabel', { field: $t('mail.settings.smtpPort') })" />
                                <FormTextField id="smtp_port" name="smtp_port"
                                    :placeholder="$t('mail.settings.smtpPort')" v-model="state.formEmail.smtp_port" />
                                <p class="text-xs text-gray-500">{{ $t('mail.settings.hint.smtpPort') }}</p>
                                <FormError :error="v$?.formEmail?.smtp_port?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.smtp_port?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabelWithHelp for="smtp_username" :label="$t('mail.settings.smtpUsername')"
                                    :help="$t('mail.settings.help.smtpUsername')"
                                    :helpLabel="$t('mail.settings.help.ariaLabel', { field: $t('mail.settings.smtpUsername') })" />
                                <FormTextField id="smtp_username" name="smtp_username"
                                    :placeholder="$t('mail.settings.smtpUsername')"
                                    v-model="state.formEmail.smtp_username" />
                                <FormError :error="v$?.formEmail?.smtp_username?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.smtp_username?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabelWithHelp for="smtp_password" :label="$t('mail.settings.smtpPassword')"
                                    :help="$t('mail.settings.help.smtpPassword')"
                                    :helpLabel="$t('mail.settings.help.ariaLabel', { field: $t('mail.settings.smtpPassword') })" />
                                <FormPasswordField id="smtp_password" name="smtp_password"
                                    :placeholder="$t('mail.settings.smtpPassword')"
                                    v-model="state.formEmail.smtp_password" />
                                <FormError :error="v$?.formEmail?.smtp_password?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.smtp_password?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabelWithHelp for="smtp_encryption" :label="$t('mail.settings.smtpEncryption')"
                                    :help="$t('mail.settings.help.smtpEncryption')"
                                    :helpLabel="$t('mail.settings.help.ariaLabel', { field: $t('mail.settings.smtpEncryption') })" />
                                <FormSelect id="smtp_encryption" :options="encryptionOptions"
                                    v-model="state.formEmail.smtp_encryption" />
                                <FormError :error="v$?.formEmail?.smtp_encryption?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.smtp_encryption?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabelWithHelp for="imap_host" :label="$t('mail.settings.imapHost')"
                                    :help="$t('mail.settings.help.imapHost')"
                                    :helpLabel="$t('mail.settings.help.ariaLabel', { field: $t('mail.settings.imapHost') })" />
                                <FormTextField id="imap_host" name="imap_host"
                                    :placeholder="$t('mail.settings.imapHost')" v-model="state.formEmail.imap_host" />
                                <FormError :error="v$?.formEmail?.imap_host?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.imap_host?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabelWithHelp for="imap_port" :label="$t('mail.settings.imapPort')"
                                    :help="$t('mail.settings.help.imapPort')"
                                    :helpLabel="$t('mail.settings.help.ariaLabel', { field: $t('mail.settings.imapPort') })" />
                                <FormTextField id="imap_port" name="imap_port"
                                    :placeholder="$t('mail.settings.imapPort')" v-model="state.formEmail.imap_port" />
                                <FormError :error="v$?.formEmail?.imap_port?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.imap_port?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabelWithHelp for="imap_username" :label="$t('mail.settings.imapUsername')"
                                    :help="$t('mail.settings.help.imapUsername')"
                                    :helpLabel="$t('mail.settings.help.ariaLabel', { field: $t('mail.settings.imapUsername') })" />
                                <FormTextField id="imap_username" name="imap_username"
                                    :placeholder="$t('mail.settings.imapUsername')"
                                    v-model="state.formEmail.imap_username" />
                                <FormError :error="v$?.formEmail?.imap_username?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.imap_username?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabelWithHelp for="imap_password" :label="$t('mail.settings.imapPassword')"
                                    :help="$t('mail.settings.help.imapPassword')"
                                    :helpLabel="$t('mail.settings.help.ariaLabel', { field: $t('mail.settings.imapPassword') })" />
                                <FormPasswordField id="imap_password" name="imap_password"
                                    :placeholder="$t('mail.settings.imapPassword')"
                                    v-model="state.formEmail.imap_password" />
                                <FormError :error="v$?.formEmail?.imap_password?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.imap_password?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabelWithHelp for="imap_encryption" :label="$t('mail.settings.portEncryption')"
                                    :help="$t('mail.settings.help.imapEncryption')"
                                    :helpLabel="$t('mail.settings.help.ariaLabel', { field: $t('mail.settings.portEncryption') })" />
                                <FormSelect id="imap_encryption" :options="encryptionOptions"
                                    v-model="state.formEmail.imap_encryption" />
                                <FormError :error="v$?.formEmail?.imap_encryption?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.imap_encryption?.[0]" />
                            </div>
                        </div>
                        <!-- Gmail App Password guide -->
                        <div class="mt-4 border border-[#FEE2E2] rounded-xl overflow-hidden">
                            <button type="button"
                                class="w-full flex items-center justify-between px-4 py-3 bg-[#FFF5F5] text-left"
                                @click="state.isGuideOpen = !state.isGuideOpen">
                                <div class="flex items-center gap-2">
                                    <Icon name="ph:google-logo" class="w-4 h-4 text-[#B91C1C]" />
                                    <span class="text-[13px] font-medium text-[#B91C1C]">
                                        {{ $t('mail.settings.gmailGuide.title') }}
                                    </span>
                                </div>
                                <Icon :name="state.isGuideOpen ? 'ph:caret-up' : 'ph:caret-down'"
                                    class="w-4 h-4 text-[#B91C1C]" />
                            </button>
                            <div v-show="state.isGuideOpen"
                                class="px-4 py-3 bg-white space-y-3 text-[13px] text-[#374151]">
                                <p>{{ $t('mail.settings.gmailGuide.intro') }}</p>
                                <ol class="space-y-1.5 list-decimal list-inside">
                                    <li>{{ $t('mail.settings.gmailGuide.step1') }}</li>
                                    <li>{{ $t('mail.settings.gmailGuide.step2') }}</li>
                                    <li>{{ $t('mail.settings.gmailGuide.step3') }}</li>
                                    <li>{{ $t('mail.settings.gmailGuide.step4') }}</li>
                                    <li>{{ $t('mail.settings.gmailGuide.step5') }}</li>
                                    <li>
                                        {{ $t('mail.settings.gmailGuide.step6') }}
                                        <ul class="mt-1 ml-4 space-y-0.5 list-disc list-inside text-[#6B7280]">
                                            <li>{{ $t('mail.settings.gmailGuide.step6Username') }}</li>
                                            <li>{{ $t('mail.settings.gmailGuide.step6Password') }}</li>
                                        </ul>
                                    </li>
                                </ol>
                                <p class="text-[#6B7280]">{{ $t('mail.settings.gmailGuide.oauthNote') }}</p>
                                <a href="https://myaccount.google.com/apppasswords" target="_blank"
                                    rel="noopener noreferrer"
                                    class="inline-flex items-center gap-1 text-[#205E77] hover:underline font-medium">
                                    <Icon name="ph:arrow-square-out" class="w-3.5 h-3.5" />
                                    myaccount.google.com/apppasswords
                                </a>
                            </div>
                        </div>

                        <!-- Outlook / Microsoft 365 app password guide -->
                        <div class="mt-4 border border-[#DEECF9] rounded-xl overflow-hidden">
                            <button type="button"
                                class="w-full flex items-center justify-between px-4 py-3 bg-[#F0F6FD] text-left"
                                @click="state.isMicrosoftGuideOpen = !state.isMicrosoftGuideOpen">
                                <div class="flex items-center gap-2">
                                    <Icon name="ph:microsoft-outlook-logo" class="w-4 h-4 text-[#0078D4]" />
                                    <span class="text-[13px] font-medium text-[#0078D4]">
                                        {{ $t('mail.settings.microsoftGuide.title') }}
                                    </span>
                                </div>
                                <Icon :name="state.isMicrosoftGuideOpen ? 'ph:caret-up' : 'ph:caret-down'"
                                    class="w-4 h-4 text-[#0078D4]" />
                            </button>
                            <div v-show="state.isMicrosoftGuideOpen"
                                class="px-4 py-3 bg-white space-y-3 text-[13px] text-[#374151]">
                                <p>{{ $t('mail.settings.microsoftGuide.intro') }}</p>
                                <ol class="space-y-1.5 list-decimal list-inside">
                                    <li>{{ $t('mail.settings.microsoftGuide.step1') }}</li>
                                    <li>{{ $t('mail.settings.microsoftGuide.step2') }}</li>
                                    <li>{{ $t('mail.settings.microsoftGuide.step3') }}</li>
                                    <li>{{ $t('mail.settings.microsoftGuide.step4') }}</li>
                                </ol>
                                <p class="text-[#6B7280]">{{ $t('mail.settings.microsoftGuide.workAccountNote') }}</p>
                                <a href="https://account.microsoft.com/security" target="_blank"
                                    rel="noopener noreferrer"
                                    class="inline-flex items-center gap-1 text-[#205E77] hover:underline font-medium">
                                    <Icon name="ph:arrow-square-out" class="w-3.5 h-3.5" />
                                    account.microsoft.com/security
                                </a>
                            </div>
                        </div>

                        <div class="mt-6">
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <FormButton type="button" buttonStyle="cancel" @click="emit('close')">
                                    {{ $t('cancel') }}
                                </FormButton>
                                <FormButton type="submit" buttonStyle="primary">
                                    {{ props.formType === 'create' ? $t('mail.settings.connect') :
                                        $t('update') }}
                                </FormButton>
                            </div>
                        </div>
                    </form>
                </LoadingSpinner>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import { mailSettingService } from "@/components/api/user/MailSettingService"
import { useVuelidate } from "@vuelidate/core"
import { required, helpers } from '@vuelidate/validators'
import { useAlert } from '@/composables/alert'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'

const props = defineProps({
    formType: {
        type: String,
        required: true,
    },
    isModalOpen: {
        type: Boolean,
        required: true,
    },
})

const emit = defineEmits(['close', 'closeChooseEmail'])
const { successAlert } = useAlert()
const { t } = useI18n()

// Settings published by each provider. Gmail needs an app password (guide below).
const MAIL_PROVIDERS = [
    { name: 'Gmail', guide: 'gmail', smtp: ['smtp.gmail.com', '587', 'TLS'], imap: ['imap.gmail.com', '993', 'SSL'] },
    { name: 'Outlook / Microsoft 365', guide: 'microsoft', smtp: ['smtp.office365.com', '587', 'TLS'], imap: ['outlook.office365.com', '993', 'SSL'] },
    { name: 'One.com', guide: '', smtp: ['send.one.com', '465', 'SSL'], imap: ['imap.one.com', '993', 'SSL'] },
    { name: 'Simply.com', guide: '', smtp: ['smtp.simply.com', '587', 'TLS'], imap: ['imap.simply.com', '993', 'SSL'] },
]

function useProvider(provider: typeof MAIL_PROVIDERS[number]) {
    state.provider = provider.name
    const form = state.formEmail
    ;[form.smtp_host, form.smtp_port, form.smtp_encryption] = provider.smtp
    ;[form.imap_host, form.imap_port, form.imap_encryption] = provider.imap
    // The username is almost always the full email address, for both.
    if (form.smtp_username && !form.imap_username) form.imap_username = form.smtp_username
    if (provider.guide === 'gmail') state.isGuideOpen = true
    if (provider.guide === 'microsoft') state.isMicrosoftGuideOpen = true
}

const encryptionOptions = [
    { value: 'SSL', label: 'SSL' },
    { value: 'TLS', label: 'TLS' },
    { value: 'STARTTLS', label: 'STARTTLS' },
]

const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    isGuideOpen: false,
    isMicrosoftGuideOpen: false,
    provider: '',
    formEmail: {
        smtp_host: '',
        smtp_port: '',
        smtp_username: '',
        smtp_password: '',
        smtp_encryption: '',
        imap_host: '',
        imap_port: '',
        imap_username: '',
        imap_password: '',
        imap_encryption: '',
    },
})

const isHostName = (value: string) => !value || !String(value).includes('@')

const rules = computed(() => {
    return {
        formEmail: {
            smtp_host: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                // A mail address here ("name@firma.dk") is the most common mistake; the server then fails with a vague error.
                notAnAddress: helpers.withMessage(() => t('mail.settings.hostNotAddress'), isHostName),
            },
            smtp_port: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
            smtp_username: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
            smtp_password: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
            imap_host: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                // A mail address here ("name@firma.dk") is the most common mistake; the server then fails with a vague error.
                notAnAddress: helpers.withMessage(() => t('mail.settings.hostNotAddress'), isHostName),
            },
            imap_port: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
            imap_username: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
            imap_password: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
        },
    }
})

const v$ = useVuelidate(rules, state)

watch(() => props.isModalOpen, (isModalOpen) => {
    if (isModalOpen) {
        fetchEmailConfiguration()
    }
})

function closeModal() {
    emit('close')
}

function submitForm() {
    state.error = {}
    v$.value.$validate()
    if (!v$.value.$error) {
        saveEmailConfiguration()
    }
}

async function fetchEmailConfiguration() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await mailSettingService.getMailSettings()
        if (response?.data) {
            state.formEmail = {
                smtp_host: response?.data?.smtp_host?.toString(),
                smtp_port: response?.data?.smtp_port?.toString(),
                smtp_username: response?.data?.smtp_username?.toString(),
                smtp_password: response?.data?.smtp_password?.toString(),
                smtp_encryption: response?.data?.smtp_encryption?.toString(),
                imap_host: response?.data?.imap_host?.toString(),
                imap_port: response?.data?.imap_port?.toString(),
                imap_username: response?.data?.imap_username?.toString(),
                imap_password: response?.data?.imap_password?.toString(),
                imap_encryption: response?.data?.imap_encryption?.toString(),
            }
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function saveEmailConfiguration() {
    state.error = {}
    state.isPageLoading = true
    try {
        const params = {
            smtp_host: state.formEmail.smtp_host,
            smtp_port: state.formEmail.smtp_port,
            smtp_username: state.formEmail.smtp_username,
            smtp_password: state.formEmail.smtp_password,
            smtp_encryption: state.formEmail.smtp_encryption,
            imap_host: state.formEmail.imap_host,
            imap_port: state.formEmail.imap_port,
            imap_username: state.formEmail.imap_username,
            imap_password: state.formEmail.imap_password,
            imap_encryption: state.formEmail.imap_encryption,
        }
        const response = await mailSettingService.saveUpdateMailSettings(params)
        if (response?.data) {
            closeModal()
            emit('closeChooseEmail')
            successAlert(`${t('alert.success')}!`, `${t('mail.settings.alert.mailConfigurationSuccessfullySaved')}.`)
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}
</script>

