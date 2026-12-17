<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <!-- The unread count in the tab shows new mail while you work elsewhere. -->
                <Title>{{ state.unreadEmails > 0 ? `(${state.unreadEmails > 99 ? '99+' : state.unreadEmails}) ` : '' }}{{ $t('mail.secured.securedMail') }} - {{ runtimeConfig?.public?.appName }}</Title>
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
                        <div class="mt-44 flex items-center justify-center" v-if="!state.hasEmailConfiguration">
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
                                            :hasAccount="state.hasEmailConfiguration"
                                            :connectedAddress="connectedAddress"
                                            @openSignatures="state.slideOver.isSignaturesOpen = true"
                                            @changeAccount="state.modal.isChooseEmailConfiguration = true"
                                            @disconnected="fetchEmailConfiguration"
                                            @switched="fetchEmailConfiguration" />
                                    </template>
                                </ModulesUserMailSidebar>
                                <!-- "Send e-mail" in the folder column opens the form here, as in the inbox. -->
                                <div class="grow flex flex-col min-w-0 bg-white" v-if="compose.state.value.isOpen">
                                    <ModulesUserMailComposePane @refreshSentEmails="refreshSecuredMails" />
                                </div>
                                <div class="grow flex items-center justify-center" v-else-if="state.loading.isEmailsLoading">
                                    <span class="text-lg">
                                        {{ t('mail.loading.loadingYourEmails') }}
                                    </span>
                                    <span class="dot1">.</span>
                                    <span class="dot2">.</span>
                                    <span class="dot3">.</span>
                                    <span class="dot4">.</span>
                                    <span class="dot5">.</span>
                                </div>
                                <div class="grow" v-else>
                                    <div class="relative">
                                        <div class="mail-pane-height overflow-y-auto">
                                            <div v-for="(email, emailIndex) in state.emails" :key="emailIndex" :class="[
                                                email?.is_read ? 'bg-gray-100 hover:bg-gray-200' : 'bg-white hover:bg-gray-100',
                                                'px-4 py-3 cursor-pointer border-b-0.5 border-gray-300'

                                            ]" @click="setSelectedEmail(emailIndex, email)">
                                                <div>
                                                    <div class="flex items-center gap-x-2">
                                                        <div>
                                                            <Icon name="ph:lock-key-fill"
                                                                class="w-4 h-4 text-[#95cf55]" />
                                                        </div>
                                                        <img :src="avatarUrl(`${email?.email}`)"
                                                            class="rounded-full w-11 h-11 object-cover" />
                                                        <div class="grow">
                                                            <div class="flex justify-between gap-3">
                                                                <p class="text-xs">
                                                                    {{ email?.email }}
                                                                </p>
                                                                <div class="flex justify-end" v-if="!email?.is_read">
                                                                    <div class="w-2 h-2 rounded-full bg-[#D27B7B]">
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <p class="text-xs line-clamp-1"
                                                                v-if="email?.subject && email?.subject?.length > 0">
                                                                {{ email?.subject }}
                                                            </p>
                                                            <p class="text-sm line-clamp-1">
                                                                {{ email?.message }}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                                <p class="text-xs text-right">
                                                    {{ formatDateTimeToReadable(email?.created_at) }}
                                                </p>
                                            </div>
                                            <div class="text-center py-3 text-gray-500 text-sm"
                                                v-if="state.loading.isEmailsLoadingMore">
                                                {{ $t('mail.loading.loadingYourEmails') }}
                                                <span class="dot1">.</span>
                                                <span class="dot2">.</span>
                                                <span class="dot3">.</span>
                                                <span class="dot4">.</span>
                                                <span class="dot5">.</span>
                                            </div>
                                            <div class="text-center py-3" v-else
                                                v-if="state.pagination?.next_page_url !== null">
                                                <button class="text-sm"
                                                    @click="fetchEmails(parseInt(state.pagination?.current_page) + 1)">
                                                    {{ $t('mail.loadMore') }}
                                                </button>
                                            </div>
                                        </div>
                                        <div v-if="state.showOnFirstLoad" :class="[
                                            state.selectedEmail && 'slide-from-right',
                                            !state.selectedEmail && 'slide-to-right',
                                            'absolute top-0 left-0 h-full w-full bg-white rounded-md overflow-x-scroll divide-y divide-gray-100'
                                        ]">
                                            <div class="px-6 py-4">
                                                <div class="flex justify-between">
                                                    <button class="flex items-center gap-x-2"
                                                        @click="state.selectedEmail = null">
                                                        <Icon name="ph:arrow-left" size="20" class="text-black" />
                                                        <span>{{ $t('back') }}</span>
                                                    </button>
                                                    <div class="flex items-center gap-x-1">
                                                        <Icon name="ph:lock-key-fill" class="w-6 h-6 text-[#95cf55]" />
                                                        <p class="text-sm">
                                                            {{ $t('mail.secured.encrypted') }}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div class="mt-3 space-y-3">
                                                    <div>
                                                        <p class="text-sm">
                                                            {{
                                                                formatDateTimeToReadable(state.selectedEmail?.created_at)
                                                            }}
                                                        </p>
                                                        <p class="text-lg font-semibold">
                                                            {{ state.selectedEmail?.subject }}
                                                        </p>
                                                        <p>
                                                            {{ $t('mail.secured.from') }}:
                                                            {{ state?.selectedEmail?.sender?.firstname }}
                                                            {{ state?.selectedEmail?.sender?.lastname }}
                                                            {{ state?.selectedEmail?.from }}
                                                        </p>
                                                        <div class="flex items-center gap-x-1">
                                                            <p>
                                                                {{ $t('mail.secured.to') }}:
                                                            </p>
                                                            <div class="text-xxs flex flex-wrap gap-1">
                                                                <span
                                                                    v-for="(receipient, index) in state?.selectedEmail?.receipient_emails"
                                                                    :key=index
                                                                    class="bg-primary px-2 py-1 text-white rounded-md">
                                                                    {{ receipient }}
                                                                </span>
                                                            </div>
                                                            <p>
                                                                {{ state?.selectedEmail?.to }}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div v-safe-html="state.selectedEmail?.message" />
                                                    <div class="flex flex-wrap items-center gap-2">
                                                        <div v-for="(attachment, attachmentIndex) in state.selectedEmail?.attachments"
                                                            :key="attachmentIndex" class="border border-gray-200 rounded-sm">
                                                            <div class="cursor-pointer flex items-center gap-x-2 p-2"
                                                                @click="downloadAttachment(attachment?.file_url, attachment?.file_name)">
                                                                <div class="flex items-center" v-if="isPdf(attachment?.file_name)">
                                                                    <Icon name="ph:file-pdf" class="h-5 w-5 text-red-600"
                                                                        aria-hidden="true" />
                                                                </div>
                                                                <div class="flex items-center"
                                                                    v-else-if="isWord(attachment?.file_name)">
                                                                    <Icon name="ph:file-doc" class="h-5 w-5 text-blue-600"
                                                                        aria-hidden="true" />
                                                                </div>
                                                                <div class="flex items-center"
                                                                    v-else-if="isExcel(attachment?.file_name)">
                                                                    <Icon name="ph:file-xls" class="h-5 w-5 text-green-600"
                                                                        aria-hidden="true" />
                                                                </div>
                                                                <div class="flex items-center"
                                                                    v-else-if="isPpt(attachment?.file_name)">
                                                                    <Icon name="ph:file-ppt" class="h-5 w-5 text-purple-600"
                                                                        aria-hidden="true" />
                                                                </div>
                                                                <div class="flex items-center"
                                                                    v-else-if="isImage(attachment?.file_name)">
                                                                    <Icon name="ph:file-image" class="h-5 w-5 text-yellow-600"
                                                                        aria-hidden="true" />
                                                                </div>
                                                                <div class="flex items-center" v-else>
                                                                    <Icon name="ph:file" class="h-5 w-5 text-gray-600"
                                                                        aria-hidden="true" />
                                                                </div>
                                                                <p class="text-xs">
                                                                    {{ attachment?.file_name }}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <p class="flex items-center gap-x-1 text-xs">
                                                        <span>
                                                            {{ $t('mail.secured.sent.sentWith') }}
                                                        </span>
                                                        <span class="text-primary">
                                                            {{ $t('mail.secured.sent.citizenOneMail') }}
                                                        </span>
                                                        <span class="lowercase">
                                                            {{ $t('mail.secured.sent.viaSecuredMail') }}.
                                                        </span>
                                                    </p>
                                                </div>
                                                <ModulesUserMailReplySecuredMailForm
                                                    :selectedEmail="state.selectedEmail"
                                                    @close="state.showReplyForm = false" v-if="state.showReplyForm" />
                                                <div class="mt-5 flex items-center" v-else>
                                                    <FormButton buttonStyle="primary" class="w-fit rounded-md"
                                                        @click="state.showReplyForm = !state.showReplyForm">
                                                        <Icon name="ph:arrow-bend-up-left" size="w-10 h-10" />
                                                        {{ $t('mail.reply') }}
                                                    </FormButton>
                                                </div>
                                            </div>
                                            <div class="space-y-3 px-6 py-4"
                                                v-for="(history, historyIndex) in state.selectedEmail?.history"
                                                :key="historyIndex">
                                                <div>
                                                    <p class="text-sm">
                                                        {{ formatDateTimeToReadable(history?.created_at) }}
                                                    </p>
                                                    <p>
                                                        {{ $t('mail.secured.from') }}:
                                                        {{ history?.from }}
                                                    </p>
                                                    <div class="flex items-center gap-x-1">
                                                        <p>
                                                            {{ $t('mail.secured.to') }}:
                                                        </p>
                                                        <div>
                                                            {{ history?.recipient_emails?.join('; ') }}
                                                        </div>
                                                    </div>
                                                </div>
                                                <p class="text-lg font-semibold"
                                                    v-if="history?.subject && history?.subject?.length > 0">
                                                    {{ history?.subject }}
                                                </p>
                                                <div v-safe-html="history?.message"></div>
                                                <div class="flex flex-wrap items-center gap-2">
                                                    <div v-for="(attachment, attachmentIndex) in history?.attachments"
                                                        :index="attachmentIndex"
                                                        class="border border-gray-200 rounded-sm">
                                                        <div class="cursor-pointer flex items-center gap-x-2 p-2"
                                                            @click="downloadAttachment(attachmentUrl(attachment), attachmentName(attachment))">
                                                            <div class="flex items-center"
                                                                v-if="isPdf(attachmentName(attachment))">
                                                                <Icon name="ph:file-pdf" class="h-5 w-5 text-red-600"
                                                                    aria-hidden="true" />
                                                            </div>
                                                            <div class="flex items-center"
                                                                v-else-if="isWord(attachmentName(attachment))">
                                                                <Icon name="ph:file-doc" class="h-5 w-5 text-blue-600"
                                                                    aria-hidden="true" />
                                                            </div>
                                                            <div class="flex items-center"
                                                                v-else-if="isExcel(attachmentName(attachment))">
                                                                <Icon name="ph:file-xls" class="h-5 w-5 text-green-600"
                                                                    aria-hidden="true" />
                                                            </div>
                                                            <div class="flex items-center"
                                                                v-else-if="isPpt(attachmentName(attachment))">
                                                                <Icon name="ph:file-ppt" class="h-5 w-5 text-purple-600"
                                                                    aria-hidden="true" />
                                                            </div>
                                                            <div class="flex items-center"
                                                                v-else-if="isImage(attachmentName(attachment))">
                                                                <Icon name="ph:file-image"
                                                                    class="h-5 w-5 text-yellow-600"
                                                                    aria-hidden="true" />
                                                            </div>
                                                            <div class="flex items-center" v-else>
                                                                <Icon name="ph:file" class="h-5 w-5 text-gray-600"
                                                                    aria-hidden="true" />
                                                            </div>
                                                            <p class="text-xs">
                                                                {{ attachmentName(attachment) }}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                                <p class="flex items-center gap-x-1 text-xs">
                                                    <span>
                                                        {{ $t('mail.secured.sent.sentWith') }}
                                                    </span>
                                                    <span class="text-primary">
                                                        {{ $t('mail.secured.sent.citizenOneMail') }}
                                                    </span>
                                                    <span class="lowercase">
                                                        {{ $t('mail.secured.sent.viaSecuredMail') }}.
                                                    </span>
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <ModulesUserMailModalChooseEmail :isModalOpen="state.modal.isChooseEmailConfiguration" :connectedAddress="hasEmailConfiguration ? connectedAddress : ''" formType="create"
                @close="state.modal.isChooseEmailConfiguration = false" />
            <ModulesUserMailModalSendEmail :isModalOpen="state.modal.isSendEmailOpen"
                @close="state.modal.isSendEmailOpen = false" />
            <ModulesUserSecuredMailModalDownloadFile :isModalOpen="state.modal.isDownloadAttachment"
                :selectedAttachment="state.selectedAttachment" :selectedAttachmentName="state.selectedAttachmentName" @close="state.modal.isDownloadAttachment = false" />
            <ModulesUserMailSignatureSignaturesSlideOver :isOpen="state.slideOver.isSignaturesOpen"
                @close="state.slideOver.isSignaturesOpen = false" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { mailSMTPService } from "@/components/api/user/MailSMTPService"
import { mailSettingService } from "@/components/api/user/MailSettingService"
import { useUserStore } from '@/store/user'
import { useAlert } from '@/composables/alert'
import { useI18n } from "vue-i18n"
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { fileHelper } from '@/composables/fileHelper'
import type { Error } from '@/types'
import { useMailCompose } from '@/composables/useMailCompose'

const runtimeConfig = useRuntimeConfig()
const userStore = useUserStore() as any
const { formatDateTimeToReadable } = useDatetimeFormatter()
const { isImage, isExcel, isPdf, isPpt, isWord } = fileHelper()
const { errorAlert } = useAlert()
const { t } = useI18n()
const compose = useMailCompose()

const state = reactive({
    error: {} as Error,
    emails: [] as any,
    hasEmailConfiguration: false,
    emailConfiguration: {} as any,
    loading: {
        isEmailConfigurationLoading: false,
        isEmailsLoading: false,
        isEmailsLoadingMore: false,
        isUserLoading: true,
    },
    modal: {
        isChooseEmailConfiguration: false,
        isDownloadAttachment: false,
        isSendEmailOpen: false,
    },
    pagination: {} as any,
    selectedAttachment: '' as any,
    selectedAttachmentName: '' as string,
    selectedEmail: null as any,
    showOnFirstLoad: false,
    showReplyForm: false,
    slideOver: {
        isSignaturesOpen: false,
    },
    unreadEmails: 0,
    unreadSecuredMessage: 0,
})

watch(() => userStore.getUser, (user: any) => {
    if (user) {
        state.loading.isUserLoading = false
        if (!user?.is_secure_mail_active) {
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

// Address shown in the settings menu so the user can see which mailbox is
// connected before changing or disconnecting it.
const connectedAddress = computed(() => {
    const data = state.emailConfiguration?.data
    if (!data || Array.isArray(data)) return ''
    return data.type === 'entra' ? (data.ms_email ?? '') : (data.smtp_username ?? data.imap_username ?? '')
})

async function fetchEmailConfiguration() {
    state.error = {}
    state.loading.isEmailConfigurationLoading = true
    try {
        const response = await mailSettingService.getMailSettings()
        if (response) {
            state.emailConfiguration = response
            // Reset as well, so the page falls back to "Connect your mail"
            // right after the mailbox is disconnected.
            state.hasEmailConfiguration = !!response?.data?.id
            if (state.hasEmailConfiguration) {
                fetchEmails(1)
            }
        }
    } catch (error: any) {
        state.error = error
    }
    finally {
        state.loading.isEmailConfigurationLoading = false
    }
}

// A mail just sent is a secure mail too, so the list is loaded again from the top.
function refreshSecuredMails() {
    state.emails = []
    fetchEmails(1)
}

async function fetchEmails(pageNumber: number) {
    state.error = {}
    if (pageNumber > 1) {
        state.loading.isEmailsLoadingMore = true
    } else {
        state.loading.isEmailsLoading = true
    }
    try {
        const params = {
            page: pageNumber,
        }
        const response = await mailSMTPService.getSecuredMails(params)
        if (response?.data) {
            state.emails.push(...response?.data?.data)
            state.unreadEmails = response?.unread_emails ?? 0
            state.unreadSecuredMessage = response?.unread_secured_emails ?? 0
            state.pagination = response?.data
        }
    } catch (error: any) {
        state.error = error
    } finally {
        state.loading.isEmailsLoading = false
        state.loading.isEmailsLoadingMore = false
    }
}

async function setSelectedEmail(emailIndex: any, email: any) {
    state.showOnFirstLoad = true
    state.selectedEmail = email
    if (!state.emails[emailIndex].is_read) {
        state.emails[emailIndex].is_read = true
        state.error = {}
        try {
            const emailUuid = email?.uuid
            const response = await mailSMTPService.readSecuredMail(emailUuid)
            if (response) {
                if (state.unreadSecuredMessage > 0) {
                    state.unreadSecuredMessage--
                }
            }
        } catch (error: any) {
            state.error = error
        }
    }
}

function downloadAttachment(attachment: any, fileName?: string) {
    state.modal.isDownloadAttachment = true
    state.selectedAttachment = attachment
    state.selectedAttachmentName = fileName ?? ''
}

// `history` mixes two shapes: the original encrypted mail's own attachments
// are plain URL strings, but every reply's attachments are
// `{file_url, file_name}` objects - these two spots are the only place both
// shapes are rendered through the same markup.
function attachmentUrl(attachment: any): string {
    return typeof attachment === 'string' ? attachment : attachment?.file_url
}

function attachmentName(attachment: any): string {
    if (typeof attachment === 'string') return attachment.split('/').pop() ?? ''
    return attachment?.file_name || attachment?.file_url?.split('/').pop() || ''
}
</script>

<style>
@keyframes blink {
    0% {
        opacity: 0;
    }

    33% {
        opacity: 1;
    }

    66% {
        opacity: 0;
    }

    100% {
        opacity: 0;
    }
}

.dot1 {
    animation: blink 1.4s infinite both;
}

.dot2 {
    animation: blink 1.4s infinite both;
    animation-delay: 0.2s;
}

.dot3 {
    animation: blink 1.4s infinite both;
    animation-delay: 0.4s;
}

.dot4 {
    animation: blink 1.4s infinite both;
    animation-delay: 0.6s;
}

.dot5 {
    animation: blink 1.4s infinite both;
    animation-delay: 0.8s;
}

@keyframes slideFromRight {
    0% {
        transform: translateX(100%);
        opacity: 0;
    }

    100% {
        transform: translateX(0);
        opacity: 1;
    }
}

@keyframes slideToRight {
    0% {
        transform: translateX(0);
        opacity: 1;
    }

    100% {
        transform: translateX(100%);
        opacity: 0;
    }
}

.slide-from-right {
    animation: slideFromRight 0.5s ease-out forwards;
}

.slide-to-right {
    animation: slideToRight 0.5s ease-in forwards;
}
</style>