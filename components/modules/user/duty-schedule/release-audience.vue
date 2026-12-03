<template>
    <!-- Roadmap #271: "Skal vagten slås op som ledig?" - the one question asked
         whenever an employee is taken off a shift. -->
    <div class="space-y-3" data-testid="release-audience">
        <div class="space-y-1">
            <FormLabel :for="`${props.idPrefix}audience_type`"
                :label="props.label || $t('dutySchedules.release.question')" />
            <FormSelect :id="`${props.idPrefix}audience_type`" :options="audienceOptions" v-model="state.audienceType"
                :searchable="false" :canClear="false" />
        </div>
        <template v-if="state.audienceType === 'job_title'">
            <div class="space-y-1">
                <FormLabel :for="`${props.idPrefix}job_title_uuid`" :label="$t('dutySchedules.scheduleSlots.form.jobTitle')" />
                <FormSelectMultiple :id="`${props.idPrefix}job_title_uuid`" :options="state.options.jobTitles"
                    v-model="state.jobTitleUuid" />
                <FormError :error="state.validationError.jobTitle ? $t('dutySchedules.release.jobTitleRequired') : ''" />
            </div>
            <div class="space-y-1">
                <FormLabel :for="`${props.idPrefix}job_specialty_uuid`" :label="$t('dutySchedules.scheduleSlots.form.jobSpecialty')" />
                <FormSelectMultiple :id="`${props.idPrefix}job_specialty_uuid`" :options="state.options.jobSpecialties"
                    v-model="state.jobSpecialtyUuid" />
            </div>
        </template>
        <div class="space-y-1" v-if="state.audienceType === 'employee'">
            <FormLabel :for="`${props.idPrefix}user_uuid`" :label="$t('dutySchedules.release.employeeLabel')" />
            <FormSelect :id="`${props.idPrefix}user_uuid`" :options="employeeOptions" v-model="state.userUuid" />
            <FormError :error="state.validationError.employee ? $t('dutySchedules.release.employeeRequired') : ''" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { jobTitleService } from '@/components/api/user/JobTitleService'
import { jobSpecialtyService } from '@/components/api/user/JobSpecialtyService'
import { employeeService } from '@/components/api/user/EmployeeService'
import { useI18n } from 'vue-i18n'
import type { ReleaseAudience, ReleaseAudienceType } from '@/composables/releaseOpenShift'

const props = defineProps({
    // Reset to this each time `active` becomes true (a dialog opening).
    defaultType: {
        type: String as () => ReleaseAudienceType,
        default: 'everyone',
    },
    active: {
        type: Boolean,
        default: true,
    },
    // The employee taken off the shift: not offered as the one to take it.
    excludeEmployeeUuid: {
        type: String,
        default: null,
    },
    label: {
        type: String,
        default: '',
    },
    idPrefix: {
        type: String,
        default: 'release_',
    },
})

const emit = defineEmits<{ (e: 'update:audience', value: ReleaseAudience): void }>()

const { t } = useI18n()

const state = reactive({
    audienceType: props.defaultType as ReleaseAudienceType,
    jobTitleUuid: [] as string[],
    jobSpecialtyUuid: [] as string[],
    userUuid: null as string | null,
    validationError: { jobTitle: false, employee: false },
    loaded: false,
    options: {
        jobTitles: [] as any[],
        jobSpecialties: [] as any[],
        employees: [] as any[],
    },
})

const audienceOptions = computed(() => [
    { value: 'none', label: t('dutySchedules.release.none') },
    { value: 'everyone', label: t('dutySchedules.release.everyone') },
    { value: 'job_title', label: t('dutySchedules.release.jobTitle') },
    { value: 'employee', label: t('dutySchedules.release.employee') },
])

const employeeOptions = computed(() => state.options.employees.filter((option: any) => option.value !== props.excludeEmployeeUuid))

const audience = computed<ReleaseAudience>(() => ({
    audience_type: state.audienceType,
    job_title_uuid: state.audienceType === 'job_title' ? state.jobTitleUuid : [],
    job_specialty_uuid: state.audienceType === 'job_title' ? state.jobSpecialtyUuid : [],
    user_uuid: state.audienceType === 'employee' ? state.userUuid : null,
}))

watch(audience, (value) => emit('update:audience', value), { immediate: true, deep: true })

watch(() => props.active, (active) => {
    if (!active) return
    state.audienceType = props.defaultType
    state.jobTitleUuid = []
    state.jobSpecialtyUuid = []
    state.userUuid = null
    state.validationError = { jobTitle: false, employee: false }
}, { immediate: true })

// The job titles and employees are only fetched once someone needs them.
watch(() => state.audienceType, (type) => {
    if ((type === 'job_title' || type === 'employee') && !state.loaded) {
        state.loaded = true
        fetchJobTitles()
        fetchEmployees()
    }
}, { immediate: true })

watch(() => state.jobTitleUuid, (uuids) => fetchJobSpecialties(uuids))

async function fetchJobTitles() {
    try {
        const response = await jobTitleService.getAllJobTitles()
        state.options.jobTitles = (response?.data ?? []).map((item: any) => ({ value: item.uuid, label: item.title }))
    } catch {
        state.options.jobTitles = []
    }
}

async function fetchJobSpecialties(jobTitleUuid: string[]) {
    if (!jobTitleUuid?.length) {
        state.options.jobSpecialties = []
        return
    }
    try {
        const response = await jobSpecialtyService.getAllJobSpecialties({ job_title_uuids: JSON.stringify(jobTitleUuid) })
        state.options.jobSpecialties = (response?.data ?? []).map((item: any) => ({ value: item.uuid, label: item.title }))
    } catch {
        state.options.jobSpecialties = []
    }
}

async function fetchEmployees() {
    try {
        const response = await employeeService.getEmployees({})
        state.options.employees = (response?.data ?? []).map((item: any) => ({
            value: item.uuid,
            label: `${item.firstname} ${item.lastname ?? ''}`.trim(),
        }))
    } catch {
        state.options.employees = []
    }
}

/** False (and shows why) when a job title or an employee is still missing. */
function validate(): boolean {
    state.validationError.jobTitle = state.audienceType === 'job_title' && state.jobTitleUuid.length === 0
    state.validationError.employee = state.audienceType === 'employee' && !state.userUuid
    return !state.validationError.jobTitle && !state.validationError.employee
}

defineExpose({ validate })
</script>
