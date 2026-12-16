<template>
    <div class="space-y-4 text-left" data-testid="recent-notes-panel">
        <div class="space-y-3">
            <div class="relative">
                <Icon name="ph:magnifying-glass" class="h-4 w-4 absolute left-3 top-3.5 text-gray-400" aria-hidden="true" />
                <input type="search" v-model="state.search" data-testid="recent-notes-search"
                    :placeholder="$t('recentNotes.search')" :aria-label="$t('recentNotes.search')"
                    class="appearance-none block w-full pl-9 pr-3 h-11 border border-gray-200 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
            </div>
            <div class="grid grid-cols-2 gap-2">
                <label class="space-y-1 text-xs text-gray-600">
                    <span>{{ $t('recentNotes.start') }}</span>
                    <input type="date" v-model="state.period.start_date" data-testid="recent-notes-start"
                        :max="state.period.end_date || undefined"
                        class="block w-full px-2 h-10 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700" />
                </label>
                <label class="space-y-1 text-xs text-gray-600">
                    <span>{{ $t('recentNotes.end') }}</span>
                    <input type="date" v-model="state.period.end_date" data-testid="recent-notes-end"
                        :min="state.period.start_date || undefined"
                        class="block w-full px-2 h-10 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700" />
                </label>
            </div>
            <p class="text-xs text-gray-500" data-testid="recent-notes-since">
                <template v-if="state.since">{{ $t('recentNotes.sinceLast', { date: noteDate(state.since) }) }}</template>
                <template v-else-if="state.sinceLoaded">{{ $t('recentNotes.noEarlierReport') }}</template>
            </p>
            <p v-if="!props.canInsert && props.notice" class="text-xs rounded-md bg-amber-50 text-amber-800 px-3 py-2"
                data-testid="recent-notes-notice">
                {{ props.notice }}
            </p>
        </div>

        <p v-if="state.error" class="text-sm text-red-600">{{ $t('recentNotes.error') }}</p>

        <ul class="space-y-3 max-h-[65vh] overflow-y-auto pr-1" data-testid="recent-notes-list">
            <li v-for="note in state.notes" :key="note.uuid"
                class="rounded-lg border border-gray-200 bg-white p-3 space-y-1.5" data-testid="recent-note">
                <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                        <p class="text-xs text-gray-500" data-testid="recent-note-source">{{ noteSource(note) }}</p>
                        <p class="text-sm font-semibold text-gray-900 break-words">{{ note.title }}</p>
                    </div>
                    <button v-if="props.canInsert" type="button" data-testid="recent-note-insert"
                        class="shrink-0 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-primary ring-1 ring-primary/40 hover:bg-primary/5"
                        @click="insert(note)">
                        <Icon :name="state.insertedUuid === note.uuid ? 'ph:check' : 'ph:arrow-bend-down-left'" class="h-3.5 w-3.5" aria-hidden="true" />
                        {{ state.insertedUuid === note.uuid ? $t('recentNotes.inserted') : $t('recentNotes.insert') }}
                    </button>
                </div>
                <p v-if="note.text" class="text-sm text-gray-700 whitespace-pre-line break-words"
                    :class="!state.expanded[note.uuid] && 'line-clamp-4'">{{ note.text }}</p>
                <button v-if="(note.text ?? '').length > 220" type="button"
                    class="text-xs text-tertiary hover:text-tertiary-800"
                    @click="state.expanded[note.uuid] = !state.expanded[note.uuid]">
                    {{ state.expanded[note.uuid] ? $t('recentNotes.readLess') : $t('recentNotes.readMore') }}
                </button>
            </li>
            <li v-if="!state.isLoading && state.notes.length === 0 && !state.error"
                class="text-sm text-gray-500 py-6 text-center" data-testid="recent-notes-empty">
                {{ $t('recentNotes.empty') }}
            </li>
        </ul>

        <div v-if="state.isLoading" class="flex justify-center py-2">
            <Icon name="svg-spinners:180-ring" class="h-5 w-5 text-primary" aria-hidden="true" />
        </div>
        <button v-else-if="state.page < state.lastPage" type="button" data-testid="recent-notes-more"
            class="w-full text-sm text-tertiary hover:text-tertiary-800 py-1" @click="fetchNotes(state.page + 1)">
            {{ $t('recentNotes.more') }}
        </button>
    </div>
</template>

<script setup lang="ts">
import { recentNotesService } from '@/components/api/user/RecentNotesService'
import { defaultPeriod, noteDate, noteSource, type RecentNote } from '@/utils/recentNotes'

/**
 * Roadmap #187: the citizen's latest journal notes, shown beside a status
 * report or a "Rapport" while it is written. Search, a period that starts at
 * the previous report, and "Insert", which hands the note to the report; the
 * report decides where and how it is quoted.
 */
const props = defineProps({
    citizenUuid: {
        type: String,
        required: true,
    },
    // The query for "when was the previous report" (see utils/recentNotes);
    // null means there is no such report kind, so the period is the last 30 days.
    sinceQuery: {
        type: Object,
        required: false,
        default: null,
    },
    canInsert: {
        type: Boolean,
        required: false,
        default: true,
    },
    // Shown when notes cannot be inserted right now, and why.
    notice: {
        type: String,
        required: false,
        default: '',
    },
})
const emit = defineEmits(['insert'])

const state = reactive({
    search: '',
    period: { start_date: '', end_date: '' },
    since: null as string | null,
    sinceLoaded: false,
    notes: [] as RecentNote[],
    page: 1,
    lastPage: 1,
    isLoading: false,
    error: false,
    expanded: {} as Record<string, boolean>,
    insertedUuid: '' as string | undefined,
})

// The newest request wins: a slow answer to an older search is dropped.
let requestId = 0
// Opening the panel sets the period and loads the list; the period watcher
// would load the same list again. A first page is fetched once per query.
let lastQueryKey = ''
let searchTimer: ReturnType<typeof setTimeout> | undefined
let insertedTimer: ReturnType<typeof setTimeout> | undefined

async function fetchSince() {
    state.since = null
    state.sinceLoaded = false
    if (props.sinceQuery && props.citizenUuid) {
        try {
            const response = await recentNotesService.getSince(props.citizenUuid, props.sinceQuery)
            state.since = response?.data?.date ?? null
        } catch {
            state.since = null
        }
    }
    state.sinceLoaded = true
    state.period = defaultPeriod(state.since)
}

async function fetchNotes(page = 1) {
    if (!props.citizenUuid) return
    const params: Record<string, any> = { page }
    if (state.search.trim() !== '') params.search = state.search.trim()
    if (state.period.start_date) params.start_date = state.period.start_date
    if (state.period.end_date) params.end_date = state.period.end_date
    if (page === 1) {
        const key = JSON.stringify(params)
        if (key === lastQueryKey) return
        lastQueryKey = key
    }
    const id = ++requestId
    state.isLoading = true
    state.error = false
    try {
        const response = await recentNotesService.getRecentNotes(props.citizenUuid, params)
        if (id !== requestId) return
        const rows = Array.isArray(response?.data) ? response.data : []
        state.notes = page === 1 ? rows : [...state.notes, ...rows]
        state.page = response?.meta?.current_page ?? page
        state.lastPage = response?.meta?.last_page ?? page
    } catch {
        if (id !== requestId) return
        state.error = true
        lastQueryKey = ''
    }
    state.isLoading = false
}

async function load() {
    lastQueryKey = ''
    await fetchSince()
    await fetchNotes(1)
}

function insert(note: RecentNote) {
    emit('insert', note)
    state.insertedUuid = note.uuid
    clearTimeout(insertedTimer)
    insertedTimer = setTimeout(() => { state.insertedUuid = '' }, 2000)
}

watch(() => state.search, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => fetchNotes(1), 350)
})

watch(() => [state.period.start_date, state.period.end_date], () => {
    if (state.sinceLoaded) fetchNotes(1)
})

watch(() => [props.citizenUuid, JSON.stringify(props.sinceQuery ?? null)], () => load(), { immediate: true })

onBeforeUnmount(() => {
    clearTimeout(searchTimer)
    clearTimeout(insertedTimer)
})
</script>
