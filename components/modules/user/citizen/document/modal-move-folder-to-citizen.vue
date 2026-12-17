<template>
    <div>
        <Modal size="sm" :title="$t('citizens.documents.moveToIntervention.title')" :show="props.isModalOpen"
            @close="emit('close')">
            <template #modal-body>
                <LoadingSpinner :isActive="state.isLoading">
                    <form @submit.prevent="move">
                        <Alert type="danger" :text="state.error?.message" v-if="state.error?.message" />
                        <p class="text-sm text-gray-600 mb-4">
                            {{ $t('citizens.documents.moveToIntervention.hint', { folder: props.selectedDocument?.name }) }}
                        </p>
                        <div class="space-y-3">
                            <div class="space-y-1">
                                <FormLabel for="target-intervention"
                                    :label="$t('citizens.documents.moveToIntervention.intervention')" />
                                <FormSelect id="target-intervention" :searchable="true" :options="state.targets"
                                    v-model="state.form.target_citizen_uuid" />
                            </div>
                            <div class="space-y-1" v-if="state.form.target_citizen_uuid">
                                <FormLabel for="target-folder"
                                    :label="$t('citizens.documents.moveToIntervention.folder')" />
                                <FormSelect id="target-folder" :searchable="true" :canClear="false"
                                    :canDeselect="false" :options="state.folders"
                                    v-model="state.form.target_folder_uuid" />
                            </div>
                        </div>
                        <div class="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
                            <FormButton type="button" buttonStyle="cancel" @click="emit('close')">
                                {{ $t('cancel') }}
                            </FormButton>
                            <FormButton type="submit" buttonStyle="primary" class="w-full"
                                :disabled="!state.form.target_citizen_uuid">
                                {{ $t('citizens.documents.moveToIntervention.move') }}
                            </FormButton>
                        </div>
                    </form>
                </LoadingSpinner>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
// AW-2026-12233: an Admin moves a folder, with everything in it, to another intervention
// (archived ones too, e.g. a case brought over from WorkZone).
import { citizenDocumentService } from '@/components/api/user/CitizenDocumentService'
import { useAlert } from '@/composables/alert'
import { useI18n } from 'vue-i18n'

const props = defineProps({
    isModalOpen: { type: Boolean, required: true },
    selectedDocument: { type: Object, required: true },
    // The intervention the folder is in now; left out of the list.
    citizenUuid: { type: String, required: true },
})
const emit = defineEmits(['close', 'refreshDocuments'])
const { t } = useI18n()
const { successAlert } = useAlert()

const TOP_LEVEL = '__top__'

const state = reactive({
    error: {} as any,
    isLoading: false,
    targets: [] as { value: string, label: string }[],
    folders: [] as { value: string, label: string }[],
    form: {
        target_citizen_uuid: null as string | null,
        target_folder_uuid: TOP_LEVEL as string,
    },
})

watch(() => props.isModalOpen, (open) => {
    if (!open) return
    state.error = {}
    state.form.target_citizen_uuid = null
    state.form.target_folder_uuid = TOP_LEVEL
    fetchTargets()
})

watch(() => state.form.target_citizen_uuid, (uuid) => {
    state.form.target_folder_uuid = TOP_LEVEL
    state.folders = [{ value: TOP_LEVEL, label: t('citizens.documents.moveToIntervention.topLevel') }]
    if (uuid) fetchFolders(uuid)
})

function targetLabel(item: any): string {
    let label = item.name
    if (item.case_number) label += ` · ${t('citizens.table.caseNumber')} ${item.case_number}`
    if (item.is_archived) label += ` (${t('citizens.documents.moveToIntervention.archived')})`
    return label
}

async function fetchTargets() {
    state.isLoading = true
    try {
        const response = await citizenDocumentService.getFolderMoveTargets()
        state.targets = (response?.data ?? [])
            .filter((item: any) => item.uuid !== props.citizenUuid)
            .map((item: any) => ({ value: item.uuid, label: targetLabel(item) }))
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}

async function fetchFolders(citizenUuid: string) {
    try {
        const response = await citizenDocumentService.getAllFolders(citizenUuid)
        state.folders = [
            { value: TOP_LEVEL, label: t('citizens.documents.moveToIntervention.topLevel') },
            ...(response?.data ?? []).map((item: any) => ({ value: item.uuid, label: folderOptionLabel(item) })),
        ]
    } catch (error: any) {
        state.error = error
    }
}

async function move() {
    if (!state.form.target_citizen_uuid) return
    state.error = {}
    state.isLoading = true
    try {
        const folder = state.form.target_folder_uuid
        const response = await citizenDocumentService.moveFolderToCitizen(props.selectedDocument?.uuid, {
            target_citizen_uuid: state.form.target_citizen_uuid,
            target_folder_uuid: folder && folder !== TOP_LEVEL ? folder : null,
        })
        if (response?.data) {
            emit('refreshDocuments')
            emit('close')
            successAlert(`${t('alert.success')}!`, t('citizens.documents.moveToIntervention.moved'))
        }
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}
</script>
