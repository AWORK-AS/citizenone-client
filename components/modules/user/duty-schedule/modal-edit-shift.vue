<template>
    <div>
        <Modal size="sm" :title="$t('dutySchedules.editSchedule')" :show="props.isModalOpen" @close="closeModal">
            <template #modal-body>
                <!-- Inline shift warnings -->
                <div v-if="props.shiftWarnings && props.shiftWarnings.length > 0"
                    class="mb-4 rounded-md bg-yellow-50 border border-yellow-200 p-4">
                    <div class="flex">
                        <div class="flex-shrink-0">
                            <Icon name="heroicons:exclamation-triangle" class="h-5 w-5 text-yellow-400"
                                aria-hidden="true" />
                        </div>
                        <div class="ml-3">
                            <h3 class="text-sm font-medium text-yellow-800">
                                {{ $t('dutySchedules.shiftWarning.warningsFound') }}
                            </h3>
                            <div class="mt-2 text-sm text-yellow-700">
                                <ul class="list-disc space-y-1 pl-5">
                                    <li v-for="(item, index) in props.shiftWarnings" :key="index">
                                        {{ locale === 'en' ? item?.message_en : item?.message_dk }}
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="flex justify-end mb-3" v-if="canRequestCompensatoryTime">
                    <FormButton buttonStyle="action" @click="state.isRequestCompensatoryTimeOpen = true">
                        {{ $t('dutySchedules.compensatoryTimeRequests.newRequest') }}
                    </FormButton>
                </div>

                <LoadingSpinner :isActive="props.isModalLoading || state.isPageLoading">
                    <ModulesUserDutyScheduleFormShift formType="update" :error="props.error"
                        :selectedEmployee="props.selectedEmployee" :selectedShift="state.formShift"
                        :isModalLoading="props.isModalLoading || state.isPageLoading" :showNotifyEmployee="props.showNotifyEmployee"
                        @dateTimeChange="dateTimeChange"
                        @close="closeModal()" @isPageLoading="(value: boolean) => state.isPageLoading = value"
                        @saveShift="updateShift" />
                </LoadingSpinner>
            </template>
        </Modal>
        <ModulesUserDutyScheduleCompensatoryTimeRequestsModalNew :isModalOpen="state.isRequestCompensatoryTimeOpen"
            :schedule="props.selectedEmployeeSchedule" @close="state.isRequestCompensatoryTimeOpen = false"
            @success="state.isRequestCompensatoryTimeOpen = false; closeModal()" />
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { useI18n } from 'vue-i18n'
import { useUserStore } from '@/store/user'

const { locale } = useI18n()
const userStore = useUserStore() as any

const props = defineProps({
    error: {
        type: Object,
        required: false,
    },
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    isModalLoading: {
        type: Boolean,
        required: true,
        default: false,
    },
    selectedEmployee: {
        type: Object,
        required: true,
    },
    selectedEmployeeSchedule: {
        type: Object,
        required: true,
    },
    shiftWarnings: {
        type: Object,
        required: false,
        default: () => [],
    },
    showNotifyEmployee: {
        type: Boolean,
        default: false,
    },
})
const emit = defineEmits(['close', 'updateShift', 'resetEditShiftError', 'resetShiftWarnings', 'dateTimeChange'])
const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    isRequestCompensatoryTimeOpen: false,
    formShift: {
        shift_type: '',
        is_sleeping_sick_leave: false,
        do_not_count_weekends: false,
        date_time_start: moment().startOf('day').add(8, 'hours').format('YYYY-MM-DD H:mm'),
        date_time_end: moment().startOf('day').add(17, 'hours').format('YYYY-MM-DD H:mm'),
        recurring: {
            is_recurring: false,
            recurring: '',
            recurring_until: '',
            frequency: '',
            every: '',
            weekly_on: [],
            monthly_on_the_enabled: false,
            monthly_each: [],
            monthly_on_the_sequence: '',
            monthly_on_the_day: '',
            yearly_in_months: [],
            yearly_on_the_enabled: false,
            yearly_on_the_sequence: '',
            yearly_on_the_day: '',
            is_apply_to_all: false,
        },
        citizens: [] as any,
        schedule_tag_uuid: [] as any,
        department_uuid: [] as any,
        use_compensatory_time: false,
        registers_care_hours: true,
        note: '',
        do_not_count_sick_leave: false,
    },
})

watch(() => props.isModalOpen, (isModalOpen: boolean) => {
    if (isModalOpen) {
        emit('resetEditShiftError')
        emit('resetShiftWarnings')
    }
})

watch(() => props.selectedEmployeeSchedule, (selectedEmployeeSchedule: any) => {
    if (selectedEmployeeSchedule) {
        state.formShift.uuid = selectedEmployeeSchedule?.scheduleUuid
        state.formShift.shift_type = selectedEmployeeSchedule?.shift_type?.uuid
        state.formShift.is_sleeping_sick_leave = selectedEmployeeSchedule?.is_sleeping_sick_leave ? true : false
        state.formShift.do_not_count_weekends = selectedEmployeeSchedule?.do_not_count_weekends ? true : false
        state.formShift.date_time_start = moment(selectedEmployeeSchedule?.date_time_start).format('YYYY-MM-DD H:mm')
        state.formShift.date_time_end = moment(selectedEmployeeSchedule?.date_time_end).format('YYYY-MM-DD H:mm')
        state.formShift.citizens = []
        selectedEmployeeSchedule?.citizen_schedules?.forEach((citizenSchedule: any) => {
            state.formShift.citizens.push(citizenSchedule.citizen.uuid)
        })
        state.formShift.schedule_tag_uuid = []
        state.formShift.department_uuid = []
        selectedEmployeeSchedule?.tags?.forEach((tag: any) => {
            state.formShift.schedule_tag_uuid.push(tag.uuid)
        })
        // Only one department is allowed per shift. Legacy shifts synced to
        // multiple departments before this restriction keep only the first here.
        if (selectedEmployeeSchedule?.departments?.[0]) {
            state.formShift.department_uuid.push(selectedEmployeeSchedule.departments[0].uuid)
        }
        state.formShift.note = selectedEmployeeSchedule?.note
        state.formShift.do_not_count_sick_leave = selectedEmployeeSchedule?.do_not_count_sick_leave
        state.formShift.use_compensatory_time = selectedEmployeeSchedule?.use_compensatory_time
        state.formShift.registers_care_hours = selectedEmployeeSchedule?.registers_care_hours !== false
        // Roadmap #268: a vacation day with own times opens with them, a whole day as dates.
        state.formShift.is_override_vacation_hours = selectedEmployeeSchedule?.is_override_vacation_hours ?? false
        state.formShift.recurring.is_recurring = selectedEmployeeSchedule?.recurring.is_recurring
    }
})

const canRequestCompensatoryTime = computed(() => {
    if (!userStore.getUser?.company?.compensatory_time_enabled) return false

    const schedule = props.selectedEmployeeSchedule
    if (!schedule?.scheduleUuid) return false
    if (userStore.getUser?.uuid !== schedule?.user_uuid) return false
    if (schedule?.shift_type?.is_leave_shift_type) return false

    return new Date(schedule?.date_time_start).getTime() > Date.now()
})

function closeModal() {
    if (props.isModalLoading || state.isPageLoading) return
    emit('close')
}

function dateTimeChange(employeeUuid: string, newDateTimeStart: string, newDateTimeEnd: string, shiftTypeUuid?: string) {
    // Editing the whole overnight shift (AW-2026-6620) validates it like any other shift.
    const spanPosition = props.selectedEmployeeSchedule?.edit_entire_shift ? 'single' : props.selectedEmployeeSchedule?.shift_span_position
    emit('dateTimeChange', employeeUuid, newDateTimeStart, newDateTimeEnd, spanPosition, shiftTypeUuid)
}

async function updateShift(shiftDetails: any) {
    emit('updateShift', shiftDetails)
}
</script>