<template>
    <div>
        <Modal size="sm" :title="props.title || $t('absences.markAsAbsent')" :show="props.isModalOpen" @close="closeModal">
            <template #modal-body>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <form @submit.prevent="submitForm()" id="formAbsence">
                        <Alert type="danger" :text="state?.error?.message"
                            v-if="state.error?.message && state.error.message.length > 0" />
                        <div class="space-y-1">
                            <div class="flex justify-between items-center py-0.5">
                                <FormLabel for="absence" :label="$t('absences.form.absence')" />
                                <span class="text-xs cursor-pointer text-tertiary hover:text-tertiary-800"
                                    @click="state.modal.isAddAbsenceOpen = true">
                                    {{ $t('absences.addNewAbsence') }}
                                </span>
                            </div>
                            <FormSelect id="absence" :options="state.options.absences"
                                v-model="state.formAbsence.absence" />
                            <FormError :error="v$?.formAbsence?.absence?.$errors[0]?.$message.toString()" />
                            <FormError :error="state?.error?.errors?.absence?.[0]" />
                        </div>
                        <!-- Roadmap #200: an absence may cover only part of the day. -->
                        <div class="space-y-1 mt-4">
                            <FormLabel for="absence_start_time" :label="$t('absences.form.timeSpanOptional')" />
                            <div class="grid grid-cols-[1fr_auto_1fr] gap-2 items-center">
                                <FormTimeField id="absence_start_time" name="absence_start_time"
                                    v-model:value="state.formAbsence.start_time" :placeholder="$t('absences.form.from')" />
                                <span class="text-gray-400">&ndash;</span>
                                <FormTimeField id="absence_end_time" name="absence_end_time"
                                    v-model:value="state.formAbsence.end_time" :placeholder="$t('absences.form.to')" />
                            </div>
                            <FormError :error="timeSpanError" />
                        </div>
                        <div class="mt-6">
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <FormButton type="button" buttonStyle="cancel" @click="closeModal">
                                    {{ $t('cancel') }}
                                </FormButton>
                                <FormButton type="submit" buttonStyle="primary">
                                    {{ $t('save') }}
                                </FormButton>
                            </div>
                        </div>
                    </form>
                </LoadingSpinner>
                <ModulesUserAbsenceModalNew :isModalOpen="state.modal.isAddAbsenceOpen"
                    @close="state.modal.isAddAbsenceOpen = false" @refreshAbsences="fetchAbsences" />
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import { absenceService } from '@/components/api/user/AbsenceService'
import { useVuelidate } from "@vuelidate/core"
import { required, helpers } from '@vuelidate/validators'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'

const { t } = useI18n()

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    title: {
        type: String,
        required: false,
    },
})
const emit = defineEmits(['close', 'refreshAbsences', 'markAsAbsent'])

const state = reactive({
    error: {} as Error,
    formAbsence: {
        absence: '',
        start_time: '',
        end_time: '',
    },
    isPageLoading: false,
    modal: {
        isAddAbsenceOpen: false,
    },
    options: {
        absences: [],
    }
})

function closeModal() {
    emit('close')
}

watch(() => props.isModalOpen, (newValue: any) => {
    if (newValue) {
        fetchAbsences()
    }
})

const rules = computed(() => {
    return {
        formAbsence: {
            absence: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
        },
    }
})

const v$ = useVuelidate(rules, state)

// The server checks the same; checking here saves a round trip.
const timeSpanError = computed(() => {
    const { start_time, end_time } = state.formAbsence
    if (start_time && end_time && end_time <= start_time) {
        return t('absences.form.endAfterStart')
    }
    return ''
})

async function fetchAbsences() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await absenceService.getAllAbsences()
        if (response) {
            let options: any = []
            response.data.forEach(
                (item: any) => options.push({
                    value: item.uuid,
                    label: item.name,
                })
            )
            state.options.absences = options
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

function submitForm() {
    state.error = {}
    v$.value.$validate()
    if (!v$.value.$error && !timeSpanError.value) {
        emit('markAsAbsent', { ...state.formAbsence })
        state.formAbsence.absence = ''
        state.formAbsence.start_time = ''
        state.formAbsence.end_time = ''
        v$.value.$reset()
    }
}
</script>

<style>
#formAbsence .multiselect-dropdown {
    max-height: 5rem !important;
}
</style>