<template>
    <div>
        <Modal size="xs" :title="props.title ? props.title : $t('confirmation')" :show="props.isModalOpen"
            @close="closeModal">
            <template #modal-body>
                <template v-if="state.step === 'recurring'">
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
})

const state = reactive({
    step: 'choose' as 'choose' | 'recurring',
})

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
    emit('confirmEntire', thisAndFuture)
    emit('close')
}
</script>