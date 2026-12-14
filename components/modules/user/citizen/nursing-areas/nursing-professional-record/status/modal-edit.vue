<template>
    <div>
        <ModalSideBySide sizeLeft="lg" sizeRight="sm" :titleLeft="$t('citizens.nursingAreas.statuses.editStatus')"
            :titleRight="$t('citizens.nursingAreas.nursingProfessionalRecords')" :show="props.isModalOpen"
            :showRightModal="true" @close="closeModal" @closeRightModal="closeModal">
            <template #modal-left>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <ModulesUserCitizenNursingAreasNursingProfessionalRecordStatusForm formType="update"
                        :selectedStatus="props.selectedStatus" :error="state.error"
                        @isPageLoading="(value: boolean) => state.isPageLoading = value" @closeModal="closeModal"
                        @areaTypeChange="(value: string | null) => state.areaType = value"
                        @submitForm="updateStatus" />
                </LoadingSpinner>
            </template>
            <template #modal-right>
                <ModulesUserCitizenNursingAreasNursingProfessionalRecordStatusSidePanel
                    :selectedRecord="props.selectedRecord" :areaType="state.areaType" />
            </template>
        </ModalSideBySide>
    </div>
</template>

<script setup lang="ts">
import { statusService } from '@/components/api/user/StatusService'
import { useAlert } from '@/composables/alert'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'

const { successAlert } = useAlert()
const { t } = useI18n()

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    selectedRecord: {
        type: Object,
        required: true,
    },
    selectedStatus: {
        type: Object,
        required: true,
    },
})
const emit = defineEmits(['close', 'refreshStatuses'])

const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    areaType: null as string | null,
})



function closeModal() {
    emit('close')
}

function refreshStatuses() {
    emit('refreshStatuses')
}

async function updateStatus(statusDetails: any) {
    state.error = {}
    state.isPageLoading = true
    try {
        const statusUuid = props.selectedStatus.uuid
        let params = {
            date: statusDetails.date,
            area_type: statusDetails.area_type,
            score: statusDetails.score,
            status: statusDetails.status,
            problem_status: statusDetails.problem_status,
        }
        const response = await statusService.updateStatus(statusUuid, params)
        if (response?.data) {
            refreshStatuses()
            closeModal()
            successAlert(`${t('alert.success')}!`, `${t('citizens.nursingAreas.statuses.alert.statusSuccessfullyUpdated')}.`)
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}
</script>
