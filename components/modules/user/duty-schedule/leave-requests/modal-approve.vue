<template>
    <div>
        <Modal size="lg" :title="$t('dutySchedules.leaveRequests.table.confirmation.approveAudience.title')"
            :show="props.isModalOpen" @close="closeModal">
            <template #modal-body>
                <LoadingSpinner :isActive="state.isLoading">
                    <Alert type="danger" :text="state?.error?.message"
                        v-if="state.error?.message && state.error.message.length > 0" />
                    <div class="space-y-3">
                        <p class="text-sm text-gray-600">
                            {{ $t('dutySchedules.leaveRequests.table.confirmation.approveLeaveRequestConfirmation') }}?
                        </p>
                        <!-- Roadmap #271: the same question as when removing a shift. -->
                        <ModulesUserDutyScheduleReleaseAudience ref="audienceRef" :active="props.isModalOpen"
                            defaultType="everyone" idPrefix=""
                            :label="$t('dutySchedules.release.question')"
                            @update:audience="state.audience = $event" />
                    </div>
                    <div class="mt-6">
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <FormButton type="button" buttonStyle="cancel" @click="closeModal"
                                :disabled="state.isLoading">
                                {{ $t('cancel') }}
                            </FormButton>
                            <FormButton type="button" buttonStyle="success" @click="submit" :disabled="state.isLoading">
                                {{ $t('dutySchedules.leaveRequests.table.actions.approve') }}
                            </FormButton>
                        </div>
                    </div>
                </LoadingSpinner>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import type { Error } from '@/types'
import type { ReleaseAudience } from '@/composables/releaseOpenShift'

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
})
const emit = defineEmits(['close', 'confirm'])

const state = reactive({
    error: {} as Error,
    isLoading: false,
    audience: null as ReleaseAudience | null,
})

const audienceRef = ref<any>(null)

watch(() => props.isModalOpen, (isModalOpen: boolean) => {
    if (isModalOpen) {
        state.error = {}
    }
})

function closeModal() {
    if (state.isLoading) return
    emit('close')
}

function submit() {
    if (audienceRef.value && !audienceRef.value.validate()) return
    emit('confirm', state.audience)
}
</script>
