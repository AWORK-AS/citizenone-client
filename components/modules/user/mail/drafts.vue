<template>
    <div class="grow flex mail-pane-height min-w-0">
        <!-- ===================== LIST COLUMN ===================== -->
        <div class="w-[21rem] xl:w-[25rem] shrink-0 flex flex-col transition-[width,opacity] duration-300 ease-out motion-reduce:transition-none bg-white border-r border-surface-200 min-w-0"
            :class="compose.state.value.isOpen && 'mail-list-collapsed'" :aria-hidden="compose.state.value.isOpen ? 'true' : undefined">
            <div class="px-4 pt-4 pb-3 border-b border-surface-200">
                <div class="flex items-baseline gap-2">
                    <h2 class="text-base font-bold text-slate-900">{{ $t('mail.drafts.folder') }}</h2>
                    <span class="inline-flex h-5 items-center rounded-full bg-surface-100 px-2 text-[11px] font-semibold text-slate-500 tabular-nums"
                        v-if="state.drafts.length">{{ state.drafts.length }}</span>
                </div>
            </div>

            <div v-if="state.loading" class="grow flex items-center justify-center text-sm text-slate-500">
                <Icon name="ph:spinner-gap" class="h-5 w-5 animate-spin" aria-hidden="true" />
            </div>
            <Alert v-else-if="state.error?.message" type="danger" :text="state.error.message" class="m-3" />
            <div v-else-if="!state.drafts.length"
                class="grow flex flex-col items-center justify-center gap-3 px-8 text-center">
                <span class="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-100 text-slate-400">
                    <Icon name="ph:file-dashed" class="h-7 w-7" aria-hidden="true" />
                </span>
                <p class="text-sm text-slate-500">{{ $t('mail.drafts.empty') }}</p>
            </div>
            <div v-else class="grow overflow-y-auto p-2 space-y-0.5">
                <template v-for="group in groupedDrafts" :key="group.key">
                    <h3 class="sticky -top-2 z-[1] -mx-2 bg-white/95 px-5 pt-3 pb-1.5 text-[12px] font-semibold text-slate-500 backdrop-blur-sm">
                        {{ $t(`mail.dayGroups.${group.key}`) }}
                    </h3>
                    <button v-for="item in group.items" :key="item.uuid" @click="compose.close(); state.selected = item"
                        class="mail-row w-full text-left rounded-xl px-3 py-3 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        :class="state.selected?.uuid === item.uuid ? 'bg-primary-50' : 'hover:bg-surface-50'"
                        :aria-current="state.selected?.uuid === item.uuid ? 'true' : undefined">
                        <div class="flex items-baseline gap-2">
                            <span class="inline-flex items-center gap-1 text-[11.5px] font-semibold text-primary">
                                <Icon :name="kindIcon(item.kind)" class="h-3.5 w-3.5" aria-hidden="true" />
                                {{ kindLabel(item.kind) }}
                            </span>
                            <span class="grow truncate text-[13.5px] font-medium text-slate-700">{{ whoLine(item) }}</span>
                            <span class="shrink-0 text-[11.5px] tabular-nums text-slate-400">{{ formatShort(item.updated_at) }}</span>
                        </div>
                        <p class="truncate text-[13px] mt-0.5 text-slate-900">{{ subjectLine(item) }}</p>
                        <p class="line-clamp-2 text-[12.5px] leading-snug text-slate-500 mt-0.5" v-if="previewOf(item)">
                            {{ previewOf(item) }}
                        </p>
                    </button>
                </template>
            </div>
        </div>

        <!-- ===================== PREVIEW PANE ===================== -->
        <div class="grow flex flex-col min-w-0 bg-white">
            <ModulesUserMailComposePane v-if="compose.state.value.isOpen" />
            <template v-else-if="state.selected">
                <div class="px-8 pt-6 pb-5 border-b border-surface-200">
                    <p class="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                        <Icon :name="kindIcon(state.selected.kind)" class="h-4 w-4" aria-hidden="true" />
                        {{ kindLabel(state.selected.kind) }}
                    </p>
                    <h1 class="mt-1 text-[22px] leading-tight font-semibold tracking-[-0.01em] text-slate-900 text-balance">
                        {{ subjectLine(state.selected) }}
                    </h1>
                    <p class="mt-2 text-sm text-slate-600">
                        <span class="text-slate-500">{{ $t('mail.content.to') }}:</span> {{ whoLine(state.selected) }}
                    </p>
                    <p class="text-xs text-slate-500 tabular-nums">
                        {{ $t('mail.drafts.savedOn', { date: formatDateTimeToReadable(state.selected.updated_at) }) }}
                    </p>
                    <div class="mt-4 flex flex-wrap items-center gap-2">
                        <FormButton buttonStyle="primary" class="w-fit !rounded-lg" @click="keepWriting(state.selected)">
                            <Icon name="ph:pencil-simple" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('mail.drafts.keepWriting') }}
                        </FormButton>
                        <button type="button" @click="discard(state.selected)"
                            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300">
                            <Icon name="ph:trash" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('mail.drafts.discard') }}
                        </button>
                    </div>
                </div>
                <div class="grow overflow-y-auto px-8 py-6">
                    <div class="mail-body" :key="state.selected.uuid" v-safe-html="bodyOf(state.selected)" />
                </div>
            </template>
            <div v-else class="grow flex flex-col items-center justify-center text-center gap-3 px-8">
                <span class="flex items-center justify-center w-16 h-16 rounded-2xl bg-primary-50 text-primary">
                    <Icon name="ph:file-dashed" class="h-8 w-8" aria-hidden="true" />
                </span>
                <p class="text-sm font-medium text-slate-500">{{ $t('mail.drafts.selectDraft') }}</p>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { useMailCompose } from '@/composables/useMailCompose'
import { mailDraftService } from '@/components/api/user/MailDraftService'
import type { MailDraft } from '@/components/api/user/MailDraftService'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { groupMailsByDay } from '@/composables/useMailDayGroups'
import { useI18n } from 'vue-i18n'
import type { Error } from '@/types'

const compose = useMailCompose()
const { formatDateTimeToReadable } = useDatetimeFormatter()
const { t } = useI18n()

const state = reactive({
    error: {} as Error,
    loading: true,
    drafts: [] as MailDraft[],
    selected: null as MailDraft | null,
})

const groupedDrafts = computed(() => groupMailsByDay(state.drafts, (d) => d.updated_at))

async function fetchDrafts() {
    state.error = {}
    try {
        const response = await mailDraftService.getDrafts()
        state.drafts = Array.isArray(response?.data) ? response.data : []
        if (state.selected) state.selected = state.drafts.find((d) => d.uuid === state.selected?.uuid) ?? null
    } catch (error: any) {
        state.error = error
    } finally {
        state.loading = false
    }
}

onMounted(() => {
    fetchDrafts()
    window.addEventListener('mail-drafts-changed', fetchDrafts)
})
onBeforeUnmount(() => window.removeEventListener('mail-drafts-changed', fetchDrafts))

const kindIcon = (kind: string) => kind === 'reply' ? 'ph:arrow-bend-up-left' : kind === 'forward' ? 'ph:arrow-bend-up-right' : 'ph:pencil-simple'
const kindLabel = (kind: string) => t(kind === 'reply' ? 'mail.drafts.kindReply' : kind === 'forward' ? 'mail.drafts.kindForward' : 'mail.drafts.kindNew')

function whoLine(d: MailDraft): string {
    if (d.kind === 'reply') return d.source_from || t('mail.drafts.noRecipient')
    return d.recipients?.length ? d.recipients.join(', ') : t('mail.drafts.noRecipient')
}

function subjectLine(d: MailDraft): string {
    if (d.kind === 'new') return d.subject?.trim() || t('mail.drafts.noSubject')
    return d.source_subject?.trim() || t('mail.drafts.noSubject')
}

function plain(html: string | null): string {
    return (html || '').replace(/\n?------------------------------[\s\S]*$/, '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
}

function previewOf(d: MailDraft): string {
    const text = plain(d.content)
    return text.length > 140 ? text.slice(0, 140).trimEnd() + '…' : text
}

/** Replies are plain text, new mails are HTML from the editor. */
function bodyOf(d: MailDraft): string {
    if (d.kind === 'new') return d.content || ''
    const escaped = (d.content || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    return `<div style="white-space: pre-wrap">${escaped}</div>`
}

const DK_MONTHS = ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.']
function formatShort(value: string | null | undefined): string {
    if (!value) return ''
    const dt = new Date(value)
    if (Number.isNaN(dt.getTime())) return ''
    const now = new Date()
    const pad = (n: number) => `${n}`.padStart(2, '0')
    if (dt.toDateString() === now.toDateString()) return `${pad(dt.getHours())}:${pad(dt.getMinutes())}`
    return `${dt.getDate()}. ${DK_MONTHS[dt.getMonth()]}`
}

/** A new mail opens in the compose window; a reply or forward opens under its mail in the inbox. */
function keepWriting(d: MailDraft) {
    if (d.kind === 'new') {
        compose.open(d)
        return
    }
    // Back to the folder the mail was in: a UID only means something there.
    const folder = ['trash', 'archive'].includes(String(d.source_folder ?? '').toLowerCase()) ? String(d.source_folder).toLowerCase() : 'inbox'
    navigateTo({ path: `/mail/${folder}`, query: { draft: d.source_uid ?? '', mode: d.kind } })
}

async function discard(d: MailDraft) {
    try {
        await mailDraftService.deleteDraft(d.uuid)
    } catch { /* already gone */ }
    state.selected = null
    window.dispatchEvent(new CustomEvent('mail-drafts-changed'))
}
</script>

<style scoped>
.mail-body {
    font-size: 14.5px;
    line-height: 1.7;
    color: #1a2332;
    max-width: 72ch;
    overflow-wrap: break-word;
}

.mail-body :deep(p) { margin: 0 0 12px; }
</style>
