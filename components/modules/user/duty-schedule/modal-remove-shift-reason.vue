<template>
    <div>
        <!-- allowOverflow: the reassign step is short, so the employee list was clipped behind the dialog edge. -->
        <Modal size="xs" allowOverflow :title="$t('dutySchedules.removeSchedule.reason.title')" :show="props.isModalOpen"
            @close="closeModal">
            <template #modal-body>
                <div v-if="state.step === 'choose'">
                    <p>{{ $t('dutySchedules.removeSchedule.reason.question') }}</p>
                    <div class="mt-5 flex flex-col gap-y-3">
                        <FormButton buttonStyle="primary" class="w-full" @click="chooseReason('sick-leave')">
                            {{ $t('dutySchedules.removeSchedule.reason.sick') }}
                        </FormButton>
                        <FormButton buttonStyle="primary" class="w-full" @click="chooseReason('vacation-leave')">
                            {{ $t('dutySchedules.removeSchedule.reason.vacation') }}
                        </FormButton>
                        <FormButton class="w-full" @click="state.step = 'reassign'">
                            {{ $t('dutySchedules.removeSchedule.reason.reassign') }}
                        </FormButton>
                        <FormButton class="w-full" @click="askOrDelete">
                            {{ $t('dutySchedules.removeSchedule.reason.delete') }}
                        </FormButton>
                        <FormButton class="w-full" @click="closeModal">
                            {{ $t('cancel') }}
                        </FormButton>
                    </div>
                </div>
                <div v-else-if="state.step === 'recurring'">
                    <p>{{ $t('dutySchedules.removeSchedule.recurring.question') }}</p>
                    <div class="mt-5 flex flex-col gap-y-3">
                        <FormButton buttonStyle="primary" class="w-full" @click="chooseDelete(false)">
                            {{ $t('dutySchedules.removeSchedule.recurring.onlyThis') }}
                        </FormButton>
                        <FormButton buttonStyle="primary" class="w-full" @click="chooseDelete(true)">
                            {{ $t('dutySchedules.removeSchedule.recurring.thisAndFuture') }}
                        </FormButton>
                        <FormButton class="w-full" @click="state.step = 'choose'">
                            {{ $t('back') }}
                        </FormButton>
                    </div>
                </div>
                <!-- Roadmap #271: the one question when an employee is taken off a shift. -->
                <div v-else-if="state.step === 'release'" data-testid="remove-shift-release">
                    <ModulesUserDutyScheduleReleaseAudience ref="audienceRef" :active="state.step === 'release'"
                        :defaultType="state.pending?.kind === 'delete' ? 'none' : 'everyone'"
                        :excludeEmployeeUuid="props.currentEmployeeUuid" @update:audience="state.audience = $event" />
                    <div class="mt-5 flex gap-x-3">
                        <FormButton class="w-full" @click="state.step = 'choose'">
                            {{ $t('back') }}
                        </FormButton>
                        <FormButton buttonStyle="primary" class="w-full" data-testid="remove-shift-confirm" @click="confirmRelease">
                            {{ $t('confirm') }}
                        </FormButton>
                    </div>
                </div>
                <div v-else>
                    <div class="space-y-1">
                        <FormLabel for="reassign-employee-select" :label="$t('employee')" />
                        <FormSelect id="reassign-employee-select" :options="employeeOptions"
                            v-model="state.selectedEmployeeUuid" />
                    </div>
                    <div class="mt-5 flex gap-x-3">
                        <FormButton class="w-full" @click="state.step = 'choose'">
                            {{ $t('back') }}
                        </FormButton>
                        <FormButton buttonStyle="primary" class="w-full" :disabled="!state.selectedEmployeeUuid"
                            @click="confirmReassign">
                            {{ $t('confirm') }}
                        </FormButton>
                    </div>
                </div>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import type { ReleaseAudience } from '@/composables/releaseOpenShift'

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    availableEmployees: {
        type: Array,
        default: () => [],
    },
    currentEmployeeUuid: {
        type: String,
        default: null,
    },
    // The shift is one of a recurring series: Delete then asks whether to remove
    // only this shift or this one and all future recurring shifts.
    isRecurring: {
        type: Boolean,
        default: false,
    },
})

const emit = defineEmits(['close', 'markAbsence', 'reassign', 'deleteShift'])

const state = reactive({
    step: 'choose' as 'choose' | 'reassign' | 'recurring' | 'release',
    selectedEmployeeUuid: null as string | null,
    // What was chosen before the release question: a reason, or a delete.
    pending: null as null | { kind: 'absence', reason: string } | { kind: 'delete', thisAndFuture: boolean },
    audience: null as ReleaseAudience | null,
})

const audienceRef = ref<any>(null)

const employeeOptions = computed(() => {
    return (props.availableEmployees as any[])
        .filter((employee: any) => employee?.uuid !== props.currentEmployeeUuid)
        .map((employee: any) => ({
            value: employee.uuid,
            label: `${employee.firstname} ${employee.lastname}`,
        }))
})

watch(() => props.isModalOpen, (isOpen: boolean) => {
    if (isOpen) {
        state.step = 'choose'
        state.selectedEmployeeUuid = null
        state.pending = null
    }
})

function closeModal() {
    emit('close')
}

function chooseReason(reason: string) {
    state.pending = { kind: 'absence', reason }
    state.step = 'release'
}

function askOrDelete() {
    if (props.isRecurring) {
        state.step = 'recurring'
        return
    }
    chooseDelete(false)
}

// thisAndFuture: also delete every later shift of the recurring series.
function chooseDelete(thisAndFuture: boolean) {
    state.pending = { kind: 'delete', thisAndFuture }
    state.step = 'release'
}

function confirmRelease() {
    if (!state.pending || (audienceRef.value && !audienceRef.value.validate())) return
    if (state.pending.kind === 'absence') {
        emit('markAbsence', state.pending.reason, state.audience)
    } else {
        emit('deleteShift', state.pending.thisAndFuture, state.audience)
    }
    emit('close')
}

function confirmReassign() {
    if (!state.selectedEmployeeUuid) return
    emit('reassign', state.selectedEmployeeUuid)
    emit('close')
}
</script>
