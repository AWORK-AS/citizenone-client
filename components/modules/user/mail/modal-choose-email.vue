<template>
    <div>
        <Modal size="md" :title="props.connectedAddress ? $t('mail.chooseYourEmailConfiguration.addTitle') : $t('mail.chooseYourEmailConfiguration.chooseYourEmailConfiguration')"
            :show="props.isModalOpen" @close="closeModal">
            <template #modal-body>
                <p v-if="props.connectedAddress" class="-mt-1 mb-4 flex items-start gap-2 rounded-lg bg-surface-50 px-3 py-2 text-[13px] text-slate-600">
                    <Icon name="ph:info" class="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <span>{{ $t('mail.chooseYourEmailConfiguration.addsNext', { address: props.connectedAddress }) }}</span>
                </p>
                <p v-else class="-mt-1 mb-4 text-[13.5px] text-slate-500">
                    {{ $t('mail.chooseYourEmailConfiguration.intro') }}
                </p>

                <!-- Two choices as cards: what each one is for says more than two equal buttons. -->
                <div class="grid gap-3 sm:grid-cols-2">
                    <button type="button" @click="loginViaMicrosoft" :disabled="state.isRedirecting"
                        class="mail-provider group flex flex-col items-start gap-3 rounded-xl border border-surface-200 bg-white p-4 text-left transition hover:border-primary-200 hover:bg-primary-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-70">
                        <span class="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-50 ring-1 ring-surface-200">
                            <Icon :name="state.isRedirecting ? 'ph:spinner-gap' : 'logos:microsoft-icon'" class="h-5 w-5" :class="state.isRedirecting && 'animate-spin text-primary'" aria-hidden="true" />
                        </span>
                        <span>
                            <span class="block text-[14px] font-semibold text-slate-900">{{ $t('mail.chooseYourEmailConfiguration.microsoftTitle') }}</span>
                            <span class="mt-0.5 block text-[12.5px] leading-snug text-slate-500">{{ $t('mail.chooseYourEmailConfiguration.microsoftHint') }}</span>
                        </span>
                        <span class="mt-auto inline-flex items-center gap-1 text-[13px] font-semibold text-primary">
                            {{ $t('mail.chooseYourEmailConfiguration.loginViaMicrosoft') }}
                            <Icon name="ph:caret-right" class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </span>
                    </button>
                    <button type="button" @click="state.modal.isConnectYourSmtpOpen = true"
                        class="mail-provider group flex flex-col items-start gap-3 rounded-xl border border-surface-200 bg-white p-4 text-left transition hover:border-primary-200 hover:bg-primary-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                        <span class="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 ring-1 ring-primary-100">
                            <Icon name="ph:envelope-simple" class="h-5 w-5 text-primary" aria-hidden="true" />
                        </span>
                        <span>
                            <span class="block text-[14px] font-semibold text-slate-900">{{ $t('mail.chooseYourEmailConfiguration.otherTitle') }}</span>
                            <span class="mt-0.5 block text-[12.5px] leading-snug text-slate-500">{{ $t('mail.chooseYourEmailConfiguration.otherHint') }}</span>
                        </span>
                        <span class="mt-auto inline-flex items-center gap-1 text-[13px] font-semibold text-primary">
                            {{ $t('mail.chooseYourEmailConfiguration.otherAction') }}
                            <Icon name="ph:caret-right" class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                        </span>
                    </button>
                </div>

                <!-- Microsoft connection guide -->
                <div class="mt-4 rounded-xl border border-surface-200 overflow-hidden">
                    <button type="button" :aria-expanded="state.isMicrosoftGuideOpen" aria-controls="ms-guide"
                        class="w-full flex items-center justify-between gap-2 px-4 py-2.5 bg-surface-50 text-left hover:bg-surface-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        @click="state.isMicrosoftGuideOpen = !state.isMicrosoftGuideOpen">
                        <span class="flex items-center gap-2 text-[13px] font-medium text-slate-700">
                            <Icon name="ph:question" class="w-4 h-4 text-slate-500" aria-hidden="true" />
                            {{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.title') }}
                        </span>
                        <Icon name="ph:caret-down" class="w-4 h-4 text-slate-500 transition-transform" :class="state.isMicrosoftGuideOpen && 'rotate-180'" aria-hidden="true" />
                    </button>
                    <div v-show="state.isMicrosoftGuideOpen"
                        id="ms-guide" class="border-t border-surface-200 px-4 py-3 bg-white space-y-3 text-[13px] text-slate-700">
                        <p>{{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.intro') }}</p>
                        <ol class="space-y-1.5 list-decimal list-inside">
                            <li>{{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.step1') }}</li>
                            <li>{{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.step2') }}</li>
                            <li>{{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.step3') }}</li>
                            <li>
                                {{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.step4') }}
                                <ul class="mt-1 ml-4 space-y-0.5 list-disc list-inside text-slate-500">
                                    <li>{{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.step4Accept') }}</li>
                                    <li>{{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.step4Request') }}</li>
                                </ul>
                                <p class="mt-1 ml-4 text-slate-500">
                                    {{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.step4Hint') }}
                                </p>
                            </li>
                            <li>{{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.step5') }}</li>
                            <li>{{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.step6') }}</li>
                        </ol>
                        <p class="text-slate-500">
                            {{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.stayConnected') }}
                        </p>
                        <div class="border-t border-surface-200 pt-2 space-y-2">
                            <p class="font-medium text-slate-700">
                                {{ $t('mail.chooseYourEmailConfiguration.microsoftGuide.troubleshootTitle') }}
                            </p>
                            <div>
                                <p class="font-medium text-slate-500">{{
                                    $t('mail.chooseYourEmailConfiguration.microsoftGuide.troubleshoot1Q') }}</p>
                                <p class="text-slate-500">{{
                                    $t('mail.chooseYourEmailConfiguration.microsoftGuide.troubleshoot1A') }}</p>
                            </div>
                            <div>
                                <p class="font-medium text-slate-500">{{
                                    $t('mail.chooseYourEmailConfiguration.microsoftGuide.troubleshoot2Q') }}</p>
                                <p class="text-slate-500">{{
                                    $t('mail.chooseYourEmailConfiguration.microsoftGuide.troubleshoot2A') }}</p>
                            </div>
                            <div>
                                <p class="font-medium text-slate-500">{{
                                    $t('mail.chooseYourEmailConfiguration.microsoftGuide.troubleshoot3Q') }}</p>
                                <p class="text-slate-500">{{
                                    $t('mail.chooseYourEmailConfiguration.microsoftGuide.troubleshoot3A') }}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <ModulesUserMailModalConfigureSmtp :isModalOpen="state.modal.isConnectYourSmtpOpen" formType="create"
                    @close="state.modal.isConnectYourSmtpOpen = false" @closeChooseEmail="closeChooseEmail" />
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
const runtimeConfig = useRuntimeConfig()

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    /** Set when opened from "Skift mailkonto": the account a new one replaces. */
    connectedAddress: {
        type: String,
        default: '',
    },
})

const emit = defineEmits(['close', 'refreshEmailConfig'])

const state = reactive({
    isMicrosoftGuideOpen: false,
    isRedirecting: false,
    modal: {
        isConnectYourSmtpOpen: false,
    },
})

function closeModal() {
    emit('close')
}

function closeChooseEmail() {
    emit('close')
    emit('refreshEmailConfig')
}

function loginViaMicrosoft() {
    // Microsoft's page takes a moment to open: show it is on its way.
    state.isRedirecting = true
    const oauthState = generateState()
    const params = new URLSearchParams()
    params.append('client_id', runtimeConfig.public.azureClientId)
    params.append('response_type', 'code')
    params.append('redirect_uri', runtimeConfig.public.azureRedirectUri)
    params.append('response_mode', 'query')
    params.append('scope', runtimeConfig.public.azureScopes)
    params.append('state', oauthState)
    const url = `https://login.microsoftonline.com/${runtimeConfig.public.azureTenantId}/oauth2/v2.0/authorize?${params.toString()}`
    navigateToExternalLink(url)
}

function generateState(): string {
    // Generate a random 10-byte state and convert it to hexadecimal
    const randomBytes = new Uint8Array(10)
    crypto.getRandomValues(randomBytes)
    return Array.from(randomBytes).map(byte => byte.toString(16).padStart(2, '0')).join('')
}

async function navigateToExternalLink(link: string) {
    await new Promise(resolve => setTimeout(resolve, 1000))
    await navigateTo(link, {
        external: true,
    })
}
</script>