<template>
    <div>
        <Modal size="sm" :title="$t('inquiryCaseLink.title')" :show="props.isModalOpen" @close="emit('close')">
            <template #modal-body>
                <p class="text-sm text-gray-600 mb-4">{{ $t('inquiryCaseLink.text') }}</p>
                <ul class="space-y-2">
                    <li v-for="citizen in props.citizens" :key="citizen.uuid"
                        class="flex items-center justify-between gap-3 rounded-lg border border-gray-200 p-3">
                        <div class="min-w-0">
                            <p class="font-semibold text-slate-800 truncate">{{ citizen.name }}</p>
                            <p class="text-xs text-slate-500">
                                <span v-if="citizen.case_number">
                                    {{ $t('citizens.table.caseNumber') }}: {{ citizen.case_number }}
                                </span>
                                <span v-if="citizen.is_archived"
                                    class="ml-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                                    {{ $t('inquiryCaseLink.archivedNote') }}
                                </span>
                            </p>
                        </div>
                        <FormButton type="button" buttonStyle="primary" :disabled="props.isBusy"
                            @click="emit('link', citizen.uuid)">
                            <Icon name="ph:link" class="size-4" />
                            {{ $t('inquiryCaseLink.link') }}
                        </FormButton>
                    </li>
                </ul>
                <div class="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormButton type="button" buttonStyle="cancel" @click="emit('close')">
                        {{ $t('cancel') }}
                    </FormButton>
                    <FormButton type="button" buttonStyle="action" :disabled="props.isBusy" @click="emit('createNew')">
                        {{ $t('inquiryCaseLink.createNew') }}
                    </FormButton>
                </div>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
// AW-2026-12233: the inquiry's CPR number already has an intervention (often an archived one
// brought over from WorkZone). Link to it, which reopens it, or make a new one anyway.
const props = defineProps({
    isModalOpen: { type: Boolean, required: true },
    citizens: { type: Array as PropType<{ uuid: string, name: string, case_number: string | null, is_archived: boolean }[]>, default: () => [] },
    isBusy: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'link', 'createNew'])
</script>
