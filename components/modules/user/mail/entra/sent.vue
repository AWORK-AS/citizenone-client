<template>
    <!-- Same two-pane layout as the inbox: list on the left, the open mail on the right. -->
    <div class="grow flex mail-pane-height min-w-0">
        <!-- ===================== LIST COLUMN ===================== -->
        <div class="w-[21rem] xl:w-[25rem] shrink-0 flex flex-col transition-[width,opacity] duration-300 ease-out motion-reduce:transition-none bg-white border-r border-surface-200 min-w-0"
            :class="compose.state.value.isOpen && 'mail-list-collapsed'" :aria-hidden="compose.state.value.isOpen ? 'true' : undefined">
            <div class="px-4 pt-4 pb-3 border-b border-surface-200">
                <div class="flex items-baseline gap-2">
                    <h2 class="text-base font-bold text-gray-900">
                        {{ $t('mail.sent') }}
                    </h2>
                    <span class="inline-flex h-5 items-center rounded-full bg-surface-100 px-2 text-[11px] font-semibold text-slate-500 tabular-nums" v-if="state.sentEmails.length">
                        {{ state.sentEmails.length }}
                    </span>
                </div>
            </div>

            <div v-if="state.loading.isEmailsLoading"
                class="grow flex items-center justify-center text-gray-500 text-sm">
                <span>{{ $t('mail.loading.loadingYourEmails') }}</span>
                <span class="dot1">.</span><span class="dot2">.</span><span class="dot3">.</span><span
                    class="dot4">.</span><span class="dot5">.</span>
            </div>

            <template v-else>
                <Alert type="danger" :text="state?.error?.message" class="m-3"
                    v-if="state.error?.message && state.error.message.length > 0" />

                <div v-if="!state.sentEmails.length && !state.error?.message"
                    class="grow flex flex-col items-center justify-center text-center text-gray-400 gap-2 px-6">
                    <Icon name="ph:paper-plane-tilt" class="h-9 w-9" aria-hidden="true" />
                    <p class="text-sm font-medium text-gray-500">{{ $t('mail.emptySent') }}</p>
                </div>

                <div v-else class="grow overflow-y-auto scroll-smooth p-2 space-y-0.5">
                    <template v-for="group in groupedEmails" :key="group.key">
                        <h3 class="sticky -top-2 z-[1] -mx-2 bg-white/95 px-5 pt-3 pb-1.5 text-[12px] font-semibold text-slate-500 backdrop-blur-sm">
                            {{ $t(`mail.dayGroups.${group.key}`) }}
                        </h3>
                        <button v-for="(email, emailIndex) in group.items" :key="email?.id ?? emailIndex"
                            @click="compose.close(); state.selectedEmail = email"
                            class="mail-row relative w-full text-left grid grid-cols-[36px_1fr] gap-3 rounded-xl px-3 py-3 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                            :class="isSelected(email) ? 'bg-primary-50' : 'hover:bg-surface-50'">
                            <img :src="avatarUrl(`${recipientNames(email)}`)"
                                class="rounded-full w-9 h-9 object-cover ring-2 ring-white" alt="" />
                            <div class="min-w-0">
                                <div class="flex items-center gap-2">
                                    <span class="grow truncate text-[13.5px] font-medium text-slate-700">
                                        <span class="text-gray-400 font-normal">{{ $t('mail.content.to') }}:</span>
                                        {{ recipientNames(email) }}
                                    </span>
                                    <Tooltip :text="$t('mail.secured.securedMail')" position="left" v-if="false">
                                        <Icon name="ph:lock-simple" class="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                    </Tooltip>
                                    <Icon v-if="email?.hasAttachments" name="ph:paperclip"
                                        class="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                                    <span class="shrink-0 text-[11.5px] text-slate-400 tabular-nums">
                                        {{ formatShort(email?.createdDateTime) }}
                                    </span>
                                </div>
                                <p class="truncate text-[13px] mt-0.5 text-slate-700">
                                    {{ email?.subject }}
                                </p>
                                <p class="line-clamp-2 text-[12.5px] leading-snug text-slate-500 mt-0.5" v-if="email?.bodyPreview">
                                    {{ email?.bodyPreview }}
                                </p>
                            </div>
                        </button>
                    </template>

                    <div class="text-center py-3 text-gray-500 text-sm" v-if="state.loading.isEmailsLoadingMore">
                        {{ $t('mail.loading.loadingYourEmails') }}
                        <span class="dot1">.</span><span class="dot2">.</span><span class="dot3">.</span><span
                            class="dot4">.</span><span class="dot5">.</span>
                    </div>
                    <div class="text-center py-3"
                        v-else-if="state.nextPageLink">
                        <button
                            class="text-sm font-semibold text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded px-2 py-1"
                            @click="fetchSentMails(state.nextPageLink)">
                            {{ $t('mail.loadMore') }}
                        </button>
                    </div>
                </div>
            </template>
        </div>

        <!-- ===================== READING PANE ===================== -->
        <div class="grow flex flex-col min-w-0 bg-white">
            <ModulesUserMailComposePane v-if="compose.state.value.isOpen" />
            <template v-else-if="state.selectedEmail">
                <div class="px-8 pt-6 pb-5 border-b border-surface-200">
                    <button
                        class="md:hidden mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary focus:outline-none"
                        @click="state.selectedEmail = null">
                        <Icon name="ph:arrow-left" class="h-4 w-4" aria-hidden="true" />
                        <span>{{ $t('back') }}</span>
                    </button>
                    <h1 class="text-[22px] leading-tight font-semibold tracking-[-0.01em] text-slate-900 text-balance">
                        {{ state.selectedEmail?.subject }}
                    </h1>
                    <div class="mt-4 flex items-center gap-3">
                        <img :src="avatarUrl(`${recipientNames(state.selectedEmail)}`)"
                            class="rounded-full w-10 h-10 object-cover" alt="" />
                        <div class="min-w-0 grow">
                            <p class="text-sm text-slate-900 truncate">
                                <span class="text-slate-500">{{ $t('mail.content.to') }}:</span>{{ ' ' }}
                                <span class="font-semibold">{{ recipientNames(state.selectedEmail) }}</span>
                                <span class="text-slate-500" v-if="recipientAddresses(state.selectedEmail) !== recipientNames(state.selectedEmail)">
                                    &lt;{{ recipientAddresses(state.selectedEmail) }}&gt;</span>
                            </p>
                            <p class="text-xs text-slate-500 tabular-nums">
                                {{ formatDateTimeToReadable(state.selectedEmail?.createdDateTime) }}
                            </p>
                        </div>
                    </div>
                    <div class="mt-4 flex flex-wrap items-center gap-2">
                        <!-- Sent mails can be journaled on a citizen too, not only inbox mails. -->
                        <FormButton buttonStyle="white" class="w-fit !rounded-lg !py-2 border border-surface-200 hover:border-primary-200"
                            @click="state.modal.isLinkToCitizen = true" data-testid="sent-link-to-citizen">
                            <Icon name="ph:link" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('citizens.emails.linkToCitizen') }}
                        </FormButton>
                        <ModulesUserMailSavePdfMenu :messageId="state.selectedEmail?.id ?? ''" folder="sent"
                            :subject="state.selectedEmail?.subject ?? ''" openDirection="down" />
                    </div>
                </div>

                <div class="grow overflow-y-auto px-8 py-6">
                    <div class="mail-body" :key="state.selectedEmail?.id"
                        v-safe-html="(state.selectedEmail?.body?.content || '').replace(/\n/g, '<br>')" />

                    <div class="mt-8 flex flex-wrap items-center gap-2" v-if="state.selectedEmail?.attachments?.length">
                        <button v-for="(attachment, attachmentIndex) in state.selectedEmail?.attachments"
                            :key="attachmentIndex" @click="downloadAttachment(attachment?.url)"
                            class="flex items-center gap-3 pl-2 pr-4 py-2 border border-surface-200 rounded-xl bg-white shadow-sm hover:border-primary-200 hover:shadow transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                            <span class="flex items-center justify-center w-9 h-9 rounded-lg text-white shrink-0"
                                :class="attachmentColor(attachment?.url)">
                                <Icon :name="attachmentIcon(attachment?.url)" class="h-5 w-5" aria-hidden="true" />
                            </span>
                            <span class="text-[13px] font-medium text-slate-700 truncate max-w-[200px]">
                                {{ attachment?.filename }}
                            </span>
                            <Icon name="ph:download-simple" class="h-4 w-4 text-slate-400" aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </template>

            <div v-else class="grow flex flex-col items-center justify-center text-center text-gray-400 gap-3 px-8">
                <span class="flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-50 text-primary">
                    <Icon name="ph:paper-plane-tilt" class="h-8 w-8" aria-hidden="true" />
                </span>
                <p class="text-sm font-medium text-slate-500">{{ $t('mail.content.selectAMessage') }}</p>
            </div>
        </div>

        <ModulesUserMailEntraModalDownloadFile :isModalOpen="state.modal.isDownloadAttachment"
            :selectedAttachment="state.selectedAttachment" :messageId="state.selectedEmail?.id ?? ''" folder="sent"
            @close="state.modal.isDownloadAttachment = false" />
        <ModulesUserMailModalLinkToCitizen :isModalOpen="state.modal.isLinkToCitizen"
            :selectedEmail="state.selectedEmail" sourceFolder="SENT" @close="state.modal.isLinkToCitizen = false" />
    </div>
</template>

<script setup lang="ts">
import { useMailCompose } from '@/composables/useMailCompose'
import { mailEntraService } from "@/components/api/user/MailEntraService"
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { fileHelper } from '@/composables/fileHelper'
import { groupMailsByDay } from '@/composables/useMailDayGroups'
import type { Error } from '@/types'

const compose = useMailCompose()
const { formatDateTimeToReadable } = useDatetimeFormatter()
const { isImage, isExcel, isPdf, isPpt, isWord } = fileHelper()

const state = reactive({
    error: {} as Error,
    loading: {
        isEmailsLoading: false,
        isEmailsLoadingMore: false,
    },
    modal: {
        isDownloadAttachment: false,
        isLinkToCitizen: false,
    },
    nextPageLink: '' as string | undefined,
    selectedAttachment: '' as any,
    selectedEmail: null as any,
    sentEmails: [] as any,
})

const groupedEmails = computed(() => groupMailsByDay(state.sentEmails, (email: any) => email?.createdDateTime))

const DK_MONTHS = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.']

function isSelected(email: any): boolean {
    return !!state.selectedEmail && state.selectedEmail?.id === email?.id
}

function formatShort(value: string | undefined | null): string {
    if (!value) return ''
    const dt = new Date(value)
    if (isNaN(dt.getTime())) return ''
    const now = new Date()
    const pad = (n: number) => `${n}`.padStart(2, '0')
    if (dt.toDateString() === now.toDateString()) {
        return `${pad(dt.getHours())}:${pad(dt.getMinutes())}`
    }
    if (dt.getFullYear() === now.getFullYear()) {
        return `${dt.getDate()}. ${DK_MONTHS[dt.getMonth()]}`
    }
    return `${pad(dt.getDate())}.${pad(dt.getMonth() + 1)}.${dt.getFullYear()}`
}

function attachmentIcon(url: string): string {
    if (isPdf(url)) return 'ph:file-pdf'
    if (isWord(url)) return 'ph:file-doc'
    if (isExcel(url)) return 'ph:file-xls'
    if (isPpt(url)) return 'ph:file-ppt'
    if (isImage(url)) return 'ph:file-image'
    return 'ph:file'
}

function attachmentColor(url: string): string {
    if (isPdf(url)) return 'bg-[#c8433b]'
    if (isImage(url)) return 'bg-secondary'
    if (isExcel(url)) return 'bg-[#2f8f6b]'
    return 'bg-primary'
}

onMounted(() => {
    fetchSentMails(null)
})

async function fetchSentMails(page: any) {
    state.error = {}
    if (page === null) {
        state.loading.isEmailsLoading = true
    } else {
        state.loading.isEmailsLoadingMore = true
    }
    try {
        // Graph paginates via opaque @odata.nextLink skip tokens, not page
        // numbers - only ever forward a real continuation link the previous
        // response gave us.
        const params: any = {}
        if (page) params.page = page
        const response = await mailEntraService.getSentMails(params)
        if (response) {
            state.sentEmails.push(...(response?.value ?? []))
            state.nextPageLink = response['@odata.nextLink']
        }
    } catch (error: any) {
        state.error = error
    } finally {
        state.loading.isEmailsLoading = false
        state.loading.isEmailsLoadingMore = false
    }
}

function recipientNames(email: any): string {
    return (email?.toRecipients ?? [])
        .map((r: any) => r?.emailAddress?.name || r?.emailAddress?.address)
        .filter(Boolean).join(', ')
}

function recipientAddresses(email: any): string {
    return (email?.toRecipients ?? []).map((r: any) => r?.emailAddress?.address).filter(Boolean).join(', ')
}

function downloadAttachment(attachment: any) {
    state.modal.isDownloadAttachment = true
    state.selectedAttachment = attachment
}
</script>

<style scoped>
@keyframes blink {
    0% { opacity: 0; }
    33% { opacity: 1; }
    66% { opacity: 0; }
    100% { opacity: 0; }
}

.dot1 { animation: blink 1.4s infinite both; }
.dot2 { animation: blink 1.4s infinite both; animation-delay: 0.2s; }
.dot3 { animation: blink 1.4s infinite both; animation-delay: 0.4s; }
.dot4 { animation: blink 1.4s infinite both; animation-delay: 0.6s; }
.dot5 { animation: blink 1.4s infinite both; animation-delay: 0.8s; }

@keyframes fadeUp {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: none; }
}

.mail-body {
    font-size: 14.5px;
    line-height: 1.7;
    color: #1a2332;
    max-width: 72ch;
    overflow-wrap: break-word;
    animation: fadeUp 0.3s cubic-bezier(.22, .61, .36, 1);
}

.mail-body :deep(img) { max-width: 100%; height: auto; }
.mail-body :deep(a) { color: #205E77; text-decoration: underline; }
.mail-body :deep(table) { max-width: 100%; display: block; overflow-x: auto; }
.mail-body :deep(p) { margin: 0 0 12px; }

@media (prefers-reduced-motion: reduce) {
    .dot1, .dot2, .dot3, .dot4, .dot5, .mail-body { animation: none; }
    .mail-row { opacity: 1; animation: none; }
}
</style>
