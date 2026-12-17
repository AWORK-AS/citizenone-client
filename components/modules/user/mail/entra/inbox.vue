<template>
    <div class="grow flex mail-pane-height min-w-0">
        <!-- ===================== LIST COLUMN ===================== -->
        <div class="w-[21rem] xl:w-[25rem] shrink-0 flex flex-col transition-[width,opacity] duration-300 ease-out motion-reduce:transition-none bg-white border-r border-surface-200 min-w-0"
            :class="compose.state.value.isOpen && 'mail-list-collapsed'" :aria-hidden="compose.state.value.isOpen ? 'true' : undefined">
            <div class="px-4 pt-4 pb-3 border-b border-surface-200 flex flex-col gap-3">
                <div class="flex items-baseline gap-2">
                    <h2 class="text-base font-bold text-gray-900">
                        {{ $t(FOLDER_TITLES[props.folder]) }}
                    </h2>
                    <span class="inline-flex h-5 items-center rounded-full bg-surface-100 px-2 text-[11px] font-semibold text-slate-500 tabular-nums" v-if="state.emails.length">
                        {{ state.emails.length }}
                    </span>
                    <button v-if="props.folder === 'trash' && state.emails.length" type="button"
                        class="ml-auto rounded-md px-2 py-1 text-[12px] font-semibold text-danger-ink hover:bg-danger-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-danger-line"
                        @click="emptyTrash()">
                        {{ $t('mail.folders.emptyTrash') }}
                    </button>
                </div>
                <div class="flex items-center gap-1.5">
                    <button type="button" @click="activeFilter = 'all'"
                        class="h-[30px] px-3 rounded-full text-[12.5px] font-semibold border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        :class="activeFilter === 'all' ? 'bg-primary border-primary text-white' : 'bg-white border-gray-300 text-gray-500 hover:border-primary hover:text-primary'">
                        {{ $te('mail.filter.all') ? $t('mail.filter.all') : 'Alle' }}
                    </button>
                    <button type="button" @click="activeFilter = 'unread'"
                        class="h-[30px] px-3 rounded-full text-[12.5px] font-semibold border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        :class="activeFilter === 'unread' ? 'bg-primary border-primary text-white' : 'bg-white border-gray-300 text-gray-500 hover:border-primary hover:text-primary'">
                        {{ $te('mail.filter.unread') ? $t('mail.filter.unread') : 'Ulæste' }}
                        <span class="tabular-nums opacity-85" v-if="unreadCount"> {{ unreadCount }}</span>
                    </button>
                </div>
                <div class="relative">
                    <Icon name="ph:magnifying-glass"
                        class="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"
                        aria-hidden="true" />
                    <input v-model="searchInput" type="search"
                        :placeholder="$te('mail.search.placeholder') ? $t('mail.search.placeholder') : 'Søg i mail'"
                        class="w-full h-[34px] pl-8 pr-8 rounded-md border border-gray-300 bg-white text-[13px] text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 transition"
                        @keydown.enter.prevent="runSearch" />
                    <button v-if="searchInput" type="button" @click="clearSearch"
                        class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded"
                        :aria-label="$te('mail.search.clear') ? $t('mail.search.clear') : 'Ryd søgning'">
                        <Icon name="ph:x" class="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                </div>
            </div>

            <div v-if="state.loading.isEmailsLoading"
                class="grow flex items-center justify-center text-gray-500 text-sm">
                <span>{{ $t('mail.loading.loadingYourEmails') }}</span>
                <span class="dot1">.</span><span class="dot2">.</span><span class="dot3">.</span><span
                    class="dot4">.</span><span class="dot5">.</span>
            </div>

            <template v-else>
                <div v-if="state.reconnectRequired"
                    class="m-3 grow flex flex-col items-center justify-center text-center gap-3 px-6 py-8 border border-dashed border-gray-300 rounded-md">
                    <span class="flex items-center justify-center w-14 h-14 rounded-full bg-primary/5 text-primary">
                        <Icon name="ph:plug" class="h-6 w-6" aria-hidden="true" />
                    </span>
                    <p class="text-sm text-gray-600">{{ $t('mail.reconnectMessage') }}</p>
                    <FormButton buttonStyle="primary" @click="emit('requestReconnect')">
                        {{ $t('mail.reconnect') }}
                    </FormButton>
                </div>

                <template v-else>
                    <Alert type="danger" :text="state?.error?.message" class="m-3"
                        v-if="state.error?.message && state.error.message.length > 0" />

                    <div v-if="!visibleEmails.length"
                        class="grow flex flex-col items-center justify-center text-center text-gray-400 gap-2 px-6">
                        <Icon name="ph:tray" class="h-9 w-9" aria-hidden="true" />
                        <p class="text-sm font-medium text-gray-500">
                            {{
                                searchTerm
                                    ? ($te('mail.search.noResults') ?
                                        $t('mail.search.noResults') : 'Ingen beskeder matcher dinsøgning')
                                    : (activeFilter === 'unread'
                                        ? ($te('mail.filter.noUnread') ?
                                            $t('mail.filter.noUnread') : 'Ingen ulæste beskeder') :
                                        $t('mail.emptyInbox')) }}
                        </p>
                    </div>

                    <div v-else class="grow overflow-y-auto scroll-smooth p-2 space-y-0.5">
                    <!-- What can be done with the ticked mails. -->
                    <div v-if="state.checked.length" role="toolbar" :aria-label="$t('mail.select.toolbar')"
                        class="sticky -top-2 z-[3] -mx-2 -mt-2 mb-1 flex flex-wrap items-center gap-1.5 border-b border-surface-200 bg-primary-50 px-3 py-2">
                        <input type="checkbox" class="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary/40"
                            :checked="state.checked.length === visibleEmails.length" :aria-label="$t('mail.select.all')"
                            @change="toggleAll()" />
                        <span class="mr-auto text-[12.5px] font-semibold text-slate-700">{{ $t('mail.select.count', { count: state.checked.length }) }}</span>
                        <button v-if="props.folder === 'inbox'" type="button" class="sel-action" @click="moveMany(checkedEmails(), 'archive')">
                            <Icon name="ph:archive" class="h-4 w-4" aria-hidden="true" />{{ $t('mail.folders.archiveAction') }}
                        </button>
                        <button v-if="props.folder !== 'inbox'" type="button" class="sel-action" @click="moveMany(checkedEmails(), 'inbox')">
                            <Icon name="ph:tray-arrow-up" class="h-4 w-4" aria-hidden="true" />{{ $t('mail.folders.toInbox') }}
                        </button>
                        <button v-if="props.folder !== 'trash'" type="button" class="sel-action" @click="moveMany(checkedEmails(), 'trash')">
                            <Icon name="ph:trash" class="h-4 w-4" aria-hidden="true" />{{ $t('mail.folders.deleteAction') }}
                        </button>
                        <button v-else type="button" class="sel-action !text-danger-ink" @click="deleteManyForever(checkedEmails())">
                            <Icon name="ph:trash" class="h-4 w-4" aria-hidden="true" />{{ $t('mail.folders.deleteForever') }}
                        </button>
                        <button type="button" class="sel-action" :aria-label="$t('mail.select.clear')" :title="$t('mail.select.clear')" @click="state.checked = []">
                            <Icon name="ph:x" class="h-4 w-4" aria-hidden="true" />
                        </button>
                    </div>
                    <template v-for="group in groupedEmails" :key="group.key">
                        <h3 class="sticky -top-2 z-[1] -mx-2 bg-white/95 px-5 pt-3 pb-1.5 text-[12px] font-semibold text-slate-500 backdrop-blur-sm">
                            {{ $t(`mail.dayGroups.${group.key}`) }}
                        </h3>
                        <div v-for="(email, emailIndex) in group.items" :key="email?.id ?? emailIndex"
                            class="relative group/row" draggable="true"
                            @dragstart="onDragStart($event, email)" @dragend="mailDrag.end()">
                        <button
                            :data-uid="email?.id"
                            @click="compose.close(); setSelectedEmail(email)"
                            class="mail-row relative w-full text-left grid grid-cols-[36px_1fr] gap-3 rounded-xl px-3 py-3 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                            :class="isSelected(email) ? 'bg-primary-50' : 'hover:bg-surface-50'"
                            :aria-current="isSelected(email) ? 'true' : undefined">
                            <div class="relative">
                                <img :src="avatarUrl(`${senderName(email)}`)"
                                    class="rounded-full w-9 h-9 object-cover ring-2 ring-white" alt="" />
                                <span v-if="isUnread(email)" aria-hidden="true"
                                    class="unread-dot absolute -left-1 top-0 w-2.5 h-2.5 rounded-full bg-primary ring-2 ring-white"></span>
                            </div>
                            <div class="min-w-0">
                                <div class="flex items-baseline gap-2">
                                    <span class="grow truncate text-[13.5px]"
                                        :class="isUnread(email) ? 'font-bold text-slate-900' : 'font-medium text-slate-700'">
                                        {{ senderName(email) }}
                                    </span>
                                    <Icon v-if="email?.hasAttachments" name="ph:paperclip"
                                        class="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                                    <span class="shrink-0 text-[11.5px] tabular-nums"
                                        :class="isUnread(email) ? 'font-semibold text-primary' : 'text-slate-400'">
                                        {{ formatShort(email?.createdDateTime) }}
                                    </span>
                                </div>
                                <p class="truncate text-[13px] mt-0.5"
                                    :class="isUnread(email) ? 'font-semibold text-slate-900' : 'text-slate-700'">
                                    {{ email?.subject }}
                                </p>
                                <p class="line-clamp-2 text-[12.5px] leading-snug text-slate-500 mt-0.5" v-if="email?.bodyPreview">
                                    {{ email?.bodyPreview }}
                                </p>
                                <ModulesUserMailLinkedCitizenBadge :links="linkedCitizens.forUid(email?.id)" />
                            </div>
                        </button>
                        <!-- Tick several to archive or delete them together. Over the avatar, as in other mail programs. -->
                        <label class="absolute left-3 top-3 z-[2] flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white ring-1 ring-surface-200 opacity-0 transition-opacity group-hover/row:opacity-100 focus-within:opacity-100"
                            :class="(isChecked(email) || state.checked.length) && '!opacity-100'">
                            <input type="checkbox" class="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary/40"
                                :checked="isChecked(email)" @change="toggleChecked(email)"
                                :aria-label="$t('mail.select.one', { subject: email?.subject || '' })" />
                        </label>
                        </div>
                    </template>

                    <div class="text-center py-3 text-gray-500 text-sm" v-if="state.loading.isEmailsLoadingMore">
                        {{ $t('mail.loading.loadingYourEmails') }}
                        <span class="dot1">.</span><span class="dot2">.</span><span class="dot3">.</span><span
                            class="dot4">.</span><span class="dot5">.</span>
                    </div>
                    <div class="text-center py-3" v-else-if="activeFilter === 'all' && state.nextPageLink">
                        <button
                            class="text-sm font-semibold text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded px-2 py-1"
                            @click="fetchEmails(state.nextPageLink)">
                            {{ $t('mail.loadMore') }}
                        </button>
                    </div>
                    </div>
                </template>
            </template>
        </div>

        <!-- ===================== READING PANE ===================== -->
        <div class="grow flex flex-col min-w-0 bg-white">
            <ModulesUserMailComposePane v-if="compose.state.value.isOpen" />
            <template v-else-if="state.selectedEmail">
                <div class="px-8 pt-6 pb-5 border-b border-surface-200">
                    <button
                        class="md:hidden mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary focus:outline-none"
                        @click="closeSelectedEmail">
                        <Icon name="ph:arrow-left" class="h-4 w-4" aria-hidden="true" />
                        <span>{{ $t('back') }}</span>
                    </button>
                    <h1 class="text-[22px] leading-tight font-semibold tracking-[-0.01em] text-slate-900 text-balance">
                        {{ state.selectedEmail?.subject }}
                    </h1>
                    <div class="mt-4 flex items-center gap-3">
                        <img :src="avatarUrl(`${senderName(state.selectedEmail)}`)"
                            class="rounded-full w-10 h-10 object-cover" alt="" />
                        <div class="min-w-0 grow">
                            <p class="text-sm text-slate-900 truncate">
                                <span class="font-semibold">{{ senderName(state.selectedEmail) }}</span>
                                <span class="text-slate-500" v-if="state.selectedEmail?.sender?.emailAddress?.address">
                                    &lt;{{ state.selectedEmail?.sender?.emailAddress?.address }}&gt;</span>
                            </p>
                            <p class="text-xs text-slate-500 tabular-nums">
                                {{ formatDateTimeToReadable(state.selectedEmail?.createdDateTime) }}
                            </p>
                        </div>
                    </div>
                    <ModulesUserMailLinkedCitizenBadge variant="pane" class="mt-4"
                        :links="linkedCitizens.forUid(state.selectedEmail?.id)" />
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

                <div class="shrink-0 max-h-[65%] overflow-y-auto border-t border-surface-200 bg-surface-50/60 px-6 py-4"
                    v-if="state.showReplyForm || state.showForwardForm">
                    <ModulesUserMailReplyComposer :key="(state.showReplyForm ? 'reply-' : 'forward-') + state.selectedEmail?.id"
                        :mode="state.showReplyForm ? 'reply' : 'forward'" :sourceText="state.selectedEmail?.body?.content ?? ''" :autoCody="state.autoCody" :sourceFolder="props.folder"
                        :citizenUuid="linkedCitizens.forUid(state.selectedEmail?.id)[0]?.citizen_uuid || ''"
                        :citizenName="linkedCitizens.forUid(state.selectedEmail?.id)[0]?.citizen_name || ''" provider="entra"
                        :sourceUid="state.selectedEmail?.id ?? ''" :sourceSubject="state.selectedEmail?.subject ?? ''"
                        :replyToName="senderName(state.selectedEmail)" :replyToAddress="state.selectedEmail?.sender?.emailAddress?.address ?? ''"
                        @close="state.showReplyForm = false; state.showForwardForm = false; state.autoCody = false" />
                </div>
                <!-- Answer and the other actions sit together at the bottom, where the reply is written. -->
                <div v-else class="shrink-0 border-t border-surface-200 bg-surface-50/60 px-6 py-4">
                    <div class="mb-3 flex flex-wrap items-center gap-2">
                    <FormButton buttonStyle="white" class="w-fit !rounded-lg !py-2 border border-surface-200 hover:border-primary-200" :title="`${$t('mail.forward')} (F)`" @click="state.showForwardForm = true">
                        <Icon name="ph:arrow-bend-up-right" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('mail.forward') }}
                    </FormButton>
                    <FormButton buttonStyle="white" class="w-fit !rounded-lg !py-2 border border-surface-200 hover:border-primary-200" @click="state.modal.isLinkToCitizen = true">
                        <Icon name="ph:link" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('citizens.emails.linkToCitizen') }}
                    </FormButton>
                    <FormButton v-if="props.folder === 'inbox'" buttonStyle="white" class="w-fit !rounded-lg !py-2 !px-2.5 border border-surface-200 hover:border-primary-200"
                        :title="`${$t('mail.folders.archiveAction')} (E)`" @click="moveTo(state.selectedEmail, 'archive')" :aria-label="$t('mail.folders.archiveAction')">
                        <Icon name="ph:archive" class="h-4 w-4" aria-hidden="true" />
                    </FormButton>
                    <FormButton v-if="props.folder !== 'inbox'" buttonStyle="white" class="w-fit !rounded-lg !py-2 border border-surface-200 hover:border-primary-200"
                        @click="moveTo(state.selectedEmail, 'inbox')">
                        <Icon name="ph:tray-arrow-up" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('mail.folders.toInbox') }}
                    </FormButton>
                    <FormButton v-if="props.folder !== 'trash'" buttonStyle="white" class="w-fit !rounded-lg !py-2 !px-2.5 border border-surface-200 hover:border-danger-line hover:text-danger-ink"
                        :title="`${$t('mail.folders.deleteAction')} (Delete)`" @click="moveTo(state.selectedEmail, 'trash')" :aria-label="$t('mail.folders.deleteAction')">
                        <Icon name="ph:trash" class="h-4 w-4" aria-hidden="true" />
                    </FormButton>
                    <FormButton v-else buttonStyle="white" class="w-fit !rounded-lg !py-2 border border-danger-line !text-danger-ink hover:bg-danger-soft"
                        @click="deleteForever(state.selectedEmail)">
                        <Icon name="ph:trash" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('mail.folders.deleteForever') }}
                    </FormButton>
                    <FormButton buttonStyle="white" class="w-fit !rounded-lg !py-2 !px-2.5 border border-surface-200 hover:border-primary-200"
                        :title="`${$t('mail.markUnread')} (U)`" @click="markUnread(state.selectedEmail)" :aria-label="$t('mail.markUnread')">
                        <Icon name="ph:envelope-simple" class="h-4 w-4" aria-hidden="true" />
                    </FormButton>
                    <ModulesUserMailSavePdfMenu :messageId="state.selectedEmail?.id ?? ''" :folder="props.folder" compact
                        :subject="state.selectedEmail?.subject ?? ''" openDirection="up" />
                    </div>
                    <div class="flex items-stretch gap-2">
                    <button type="button" :title="`${$t('mail.reply')} (R)`" class="quick-reply flex min-w-0 grow items-center gap-3 rounded-xl border border-surface-200 bg-white px-4 py-3 text-left text-sm text-gray-500 shadow-sm transition-colors hover:border-primary-200 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-200"
                        @click="state.autoCody = false; state.showForwardForm = false; state.showReplyForm = true">
                        <Icon name="ph:arrow-bend-up-left" class="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <span class="truncate">{{ $t('mail.quickReply', { name: senderName(state.selectedEmail) }) }}</span>
                    </button>
                    <!-- With Cody: one click and the reply starts as a draft to read through. -->
                    <button v-if="userStore.getUser?.has_ai_access" type="button"
                        class="cody-reply inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-ai-border bg-ai-bg px-4 text-sm font-semibold text-ai-ink shadow-sm transition-colors hover:border-ai focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ai/40"
                        @click="state.autoCody = true; state.showForwardForm = false; state.showReplyForm = true">
                        <Icon name="ph:sparkle" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('mail.cody.quick') }}
                    </button>
                    </div>
                </div>
            </template>

            <div v-else class="grow flex flex-col items-center justify-center text-center text-gray-400 gap-3 px-8">
                <span class="flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-50 text-primary">
                    <Icon name="ph:envelope-open" class="h-8 w-8" aria-hidden="true" />
                </span>
                <!-- TODO(i18n): add mail.content.selectAMessage to lang/{en,dk,sv,no}.json -->
                <p class="text-sm font-medium text-slate-500">
                    {{ $te('mail.content.selectAMessage') ? $t('mail.content.selectAMessage') : 'Vælg en besked' }}
                </p>
            </div>
        </div>

        <ModulesUserMailEntraModalDownloadFile :isModalOpen="state.modal.isDownloadAttachment"
            :selectedAttachment="state.selectedAttachment" :messageId="state.selectedEmail?.id ?? ''" folder="inbox"
            @close="state.modal.isDownloadAttachment = false" />
        <ModulesUserMailModalLinkToCitizen :isModalOpen="state.modal.isLinkToCitizen"
            :selectedEmail="state.selectedEmail" sourceFolder="INBOX" @close="onLinkModalClose" />
        <!-- "Fortryd" for a few seconds after a mail is moved. -->
        <Transition enter-active-class="transition duration-150 ease-out" enter-from-class="opacity-0 translate-y-2"
            leave-active-class="transition duration-100 ease-in" leave-to-class="opacity-0">
            <div v-if="state.undo" role="status"
                class="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl bg-[#111827] py-2.5 pl-4 pr-2 text-sm text-white shadow-lg">
                <span>{{ state.undo.text }}</span>
                <button v-if="state.undo.canUndo" type="button"
                    class="mail-undo rounded-md px-2.5 py-1 font-semibold text-primary-200 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                    @click="undoMove()">
                    {{ $t('mail.folders.undo') }}
                </button>
                <button type="button" class="rounded-md p-1 text-white/70 hover:bg-white/10" :aria-label="$t('mail.select.clear')" @click="state.undo = null">
                    <Icon name="ph:x" class="h-4 w-4" aria-hidden="true" />
                </button>
            </div>
        </Transition>
    </div>
</template>

<script setup lang="ts">
import { useMailDrag } from '@/composables/useMailDrag'
import { useAlert } from '@/composables/alert'
import { useUserStore } from '@/store/user'
import { useMailCompose } from '@/composables/useMailCompose'
import { useI18n } from "vue-i18n"
import { useLinkedCitizens } from '@/composables/useLinkedCitizens'
import { mailEntraService } from "@/components/api/user/MailEntraService"
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { fileHelper } from '@/composables/fileHelper'
import { groupMailsByDay } from '@/composables/useMailDayGroups'
import type { Error } from '@/types'
import { notMovedCount } from '@/utils/mailMoveOutcome'

const compose = useMailCompose()
const { successAlert } = useAlert()
/** Indbakke, Papirkurv or Arkiv: the same list and reading pane for each. */
const props = defineProps({
    folder: { type: String as PropType<'inbox' | 'trash' | 'archive'>, default: 'inbox' },
})
const FOLDER_TITLES: Record<string, string> = { inbox: 'mail.inbox', trash: 'mail.folders.trash', archive: 'mail.folders.archive' }
const emit = defineEmits(['setUnreadEmailsCount', 'requestReconnect'])
const { formatDateTimeToReadable } = useDatetimeFormatter()
const { t } = useI18n()
const { isImage, isExcel, isPdf, isPpt, isWord } = fileHelper()
const { sanitizeEmailHtml } = useSanitizeHtml()

const activeFilter = ref<'all' | 'unread'>('all')

const searchInput = ref('')
const searchTerm = ref('')
let searchTimer: ReturnType<typeof setTimeout> | null = null

// The backend answers these with 409 rather than 401 specifically so a stale
// Microsoft token doesn't read as "the CitizenOne session is invalid" - see
// BaseAPIService. That also makes them the one error worth a dedicated,
// actionable state here instead of a raw alert. The card's text is the
// frontend's own mail.reconnectMessage, not the backend's error.message:
// confirmed in testing that this endpoint answers in Danish regardless of
// the viewer's language - the backend route never sets a request locale, so
// trans() falls back to the app's boot-time default rather than the user's
// choice (see backend/dev-entra-reconnect-message-wrong-locale.md).
const RECONNECT_ERROR_CODES = ['entra_not_connected', 'entra_reauthorization_required']

const userStore = useUserStore() as any
const state = reactive({
    checked: [] as string[],
    undo: null as null | { text: string, ids: string[], from: string, to: string, canUndo: boolean },
    autoCody: false,
    error: {} as Error,
    reconnectRequired: false,
    emails: [] as any,
    loading: {
        isEmailsLoading: false,
        isEmailsLoadingMore: false,
    },
    modal: {
        isDownloadAttachment: false,
        isLinkToCitizen: false,
    },
    nextPageLink: '',
    selectedAttachment: '' as any,
    selectedEmail: null as any,
    showForwardForm: false,
    showReplyForm: false,
    unreadEmails: 0,
    unreadSecuredMessage: 0,
})

const groupedEmails = computed(() => groupMailsByDay(visibleEmails.value, (email: any) => email?.createdDateTime))

const DK_MONTHS = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.']

function isUnread(email: any): boolean {
    return !email?.isRead
}

function isSelected(email: any): boolean {
    // While a new mail is open in the pane, no row should look opened.
    return !!state.selectedEmail && !compose.state.value.isOpen && state.selectedEmail?.id === email?.id
}

const unreadCount = computed(() => state.emails.filter((e: any) => isUnread(e)).length)

const visibleEmails = computed(() => {
    if (activeFilter.value !== 'unread') return state.emails
    return state.emails.filter((e: any) => isUnread(e) || isSelected(e))
})

function senderName(email: any): string {
    const addr = email?.sender?.emailAddress
    if (addr?.name) return addr.name
    if (addr?.address) return addr.address.split('@')[0]
    return ''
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

// Keyboard navigation over the currently visible list.
function moveSelection(delta: number) {
    const list = visibleEmails.value
    if (!list.length) return
    let idx = state.selectedEmail
        ? list.findIndex((e: any) => e?.id === state.selectedEmail?.id)
        : -1
    idx = Math.min(list.length - 1, Math.max(0, idx + delta))
    const email = list[idx]
    if (!email) return
    setSelectedEmail(email)
    nextTick(() => {
        document.querySelector(`.mail-row[data-uid="${email?.id}"]`)?.scrollIntoView({ block: 'nearest' })
    })
}

/**
 * Mail shortcuts, as in other mail programs: arrows move, Enter or R replies,
 * F forwards, C writes a new mail, U marks as unread, Esc closes what is open.
 * Typing in a field, or anything inside a dialog, is never taken over.
 */
function onKeydown(ev: KeyboardEvent) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return
    const el = ev.target as HTMLElement
    const tag = (el?.tagName || '').toLowerCase()
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || el?.isContentEditable) return
    if (el?.closest?.('[role="dialog"]')) return
    const onButton = tag === 'button' || tag === 'a'
    const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key
    const mail = state.selectedEmail

    if (key === 'ArrowDown') { ev.preventDefault(); moveSelection(1) }
    else if (key === 'ArrowUp') { ev.preventDefault(); moveSelection(-1) }
    else if ((key === 'Enter' && !onButton && mail) || (key === 'r' && mail)) {
        ev.preventDefault(); compose.close(); state.showForwardForm = false; state.showReplyForm = true
    }
    else if (key === 'f' && mail) { ev.preventDefault(); compose.close(); state.showReplyForm = false; state.showForwardForm = true }
    else if (key === 'c') { ev.preventDefault(); compose.open() }
    else if (key === 'u' && mail) { ev.preventDefault(); markUnread(mail) }
    else if (key === 'e' && mail && props.folder === 'inbox') { ev.preventDefault(); moveTo(mail, 'archive') }
    else if ((key === 'Delete' || key === '#') && mail && props.folder !== 'trash') { ev.preventDefault(); moveTo(mail, 'trash') }
    else if (key === 'Escape') {
        if (state.showReplyForm || state.showForwardForm) { state.showReplyForm = false; state.showForwardForm = false }
        else if (compose.state.value.isOpen) compose.close()
    }
}

function runSearch() {
    if (searchTimer) { clearTimeout(searchTimer); searchTimer = null }
    const term = searchInput.value.trim()
    if (term === searchTerm.value) return
    searchTerm.value = term
    fetchEmails(null)
}

function clearSearch() {
    searchInput.value = ''
    if (searchTerm.value !== '') {
        searchTerm.value = ''
        fetchEmails(null)
    }
}

// Debounce typing before hitting the mailbox search.
watch(searchInput, () => {
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(runSearch, 350)
})

onMounted(async () => {
    await fetchEmails(null)
    openDraftFromRoute()
    document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
    document.removeEventListener('keydown', onKeydown)
    if (searchTimer) clearTimeout(searchTimer)
})

// "Tilknyttet indsats" labels (Memox 18/11): looked up after each page and after tagging.
const linkedCitizens = useLinkedCitizens('INBOX')

function onLinkModalClose() {
    state.modal.isLinkToCitizen = false
    linkedCitizens.refresh([state.selectedEmail?.id])
}

async function fetchEmails(page: any) {
    state.error = {}
    state.reconnectRequired = false
    state.nextPageLink = ''
    if (page === null) {
        state.loading.isEmailsLoading = true
        state.emails = []
        state.selectedEmail = null
        state.checked = []
    } else {
        state.loading.isEmailsLoadingMore = true
    }
    try {
        // Graph paginates via opaque @odata.nextLink skip tokens, not page
        // numbers - only ever forward a real continuation link the previous
        // response gave us. Sending anything else (including a bare `page`
        // key) makes the backend silently fall back to page one.
        const params: any = { folder: props.folder }
        if (page) params.page = page
        if (!page && searchTerm.value) params.search = searchTerm.value
        const response = await mailEntraService.getMails(params)
        if (response?.value) {
            state.emails.push(...response?.value)
            linkedCitizens.refresh(response.value.map((mail: any) => mail?.id))
            state.nextPageLink = response['@odata.nextLink']
            state.unreadEmails = response?.unread_emails ?? 0
            state.unreadSecuredMessage = response?.unread_secured_emails ?? 0
            emit('setUnreadEmailsCount', {
                unreadEmails: state.unreadEmails,
                unreadSecuredMessage: state.unreadSecuredMessage,
            })
        }
    } catch (error: any) {
        state.error = error
        state.reconnectRequired = RECONNECT_ERROR_CODES.includes(error?.error_code)
    } finally {
        state.loading.isEmailsLoading = false
        state.loading.isEmailsLoadingMore = false
    }
}

/** From the Kladder folder: /mail/inbox?draft=<uid>&mode=reply opens that mail with its draft. */
function openDraftFromRoute() {
    const route = useRoute()
    const uid = route.query.draft ? String(route.query.draft) : ''
    if (!uid) return
    const mode = route.query.mode === 'forward' ? 'forward' : 'reply'
    const email = state.emails.find((e: any) => String(e?.id) === uid)
    navigateTo({ path: route.path }, { replace: true })
    if (!email) {
        state.error = { message: t('mail.drafts.sourceGone') } as any
        return
    }
    setSelectedEmail(email).then(() => {
        state.showReplyForm = mode === 'reply'
        state.showForwardForm = mode === 'forward'
    })
}

function mailId(email: any) {
    return email?.id
}

/** One mail: Arkivér, Slet or Flyt til indbakke from the reading pane or a key. */
function moveTo(email: any, to: 'inbox' | 'trash' | 'archive') {
    return moveMany(email ? [email] : [], to)
}

/**
 * Move mails out of this folder. They leave the list at once, and "Fortryd"
 * stays on screen for a few seconds; it moves them back by their new ids,
 * because a mail gets a new id in the folder it lands in.
 */
async function moveMany(emails: any[], to: 'inbox' | 'trash' | 'archive') {
    emails = emails.filter(Boolean)
    if (!emails.length || to === props.folder) return
    const ids = emails.map(mailId).map(String)
    const showing = state.selectedEmail && ids.includes(String(mailId(state.selectedEmail)))
    const next = showing ? nextAfterAll(ids) : state.selectedEmail
    state.error = {}
    state.showReplyForm = false
    state.showForwardForm = false
    state.checked = state.checked.filter((id) => !ids.includes(id))
    state.emails = state.emails.filter((m: any) => !ids.includes(String(mailId(m))))
    if (showing) { if (next) setSelectedEmail(next); else state.selectedEmail = null }
    try {
        const response = await mailEntraService.moveMails(ids, { from: props.folder, to })
        const moved = (response?.data?.moved ?? []) as { id: string, new_id: string | null }[]
        const newIds = moved.map((m) => m.new_id).filter(Boolean) as string[]
        // Only the mails that did move come back; any others (already gone, or
        // refused by the mail server) were taken off the list above, so say so and
        // read the folder again to bring them back.
        const notMoved = notMovedCount(ids, moved)
        if (notMoved > 0) {
            state.error = { message: t('mail.select.notMoved', { count: notMoved }) } as any
            fetchEmails(1)
        }
        showUndo(emails.length === 1 ? t(`mail.folders.movedTo.${to}`) : t(`mail.select.movedMany.${to}`, { count: moved.length || emails.length }),
            newIds, to, newIds.length > 0)
    } catch (error: any) {
        state.error = error
        fetchEmails(1)
    }
}

let undoTimer: ReturnType<typeof setTimeout> | null = null
function showUndo(text: string, ids: string[], to: string, canUndo: boolean) {
    if (undoTimer) clearTimeout(undoTimer)
    state.undo = { text, ids, from: props.folder, to, canUndo }
    undoTimer = setTimeout(() => { state.undo = null }, 8000)
}

/** Back where they came from, then the list is read again with their ids there. */
async function undoMove() {
    const undo = state.undo
    if (!undo) return
    state.undo = null
    try {
        await mailEntraService.moveMails(undo.ids, { from: undo.to, to: undo.from })
    } catch (error: any) {
        state.error = error
    }
    fetchEmails(1)
}

function nextAfterAll(ids: string[]) {
    const list = visibleEmails.value
    const idx = list.findIndex((m: any) => String(mailId(m)) === String(mailId(state.selectedEmail)))
    const rest = (from: number, step: number) => { for (let i = from; i >= 0 && i < list.length; i += step) if (!ids.includes(String(mailId(list[i])))) return list[i]; return null }
    return idx < 0 ? null : (rest(idx + 1, 1) ?? rest(idx - 1, -1))
}

/** Only from Papirkurv, and only after saying it cannot be undone. */
async function deleteForever(email: any) {
    return deleteManyForever(email ? [email] : [])
}

async function deleteManyForever(emails: any[]) {
    emails = emails.filter(Boolean)
    if (!emails.length || props.folder !== 'trash') return
    if (!window.confirm(emails.length === 1 ? t('mail.folders.deleteForeverConfirm') : t('mail.select.deleteForeverConfirm', { count: emails.length }))) return
    const ids = emails.map(mailId).map(String)
    const next = state.selectedEmail && ids.includes(String(mailId(state.selectedEmail))) ? nextAfterAll(ids) : state.selectedEmail
    state.checked = state.checked.filter((id) => !ids.includes(id))
    state.emails = state.emails.filter((m: any) => !ids.includes(String(mailId(m))))
    if (next !== state.selectedEmail) { if (next) setSelectedEmail(next); else state.selectedEmail = null }
    try {
        for (const id of ids) await mailEntraService.deleteForever(id)
        successAlert(t('mail.folders.deletedForever'))
    } catch (error: any) {
        state.error = error
        fetchEmails(1)
    }
}

/** "Tøm papirkurven": everything in it, after asking. */
async function emptyTrash() {
    if (props.folder !== 'trash' || !window.confirm(t('mail.folders.emptyTrashConfirm'))) return
    state.emails = []
    state.selectedEmail = null
    state.checked = []
    try {
        await mailEntraService.emptyTrash()
        successAlert(t('mail.folders.trashEmptied'))
    } catch (error: any) {
        state.error = error
        fetchEmails(1)
    }
}

function isChecked(email: any) {
    return state.checked.includes(String(mailId(email)))
}
function toggleChecked(email: any) {
    const id = String(mailId(email))
    state.checked = isChecked(email) ? state.checked.filter((x) => x !== id) : [...state.checked, id]
}
function toggleAll() {
    state.checked = state.checked.length === visibleEmails.value.length ? [] : visibleEmails.value.map((m: any) => String(mailId(m)))
}
function checkedEmails() {
    return state.emails.filter((m: any) => state.checked.includes(String(mailId(m))))
}

/** Drag a mail, or the ticked ones, onto Arkiv, Papirkurv or Indbakke in the folder list. */
const mailDrag = useMailDrag()
function onDragStart(ev: DragEvent, email: any) {
    const ids = isChecked(email) ? [...state.checked] : [String(mailId(email))]
    mailDrag.start(ids, props.folder)
    ev.dataTransfer?.setData('text/plain', ids.join(','))
    if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'move'
}
function onMailDrop(ev: Event) {
    const { ids, from, to } = (ev as CustomEvent).detail ?? {}
    if (from !== props.folder || !Array.isArray(ids)) return
    moveMany(state.emails.filter((m: any) => ids.includes(String(mailId(m)))), to)
}
onMounted(() => window.addEventListener('mail-drop-move', onMailDrop))
onBeforeUnmount(() => window.removeEventListener('mail-drop-move', onMailDrop))

/** Back to unread, and back to the list, so opening it does not mark it read again at once. */
async function markUnread(email: any) {
    if (!email || !email?.isRead) return
    state.error = {}
    email.isRead = false
    state.selectedEmail = null
    state.showReplyForm = false
    state.showForwardForm = false
    state.unreadEmails++
    emit('setUnreadEmailsCount', { unreadEmails: state.unreadEmails, unreadSecuredMessage: state.unreadSecuredMessage })
    try {
        await mailEntraService.markUnread(email?.id)
    } catch (error: any) {
        state.error = error
    }
}

async function setSelectedEmail(email: any) {
    state.selectedEmail = email
    state.showReplyForm = false
    state.showForwardForm = false
    if (!email?.isRead) {
        state.error = {}
        state.reconnectRequired = false
        email.isRead = true
        try {
            const response = await mailEntraService.readMail(email?.id)
            if (response) {
                if (state.unreadEmails > 0) {
                    state.unreadEmails--
                    state.unreadEmails = response?.unread_emails ?? 0
                    state.unreadSecuredMessage = response?.unread_secured_emails ?? 0
                    emit('setUnreadEmailsCount', {
                        unreadEmails: state.unreadEmails,
                        unreadSecuredMessage: state.unreadSecuredMessage,
                    })
                }
            }
        } catch (error: any) {
            state.error = error
            state.reconnectRequired = RECONNECT_ERROR_CODES.includes(error?.error_code)
        }
    }
}

function closeSelectedEmail() {
    state.selectedEmail = null
    state.showReplyForm = false
    state.showForwardForm = false
}

function downloadAttachment(attachment: any) {
    state.modal.isDownloadAttachment = true
    state.selectedAttachment = attachment
}
</script>

<style scoped>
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

@keyframes unreadPulse {

    0%,
    100% {
        box-shadow: 0 0 0 0 rgba(32, 94, 119, .4);
    }

    50% {
        box-shadow: 0 0 0 4px rgba(32, 94, 119, 0);
    }
}

.unread-dot {
    animation: unreadPulse 2.4s cubic-bezier(.22, .61, .36, 1) infinite;
}

@keyframes fadeUp {
    from {
        opacity: 0;
        transform: translateY(8px);
    }

    to {
        opacity: 1;
        transform: none;
    }
}

.mail-body {
    font-size: 14.5px;
    line-height: 1.7;
    color: #1a2332;
    max-width: 72ch;
    overflow-wrap: break-word;
    animation: fadeUp 0.3s cubic-bezier(.22, .61, .36, 1);
}

.mail-body :deep(img) {
    max-width: 100%;
    height: auto;
}

.mail-body :deep(a) {
    color: #205E77;
    text-decoration: underline;
}

.mail-body :deep(table) {
    max-width: 100%;
    display: block;
    overflow-x: auto;
}

.mail-body :deep(p) {
    margin: 0 0 12px;
}

@media (prefers-reduced-motion: reduce) {

    .dot1,
    .dot2,
    .dot3,
    .dot4,
    .dot5,
    .unread-dot,
    .mail-body {
        animation: none;
    }

    .mail-row {
        opacity: 1;
        animation: none;
    }
}
</style>
