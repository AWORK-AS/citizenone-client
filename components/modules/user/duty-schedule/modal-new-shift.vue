<template>
    <div>
        <Modal size="sm" :title="modalTitle" :show="props.isModalOpen" @close="closeModal">
            <template #modal-body>
                <Alert type="warning" :text="rowAverageText"
                    v-if="localEmployee?.average_weekly_work_time?.severity && localEmployee?.average_weekly_work_time?.severity !== 'info'" />

                <LoadingSpinner :isActive="props.isModalLoading || state.isPageLoading">
                    <ModulesUserDutyScheduleFormShift formType="create" :error="props.error"
                        :selectedEmployee="props.selectedEmployee" :selectedShift="state.formShift"
                        :showEmployeeSelect="props.showEmployeeSelect"
                        :isModalLoading="props.isModalLoading || state.isPageLoading"
                        @dateTimeChange="dateTimeChange" :shiftWarnings="props.shiftWarnings"
                        @close="closeModal()" @isPageLoading="(value: boolean) => state.isPageLoading = value"
                        @saveShift="saveShift" />
                </LoadingSpinner>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { useI18n } from 'vue-i18n'
import { weeklyAverageText } from '@/utils/shiftWarningText'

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
    selectedDate: {
        type: String,
        required: true,
    },
    selectedEmployee: {
        type: Object,
        default: null,
    },
    availableEmployees: {
        type: Array,
        default: () => [],
    },
    showEmployeeSelect: {
        type: Boolean,
        default: false,
    },
    shiftWarnings: {
        type: Object,
        required: false,
        default: () => [],
    },
})

const emit = defineEmits(['close', 'saveShift', 'resetNewShiftError', 'resetShiftWarnings', 'dateTimeChange'])
const { locale, t } = useI18n()

const localEmployeeUuid = ref<string | null>(null)

watch(() => props.selectedEmployee, (val) => {
    localEmployeeUuid.value = val?.uuid ?? null
}, { immediate: true })

watch(() => props.availableEmployees, (employees: any[]) => {
    if (employees?.length && !localEmployeeUuid.value) {
        localEmployeeUuid.value = employees[0]?.uuid ?? null
    }
}, { immediate: true })

const localEmployee = computed(() =>
    (props.availableEmployees as any[]).find(e => e.uuid === localEmployeeUuid.value) ?? null
)

// Roadmap #553: the employee's current weekly average, worded in the planner's language
// (en/dk/no/sv) rather than the server's English or Danish message.
const rowAverageText = computed(() => weeklyAverageText(localEmployee.value?.average_weekly_work_time, t, locale.value))

// Show which employee the shift is for, so context isn't lost if you get
// interrupted mid-create. Not when the form has its own employee dropdown
// (month/year/half-year views): there the planner picks the employee below, and
// the title would keep showing the pre-selected first employee instead of the
// one picked.
const employeeName = computed(() => {
    if (props.showEmployeeSelect) return ''
    const emp: any = props.selectedEmployee ?? localEmployee.value
    if (!emp) return ''
    return `${emp.firstname ?? ''} ${emp.lastname ?? ''}`.trim()
})

const modalTitle = computed(() =>
    employeeName.value
        ? `${t('dutySchedules.newSchedule')} · ${employeeName.value}`
        : t('dutySchedules.newSchedule')
)

const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    formShift: {
        shift_type: '',
        is_sleeping_sick_leave: false,
        // Roadmap #268: a new vacation leaves out weekends and public holidays unless unticked.
        do_not_count_weekends: true,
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
        citizens: [],
        schedule_tag_uuid: [],
        department_uuid: [],
        use_compensatory_time: false,
        registers_care_hours: true,
        note: '',
        do_not_count_sick_leave: false,
    },
})

watch(() => props.isModalOpen, (isModalOpen) => {
    if (isModalOpen) {
        emit('resetNewShiftError')
        emit('resetShiftWarnings')
        state.formShift.date_time_start = moment(props.selectedDate).startOf('day').add(8, 'hours').format('YYYY-MM-DD H:mm')
        state.formShift.date_time_end = moment(props.selectedDate).startOf('day').add(17, 'hours').format('YYYY-MM-DD H:mm')
    }
})

function closeModal() {
    if (props.isModalLoading || state.isPageLoading) return
    emit('close')
}

function dateTimeChange(employeeUuid: string, newDateTimeStart: string, newDateTimeEnd: string, shiftTypeUuid?: string) {
    emit('dateTimeChange', employeeUuid, newDateTimeStart, newDateTimeEnd, undefined, shiftTypeUuid)
}

async function saveShift(shiftDetails: any) {
    emit('saveShift', shiftDetails)
}
</script>