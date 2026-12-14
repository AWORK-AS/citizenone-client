<template>
    <!-- Without the documents option it stays the plain button it always was. -->
    <div v-if="!showDocuments" class="contents" data-testid="attach-file-button" @click="emit('computer')">
        <slot />
    </div>
    <Menu v-else as="div" class="relative inline-block text-left" data-testid="attach-file-menu">
        <MenuButton as="div" class="contents">
            <slot />
        </MenuButton>
        <transition enter-active-class="transition ease-out duration-100" enter-from-class="transform opacity-0 scale-95"
            enter-to-class="transform opacity-100 scale-100" leave-active-class="transition ease-in duration-75"
            leave-from-class="transform opacity-100 scale-100" leave-to-class="transform opacity-0 scale-95">
            <MenuItems
                class="absolute right-0 z-20 mt-2 w-64 origin-top-right rounded-lg bg-white py-1 shadow-lg ring-1 ring-black/5 focus:outline-none">
                <MenuItem v-slot="{ active }">
                    <button type="button" data-testid="attach-from-computer"
                        :class="[active ? 'bg-gray-50' : '', 'flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700']"
                        @click="emit('computer')">
                        <Icon name="ph:desktop" class="size-4 text-gray-400" aria-hidden="true" />
                        {{ $t('attachFromDocuments.computer') }}
                    </button>
                </MenuItem>
                <MenuItem v-slot="{ active }">
                    <button type="button" data-testid="attach-from-documents"
                        :class="[active ? 'bg-gray-50' : '', 'flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700']"
                        @click="state.picking = true">
                        <Icon name="ph:folder-open" class="size-4 text-gray-400" aria-hidden="true" />
                        {{ $t('attachFromDocuments.documents') }}
                    </button>
                </MenuItem>
            </MenuItems>
        </transition>
    </Menu>
    <ModulesUserCitizenDocumentsFilePicker v-if="showDocuments" :show="state.picking" :citizenUuid="String(props.citizenUuid)"
        :multiple="props.multiple" @close="state.picking = false" @picked="(documents: PickedDocument[]) => emit('documents', documents)" />
</template>

<script setup lang="ts">
import { Menu, MenuButton, MenuItems, MenuItem } from '@headlessui/vue'
import { useUserStore } from '@/store/user'
import { usePermissions } from '@/composables/usePermissions'
import { canAttachFromDocuments, type PickedDocument } from '@/utils/attachFromDocuments'

/**
 * An attach button with a choice (Roadmap #172): "From computer" or "From the
 * citizen's documents". The slot is the place's own button, so each form keeps
 * its look. Users who may not open and download the citizen's documents, or a
 * form without a citizen yet, get the plain button.
 */
const props = withDefaults(defineProps<{
    citizenUuid?: string | null
    multiple?: boolean
}>(), { citizenUuid: null, multiple: false })
const emit = defineEmits<{
    (e: 'computer'): void
    (e: 'documents', documents: PickedDocument[]): void
}>()

const userStore = useUserStore() as any
const { isAtLeast, can } = usePermissions()
const state = reactive({ picking: false })

const showDocuments = computed(() => canAttachFromDocuments(
    userStore.getUser,
    props.citizenUuid,
    isAtLeast('Admin') || can('download_documents'),
))
</script>
