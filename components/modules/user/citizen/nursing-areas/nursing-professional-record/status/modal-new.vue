<template>
    <div>
        <ModalSideBySide sizeLeft="lg" sizeRight="sm" :titleLeft="$t('citizens.nursingAreas.statuses.newStatus')"
            :titleRight="$t('citizens.nursingAreas.nursingProfessionalRecords')" :show="props.isModalOpen"
            :showRightModal="true" @close="closeModal" @closeRightModal="closeModal">
            <template #modal-left>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <ModulesUserCitizenNursingAreasNursingProfessionalRecordStatusForm formType="create"
                        :selectedStatus="state.formStatus" :error="state.error"
                        @isPageLoading="(value: boolean) => state.isPageLoading = value" @closeModal="closeModal"
                        @areaTypeChange="(value: string | null) => state.areaType = value"
                        @submitForm="saveStatus" @fetchPreviousStatus="fetchPreviousStatus" />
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
import { useStatusPrefill } from '@/composables/statusPrefill'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'

const { successAlert, warningAlert } = useAlert()
const { fetchLastStatusFields } = useStatusPrefill()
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
})

const emit = defineEmits(['close', 'refreshStatuses'])

const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    areaType: null as string | null,
    formStatus: {
        date: '',
        area_type: '',
        score: '',
        status: '',
        problem_status: '',
    },
})



async function fetchPreviousStatus() {
    state.isPageLoading = true
    const prefill = await fetchLastStatusFields(props.selectedRecord?.uuid, ['date', 'area_type', 'problem_status', 'score', 'status'])
    if (prefill) {
        state.formStatus = { ...state.formStatus, ...prefill }
    } else {
        warningAlert(t('alert.warning'), t('alert.noPreviousStatusFound'))
    }
    state.isPageLoading = false
}

function closeModal() {
    emit('close')
}

function refreshStatuses() {
    emit('refreshStatuses')
}

async function saveStatus(statusDetails: any) {
    state.error = {}
    state.isPageLoading = true
    try {
        let params = {
            model_uuid: props.selectedRecord?.uuid,
            date: statusDetails.date,
            area_type: statusDetails.area_type,
            score: statusDetails.score,
            status: statusDetails.status,
            problem_status: statusDetails.problem_status,
        }
        const response = await statusService.saveStatus(params)
        if (response?.data) {
            refreshStatuses()
            closeModal()
            successAlert(`${t('alert.success')}!`, `${t('citizens.nursingAreas.statuses.alert.statusSuccessfullyAdded')}.`)
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}
</script>
