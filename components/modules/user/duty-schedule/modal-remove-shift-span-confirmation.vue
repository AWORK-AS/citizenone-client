<template>
    <div>
        <Modal size="xs" :title="props.title ? props.title : $t('confirmation')" :show="props.isModalOpen"
            @close="closeModal">
            <template #modal-body>
                <!-- Roadmap #271: deleting the whole shift asks whether to post it as open. -->
                <template v-if="state.step === 'release'">
                    <ModulesUserDutyScheduleReleaseAudience ref="audienceRef" :active="state.step === 'release'"
                        defaultType="none" :excludeEmployeeUuid="props.currentEmployeeUuid"
                        @update:audience="state.audience = $event" />
                    <div class="mt-5 flex gap-x-3">
                        <FormButton @click="state.step = 'choose'" class="w-full">
                            {{ $t('back') }}
                        </FormButton>
                        <FormButton buttonStyle="primary" @click="confirmRelease" class="w-full">
                            {{ $t('confirm') }}
                        </FormButton>
                    </div>
                </template>
                <template v-else-if="state.step === 'recurring'">
                    <p>
                        {{ $t('dutySchedules.removeSchedule.recurring.question') }}
                    </p>
                    <div class="mt-5 flex flex-col gap-y-3">
                        <FormButton buttonStyle="primary" @click="emitEntire(false)" class="w-full">
                            {{ $t('dutySchedules.removeSchedule.recurring.onlyThis') }}
                        </FormButton>
                        <FormButton buttonStyle="primary" @click="emitEntire(true)" class="w-full">
                            {{ $t('dutySchedules.removeSchedule.recurring.thisAndFuture') }}
                        </FormButton>
                        <FormButton @click="state.step = 'choose'" class="w-full">
                            {{ $t('back') }}
                        </FormButton>
                    </div>
                </template>
                <template v-else>
                    <p>
                        {{ $t('dutySchedules.shiftSpan.deleteConfirmMessage') }}
                    </p>
                    <div class="mt-5 flex gap-x-3">
                        <FormButton buttonStyle="primary" @click="handleSingle" class="w-full">
                            {{ $t('dutySchedules.shiftSpan.onlyShift') }}
                        </FormButton>
                        <FormButton buttonStyle="primary" @click="handleEntire" class="w-full">
                            {{ $t('dutySchedules.shiftSpan.entireShift') }}
                        </FormButton>
                    </div>
                </template>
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
    title: {
        type: String,
        required: false,
    },
    // The shift is one of a recurring series: "Entire shift" then asks whether to
    // remove only this one or this one and all future recurring shifts.
    isRecurring: {
        type: Boolean,
        default: false,
    },
    currentEmployeeUuid: {
        type: String,
        default: null,
    },
})

const state = reactive({
    step: 'choose' as 'choose' | 'recurring' | 'release',
    thisAndFuture: false,
    audience: null as ReleaseAudience | null,
})

const audienceRef = ref<any>(null)

watch(() => props.isModalOpen, (isOpen: boolean) => {
    if (isOpen) {
        state.step = 'choose'
    }
})

const emit = defineEmits(['close', 'confirmSingle', 'confirmEntire'])

function closeModal() {
    emit('close')
}

function handleSingle() {
    emit('confirmSingle')
    emit('close')
}

function handleEntire() {
    if (props.isRecurring) {
        state.step = 'recurring'
        return
    }
    emitEntire(false)
}

// thisAndFuture: also delete every later shift of the recurring series.
function emitEntire(thisAndFuture: boolean) {
    state.thisAndFuture = thisAndFuture
    state.step = 'release'
}

function confirmRelease() {
    if (audienceRef.value && !audienceRef.value.validate()) return
    emit('confirmEntire', state.thisAndFuture, state.audience)
    emit('close')
}
</script>