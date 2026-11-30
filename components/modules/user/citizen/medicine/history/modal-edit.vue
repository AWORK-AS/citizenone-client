<template>
    <div>
        <Modal size="xl" :title="$t('citizens.medicineJournals.history.editMedicine')" :show="props.isModalOpen"
            @close="closeModal">
            <template #modal-body>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <ModulesUserCitizenMedicineHistoryForm formType="update" :selectedMedicine="props.selectedMedicine"
                        :selectedMedicineHistory="props.selectedMedicineHistory" :error="state.error"
                        @isPageLoading="(value: boolean) => state.isPageLoading = value" @closeModal="closeModal"
                        @submitForm="updateMedicineHistory"
                        @confirmationDialogToggle="(value: boolean) => state.isChildConfirmationOpen = value" />
                </LoadingSpinner>
            </template>
        </Modal>
    </div>
</template>


<script setup lang="ts">
import { medicineHistoryService } from '@/components/api/user/MedicineHistoryService'
import { useAlert } from '@/composables/alert'
import { medicinePnHistoryRules } from '@/composables/medicinePnHistoryRules'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'

const { successAlert } = useAlert()
const { editEvaluationFrequencyPayload, editEvaluatorPayload } = medicinePnHistoryRules()
const { t } = useI18n()

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    selectedMedicine: {
        type: Object,
        required: true,
    },
    selectedMedicineHistory: {
        type: Object,
        required: true,
    },
})
const emit = defineEmits(['close', 'refreshMedicineHistories'])

const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    // Tracked so closeModal() can ignore the outer Modal's own outside-click
    // "close" while the form's nested daily-dose confirmation is open - two
    // stacked HeadlessUI Dialogs otherwise fight, and a click landing on the
    // confirmation (which sits outside the outer Dialog's panel) would
    // silently close this whole modal before the confirmed save runs.
    isChildConfirmationOpen: false,
})

function closeModal() {
    if (state.isChildConfirmationOpen) return
    emit('close')
}

function refreshMedicineHistories() {
    emit('refreshMedicineHistories')
}

async function updateMedicineHistory(medicineHistoryDetails: any) {
    state.error = {}
    state.isPageLoading = true
    try {
        const selectedMedicineUuid = props.selectedMedicine?.uuid
        const medicineHistoryUuid = medicineHistoryDetails.uuid
        let params = {}
        if (props.selectedMedicine?.is_pn_medicine) {
            params = {
                medicine_uuid: selectedMedicineUuid,
                date: medicineHistoryDetails.date,
                dosage: medicineHistoryDetails.dosage,
                type: medicineHistoryDetails.type,
                // Empty goes out as null so the backend keeps the stored evaluator.
                evaluator_uuid: editEvaluatorPayload(medicineHistoryDetails.evaluator),
                // Empty goes out as null so the backend keeps what's stored.
                evaluation_frequency: editEvaluationFrequencyPayload(medicineHistoryDetails.evaluation_frequency),
                comment: medicineHistoryDetails.comment,
            }
        } else {
            params = {
                medicine_uuid: selectedMedicineUuid,
                date: medicineHistoryDetails.date,
                dosages: medicineHistoryDetails.dosages,
            }
        }
        const response = await medicineHistoryService.updateMedicineHistory(medicineHistoryUuid, params)
        if (response?.data) {
            refreshMedicineHistories()
            closeModal()
            successAlert(`${t('alert.success')}!`, `${t('citizens.medicineJournals.history.form.alert.successfullyUpdated')}.`)
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}
</script>
