<template>
    <!-- Same two-pane layout as the inbox: list on the left, the open mail on the right. -->
    <div class="grow flex pane-height min-w-0">
        <!-- ===================== LIST COLUMN ===================== -->
        <div class="w-[20rem] xl:w-[24rem] shrink-0 flex flex-col bg-white border-r-0.5 border-gray-300 min-w-0">
            <div class="px-4 pt-4 pb-3 border-b-0.5 border-gray-300">
                <div class="flex items-baseline gap-2">
                    <h2 class="text-base font-bold text-gray-900">
                        {{ $t('mail.sent') }}
                    </h2>
                    <span class="text-xs font-semibold text-gray-400 tabular-nums" v-if="state.sentEmails.length">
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

                <div v-else class="grow overflow-y-auto scroll-smooth">
                    <button v-for="(email, emailIndex) in state.sentEmails" :key="email?.header?.uid ?? emailIndex"
                        :style="{ animationDelay: (Math.min(emailIndex, 10) * 40) + 'ms' }"
                        @click="state.selectedEmail = email"
                        class="mail-row relative w-full text-left grid grid-cols-[38px_1fr] gap-3 px-4 py-3 border-b-0.5 border-gray-300 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
                        :class="isSelected(email) ? 'bg-primary/5' : 'hover:bg-gray-50'">
                        <span class="absolute left-0 top-0 bottom-0 w-[3px] transition-colors duration-150"
                            aria-hidden="true" :class="isSelected(email) ? 'bg-primary' : 'bg-transparent'"></span>
                        <img :src="avatarUrl(`${email?.header?.to}`)"
                            class="rounded-full w-[38px] h-[38px] object-cover" alt="" />
                        <div class="min-w-0">
                            <div class="flex items-center gap-2">
                                <span class="grow truncate text-[13.5px] font-medium text-gray-700">
                                    <span class="text-gray-400 font-normal">{{ $t('mail.content.to') }}:</span>
                                    {{ email?.header?.to }}
                                </span>
                                <Tooltip :text="$t('mail.secured.securedMail')" position="left" v-if="email?.is_secure_mail">
                                    <Icon name="ph:lock-simple" class="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                                </Tooltip>
                                <span class="shrink-0 text-[11.5px] text-gray-400 tabular-nums">
                                    {{ formatShort(email?.header?.date) }}
                                </span>
                            </div>
                            <p class="truncate text-[13px] mt-0.5 text-gray-900">
                                {{ email?.header?.subject }}
                            </p>
                            <p class="truncate text-[12px] text-gray-500 mt-0.5" v-if="mailPreview(email)">
                                {{ mailPreview(email) }}
                            </p>
                            <div class="mt-1" v-if="email?.attachments?.length">
                                <span
                                    class="inline-flex items-center gap-1 text-[10.5px] text-gray-500 bg-gray-100 rounded-full px-2 py-0.5">
                                    <Icon name="ph:paperclip" class="h-3 w-3" aria-hidden="true" />
                                    {{ email.attachments.length }}
                                </span>
                            </div>
                        </div>
                    </button>

                    <div class="text-center py-3 text-gray-500 text-sm" v-if="state.loading.isEmailsLoadingMore">
                        {{ $t('mail.loading.loadingYourEmails') }}
                        <span class="dot1">.</span><span class="dot2">.</span><span class="dot3">.</span><span
                            class="dot4">.</span><span class="dot5">.</span>
                    </div>
                    <div class="text-center py-3"
                        v-else-if="parseInt(state.pagination?.current_page) < parseInt(state.pagination?.last_page)">
                        <button
                            class="text-sm font-semibold text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded px-2 py-1"
                            @click="fetchSentMails(parseInt(state.pagination?.current_page) + 1)">
                            {{ $t('mail.loadMore') }}
                        </button>
                    </div>
                </div>
            </template>
        </div>

        <!-- ===================== READING PANE ===================== -->
        <div class="grow flex flex-col min-w-0 bg-white">
            <template v-if="state.selectedEmail">
                <div class="px-6 pt-5 pb-4 border-b-0.5 border-gray-300">
                    <button
                        class="md:hidden mb-3 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary focus:outline-none"
                        @click="state.selectedEmail = null">
                        <Icon name="ph:arrow-left" class="h-4 w-4" aria-hidden="true" />
                        <span>{{ $t('back') }}</span>
                    </button>
                    <div class="flex items-start justify-between gap-3 mb-3">
                        <h1 class="text-xl font-bold text-gray-900 text-balance">
                            {{ state.selectedEmail?.header?.subject }}
                        </h1>
                        <ModulesUserMailSavePdfMenu :messageId="state.selectedEmail?.header?.uid ?? ''" folder="sent"
                            :subject="state.selectedEmail?.header?.subject ?? ''" openDirection="down" />
                    </div>
                    <div class="flex items-center gap-3">
                        <img :src="avatarUrl(`${state.selectedEmail?.header?.to}`)"
                            class="rounded-full w-10 h-10 object-cover" alt="" />
                        <div class="min-w-0 grow">
                            <p class="text-sm font-semibold text-gray-900 truncate">
                                <span class="text-gray-400 font-normal">{{ $t('mail.content.to') }}:</span>
                                {{ state.selectedEmail?.header?.to }}
                            </p>
                            <p class="text-xs text-gray-500 truncate">
                                {{ state.selectedEmail?.header?.to_email }}
                            </p>
                        </div>
                        <p class="text-xs text-gray-400 tabular-nums whitespace-nowrap">
                            {{ formatDateTimeToReadable(state.selectedEmail?.header?.date) }}
                        </p>
                    </div>
                </div>

                <div class="grow overflow-y-auto px-6 py-5">
                    <div class="mail-body" :key="state.selectedEmail?.header?.uid"
                        v-safe-html="state.selectedEmail?.bodies?.html" />

                    <div class="flex flex-wrap items-center gap-2 mt-6 pt-4 border-t border-dashed border-gray-300"
                        v-if="state.selectedEmail?.attachments?.length">
                        <button v-for="(attachment, attachmentIndex) in state.selectedEmail?.attachments"
                            :key="attachmentIndex" @click="downloadAttachment(attachment?.url)"
                            class="flex items-center gap-2.5 pl-2 pr-3 py-2 border border-gray-200 rounded-md bg-gray-50 hover:bg-white hover:border-primary hover:-translate-y-px transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                            <span class="flex items-center justify-center w-8 h-8 rounded text-white shrink-0"
                                :class="attachmentColor(attachment?.url)">
                                <Icon :name="attachmentIcon(attachment?.url)" class="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span class="text-xs font-medium text-gray-700 truncate max-w-[180px]">
                                {{ attachment?.filename }}
                            </span>
                        </button>
                    </div>
                </div>
            </template>

            <div v-else class="grow flex flex-col items-center justify-center text-center text-gray-400 gap-3 px-8">
                <span class="flex items-center justify-center w-[74px] h-[74px] rounded-full bg-primary/5 text-primary">
                    <Icon name="ph:paper-plane-tilt" class="h-8 w-8" aria-hidden="true" />
                </span>
                <p class="text-base font-semibold text-gray-500">{{ $t('mail.content.selectAMessage') }}</p>
            </div>
        </div>

        <ModulesUserMailSmtpModalDownloadFile :isModalOpen="state.modal.isDownloadAttachment"
            :selectedAttachment="state.selectedAttachment" :messageId="state.selectedEmail?.header?.uid ?? ''"
            folder="sent" @close="state.modal.isDownloadAttachment = false" />
    </div>
</template>

<script setup lang="ts">
import { mailSMTPService } from "@/components/api/user/MailSMTPService"
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { fileHelper } from '@/composables/fileHelper'
import { mailPreview } from '@/composables/useMailPreview'
import type { Error } from '@/types'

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
    },
    pagination: {} as any,
    selectedAttachment: '' as any,
    selectedEmail: null as any,
    sentEmails: [] as any,
})

const DK_MONTHS = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.']

function isSelected(email: any): boolean {
    return !!state.selectedEmail && state.selectedEmail?.header?.uid === email?.header?.uid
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
    fetchSentMails(1)
})

async function fetchSentMails(pageNumber: number) {
    state.error = {}
    if (pageNumber > 1) {
        state.loading.isEmailsLoadingMore = true
    } else {
        state.loading.isEmailsLoading = true
    }
    try {
        const response = await mailSMTPService.getSentMails({ page: pageNumber })
        if (response?.data) {
            const sentMails = Array.isArray(response?.data?.data) ? response.data.data : []
            state.sentEmails.push(...sentMails.sort((a: any, b: any) => new Date(b.header.date).getTime() - new Date(a.header.date).getTime()))
            state.pagination = response?.data
        }
    } catch (error: any) {
        state.error = error
    } finally {
        state.loading.isEmailsLoading = false
        state.loading.isEmailsLoadingMore = false
    }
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

@keyframes rowIn {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: none; }
}

.mail-row {
    opacity: 0;
    animation: rowIn 0.4s cubic-bezier(.22, .61, .36, 1) forwards;
}

@keyframes fadeUp {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: none; }
}

.mail-body {
    font-size: 14px;
    line-height: 1.6;
    color: #2a3948;
    max-width: 68ch;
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
