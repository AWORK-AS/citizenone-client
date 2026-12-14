<template>
    <Modal size="md" :title="props.mode === 'file' ? $t('meetings.files.pickTitle') : $t('attachFromDocuments.title')" :show="show" @close="emit('close')">
        <template #modal-body>
            <div class="space-y-3" data-testid="citizen-document-picker">
                <div class="relative">
                    <Icon name="ph:magnifying-glass" class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input v-model="state.search" type="search" data-testid="citizen-document-search"
                        class="block w-full rounded-lg border-0 py-2 pl-9 pr-3 text-sm ring-1 ring-inset ring-gray-200 focus:ring-2 focus:ring-primary"
                        :placeholder="$t('attachFromDocuments.search')" />
                </div>
                <div v-if="!isSearching" class="flex flex-wrap items-center gap-2 text-sm text-gray-500">
                    <button type="button" class="hover:text-[#0f2b46]" @click="open(null)">{{ $t('attachFromDocuments.root') }}</button>
                    <template v-for="folder in state.path" :key="folder.uuid">
                        <Icon name="ph:caret-right" class="h-3 w-3" />
                        <button type="button" class="hover:text-[#0f2b46]" @click="open(folder)">{{ folder.name }}</button>
                    </template>
                </div>
                <Alert type="danger" :text="state.error?.message" v-if="state.error?.message" />
                <LoadingSpinner :isActive="state.isLoading">
                    <ul class="divide-y divide-gray-100 max-h-[50vh] overflow-y-auto">
                        <li v-if="!visibleItems.length" class="py-6 text-center text-sm text-gray-400">
                            {{ isSearching ? $t('attachFromDocuments.noResults') : $t('attachFromDocuments.empty') }}
                        </li>
                        <li v-for="item in visibleItems" :key="item.uuid">
                            <!-- Several: a box per file; a folder opens. -->
                            <label v-if="props.multiple && item.type !== 'folder'" data-testid="citizen-document-item"
                                class="w-full flex items-center gap-3 px-2 py-2.5 text-left text-sm rounded-lg hover:bg-gray-50 cursor-pointer">
                                <input type="checkbox" class="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                                    :checked="isChosen(item)" @change="toggle(item)" />
                                <Icon name="ph:file-text" class="h-5 w-5 text-gray-400 shrink-0" />
                                <span class="flex-1 truncate">{{ item.name }}</span>
                            </label>
                            <button v-else type="button" data-testid="citizen-document-item"
                                class="w-full flex items-center gap-3 px-2 py-2.5 text-left text-sm rounded-lg hover:bg-gray-50 disabled:opacity-50"
                                :disabled="!!state.sending" @click="item.type === 'folder' ? open(item) : pick(item)">
                                <Icon :name="item.type === 'folder' ? 'ph:folder' : 'ph:file-text'" class="h-5 w-5 text-gray-400 shrink-0" />
                                <span class="flex-1 truncate">{{ item.name }}</span>
                                <Icon v-if="state.sending === item.uuid" name="ph:spinner" class="h-4 w-4 animate-spin" />
                                <Icon v-else-if="item.type === 'folder'" name="ph:caret-right" class="h-4 w-4 text-gray-300" />
                            </button>
                        </li>
                    </ul>
                </LoadingSpinner>
                <p class="text-xs text-gray-500">{{ props.mode === 'file' ? $t('meetings.files.hint') : $t('attachFromDocuments.hint') }}</p>
                <div v-if="props.multiple" class="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                    <span class="text-sm text-gray-500">{{ $t('attachFromDocuments.selected', { count: state.chosen.length }) }}</span>
                    <FormButton type="button" buttonStyle="primary" :disabled="!state.chosen.length" data-testid="citizen-document-attach"
                        @click="confirm">
                        {{ $t('attachFromDocuments.attach') }}
                    </FormButton>
                </div>
            </div>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import { citizenDocumentService } from '@/components/api/user/CitizenDocumentService'
import { sharedFileName } from '@/utils/meetings'
import { searchParam, type PickedDocument } from '@/utils/attachFromDocuments'

/**
 * The citizen's documents, to pick from (Roadmap #172; first made for meetings).
 * Shows what the user can open on the citizen's Dokumenter tab: the same list,
 * the same folders and the same search.
 * - mode "select" (default): emits picked([{ uuid, name }]); the backend copies
 *   the files. With `multiple`, files are ticked and confirmed.
 * - mode "file" (meetings): the file is fetched with the user's own access and
 *   handed over as a File.
 */
const props = withDefaults(defineProps<{
    show: boolean
    citizenUuid: string
    multiple?: boolean
    mode?: 'select' | 'file'
}>(), { multiple: false, mode: 'select' })
const emit = defineEmits(['close', 'picked'])

const state = reactive({
    items: [] as any[],
    path: [] as any[],
    search: '',
    chosen: [] as PickedDocument[],
    isLoading: false,
    sending: '' as string,
    error: {} as any,
})

const isSearching = computed(() => searchParam(state.search) !== '')
// Archived documents are not offered; the backend refuses them as well.
const visibleItems = computed(() => state.items.filter((item: any) => !item.is_archived && (item.type === 'folder' || item.type === 'file')))

watch(() => props.show, (show) => {
    if (show) {
        state.search = ''
        state.chosen = []
        open(null)
    }
}, { immediate: true })

let searchTimer: any = null
watch(() => state.search, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => (isSearching.value ? load({ search: searchParam(state.search) }) : open(null)), 300)
})

async function load(params: Record<string, unknown>) {
    state.isLoading = true
    state.error = {}
    try {
        const response = await citizenDocumentService.getCitizenFileFolders({ citizen_uuid: props.citizenUuid, page: 1, ...params })
        state.items = response?.data ?? []
    } catch (error: any) {
        state.error = error
        state.items = []
    }
    state.isLoading = false
}

function open(folder: any | null) {
    if (!folder) state.path = []
    else {
        const index = state.path.findIndex((f) => f.uuid === folder.uuid)
        state.path = index >= 0 ? state.path.slice(0, index + 1) : [...state.path, folder]
    }
    if (state.search && folder) state.search = ''
    return load(folder ? { folder_uuid: folder.uuid } : {})
}

function isChosen(item: any) {
    return state.chosen.some((chosen) => chosen.uuid === item.uuid)
}

function toggle(item: any) {
    state.chosen = isChosen(item)
        ? state.chosen.filter((chosen) => chosen.uuid !== item.uuid)
        : [...state.chosen, { uuid: item.uuid, name: item.name }]
}

function confirm() {
    if (!state.chosen.length) return
    emit('picked', state.chosen)
    emit('close')
}

async function pick(item: any) {
    if (props.mode === 'select') {
        emit('picked', [{ uuid: item.uuid, name: item.name }])
        emit('close')
        return
    }
    state.sending = item.uuid
    try {
        const blob = await citizenDocumentService.viewCitizenFile(item.uuid)
        if (blob) {
            emit('picked', new File([blob], sharedFileName(item.name, item.file_url), { type: blob.type || 'application/octet-stream' }))
            emit('close')
        }
    } catch (error: any) {
        state.error = error
    }
    state.sending = ''
}
</script>
