<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <!-- The unread count in the tab shows new mail while you work elsewhere. -->
                <Title>{{ state.unreadEmails > 0 ? `(${state.unreadEmails > 99 ? '99+' : state.unreadEmails}) ` : '' }}{{ $t('mail.folders.archive') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>


            <Alert type="danger" :text="state?.error?.message"
                v-if="state.error?.message && state.error.message.length > 0" />

            <div>
                <div v-if="state.loading.isUserLoading" class="mt-44 flex items-center justify-center">
                    <span class="text-lg">
                        {{ t('mail.loading.loadingUserSettings') }}
                    </span>
                    <span class="dot1">.</span>
                    <span class="dot2">.</span>
                    <span class="dot3">.</span>
                    <span class="dot4">.</span>
                    <span class="dot5">.</span>
                </div>
                <div v-else>
                    <div v-if="state.loading.isEmailConfigurationLoading"
                        class="mt-44 flex items-center justify-center">
                        <span class="text-lg">
                            {{ t('mail.loading.loadingEmailConfigurations') }}
                        </span>
                        <span class="dot1">.</span>
                        <span class="dot2">.</span>
                        <span class="dot3">.</span>
                        <span class="dot4">.</span>
                        <span class="dot5">.</span>
                    </div>
                    <div v-else>
                        <div class="mt-44 flex items-center justify-center" v-if="!hasEmailConfiguration">
                            <div class="space-y-6">
                                <p>{{ $t('mail.connectYourMessage') }}.</p>
                                <div class="flex justify-center">
                                    <FormButton buttonStyle="primary"
                                        @click="state.modal.isChooseEmailConfiguration = true">
                                        {{ $t('mail.connectYourMail') }}
                                    </FormButton>
                                </div>
                            </div>
                        </div>
                        <div v-else>
                            <h1 class="sr-only">{{ $t('sidebar.mail') }}</h1>
                            <!-- Pulled up into the layout's top padding: Mail has no breadcrumb or title to fill it. -->
                            <div class="mail-shell flex bg-white rounded-xl border border-surface-200 overflow-hidden">
                                <ModulesUserMailSidebar :unreadMessage="state.unreadEmails"
                                    :unreadSecuredMessage="state.unreadSecuredMessage">
                                    <template #footer>
                                        <ModulesUserMailAccountMenu variant="footer"
                                            :hasAccount="hasEmailConfiguration"
                                            :connectedAddress="connectedAddress"
                                            @openSignatures="state.slideOver.isSignaturesOpen = true"
                                            @changeAccount="state.modal.isChooseEmailConfiguration = true"
                                            @disconnected="fetchEmailConfiguration"
                                            @switched="fetchEmailConfiguration" />
                                    </template>
                                </ModulesUserMailSidebar>
                                <ModulesUserMailSmtpInbox v-if="emailConfigurationType === 'smtp'" folder="archive"
                                    @setUnreadEmailsCount="setUnreadEmailsCount" />
                                <ModulesUserMailEntraInbox v-else-if="emailConfigurationType === 'entra'" folder="archive"
                                    @setUnreadEmailsCount="setUnreadEmailsCount"
                                    @requestReconnect="state.modal.isChooseEmailConfiguration = true" />
                                <!-- TODO(i18n): add mail.unsupportedConfiguration to lang/{en,dk,sv,no}.json -->
                                <div v-else class="grow mt-44 flex items-center justify-center text-center px-8">
                                    <p class="text-gray-500">
                                        {{
                                            $te('mail.unsupportedConfiguration') ?
                                                $t('mail.unsupportedConfiguration') :
                                                'We could not recognise your mail configuration. Please reconnect your mail.'
                                        }}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <ModulesUserMailModalChooseEmail :isModalOpen="state.modal.isChooseEmailConfiguration" :connectedAddress="hasEmailConfiguration ? connectedAddress : ''" formType="create"
                @close="state.modal.isChooseEmailConfiguration = false" @refreshEmailConfig="fetchEmailConfiguration" />
            <ModulesUserMailModalSendEmail :isModalOpen="state.modal.isSendEmailOpen"
                @close="state.modal.isSendEmailOpen = false" />
            <ModulesUserMailSignatureSignaturesSlideOver :isOpen="state.slideOver.isSignaturesOpen"
                @close="state.slideOver.isSignaturesOpen = false" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { mailSettingService } from "@/components/api/user/MailSettingService"
import { useUserStore } from '@/store/user'
import { useAlert } from '@/composables/alert'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'

const runtimeConfig = useRuntimeConfig()
const userStore = useUserStore() as any
const { errorAlert } = useAlert()
const { t } = useI18n()

const state = reactive({
    error: {} as Error,
    emailConfiguration: {} as any,
    loading: {
        isEmailConfigurationLoading: false,
        isUserLoading: true,
    },
    modal: {
        isChooseEmailConfiguration: false,
        isSendEmailOpen: false,
    },
    slideOver: {
        isSignaturesOpen: false,
    },
    unreadEmails: 0,
    unreadSecuredMessage: 0,
})

// GET /user/email-settings answers { data: [] } when the user has no email
// setting row at all (Laravel's default JsonResource wraps a null resource as
// an empty array), and { data: { id, type, ... } } - a single object, never a
// list - once one exists. `data` therefore never has a meaningful `.length`
// when a configuration exists, so this checks for content instead of the
// array-shaped absence of it.
const emailConfigurationType = computed(() => {
    const data = state.emailConfiguration?.data
    return Array.isArray(data) ? null : (data?.type ?? null)
})

// Address shown in the settings menu so the user can see which mailbox is
// connected before changing or disconnecting it.
const connectedAddress = computed(() => {
    const data = state.emailConfiguration?.data
    if (!data || Array.isArray(data)) return ''
    return data.type === 'entra' ? (data.ms_email ?? '') : (data.smtp_username ?? data.imap_username ?? '')
})

const hasEmailConfiguration = computed(() => {
    const data = state.emailConfiguration?.data
    return Array.isArray(data) ? data.length > 0 : !!data
})

watch(() => userStore.getUser, (user: any) => {
    if (user) {
        state.loading.isUserLoading = false
        if (!user?.has_mail_access) {
            navigateTo(`/overview`)
            errorAlert(`${t('alert.somethingWentWrong')}!`, `${t('youDontHaveAccessToThisPage')}.`)
        } else {
            fetchEmailConfiguration()
        }
    }
})

watch(() => state.modal.isChooseEmailConfiguration, (isChooseEmailConfiguration: boolean) => {
    if (!isChooseEmailConfiguration) {
        fetchEmailConfiguration()
    }
})

async function fetchEmailConfiguration() {
    state.error = {}
    state.loading.isEmailConfigurationLoading = true
    try {
        const response = await mailSettingService.getMailSettings()
        if (response) {
            state.emailConfiguration = response
        }
    } catch (error: any) {
        state.error = error
    }
    finally {
        state.loading.isEmailConfigurationLoading = false
    }
}

function setUnreadEmailsCount(count: any) {
    state.unreadEmails = count.unreadEmails
    state.unreadSecuredMessage = count.unreadSecuredMessage
}
</script>