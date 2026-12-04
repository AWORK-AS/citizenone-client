<template>
    <!-- Roadmap #321: every pending change time and shift swap request the viewer may
         decide, in one place. The red dots on the day cells stay as they are. -->
    <div v-if="isVisible" class="flex items-center">
        <Tooltip :text="$t('dutySchedules.scheduleRequests.pending.buttonHint')">
            <button type="button" data-testid="schedule-pending-requests"
                :aria-label="`${$t('dutySchedules.scheduleRequests.pending.button')} (${state.count?.total ?? 0})`"
                :class="props.variant === 'boxed'
                    ? 'flex items-center gap-1.5 outline-none rounded-lg text-xs font-semibold bg-white border border-gray-200 hover:bg-gray-50 px-2.5 h-8 text-gray-600'
                    : 'flex items-center gap-x-1 text-sm text-primary group'"
                @click="state.isModalOpen = true">
                <Icon name="ph:clock-user"
                    :class="props.variant === 'boxed' ? 'h-4 w-4' : 'text-primary w-6 h-6 group-hover:text-primary-700'"
                    aria-hidden="true" />
                <span :class="['hidden 2xl:inline', props.variant !== 'boxed' && 'group-hover:text-primary-700']">
                    {{ $t('dutySchedules.scheduleRequests.pending.button') }}
                </span>
                <span v-if="(state.count?.total ?? 0) > 0" data-testid="schedule-pending-requests-count"
                    class="inline-flex items-center justify-center min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold px-1">
                    {{ state.count?.total }}
                </span>
            </button>
        </Tooltip>
        <ModulesUserDutySchedulePendingRequestsModalView :isModalOpen="state.isModalOpen" :count="state.count"
            @close="closeModal" @decided="onDecided" />
    </div>
</template>

<script setup lang="ts">
import { scheduleRequestService } from '@/components/api/user/ScheduleRequestService'
import { usePermissions } from '@/composables/usePermissions'
import { parsePendingCount, showPendingRequestsButton } from '@/composables/pendingShiftRequests'
import type { PendingCount } from '@/composables/pendingShiftRequests'

const props = defineProps({
    /** 'boxed' matches the week view's toolbar, 'link' the month and half-year views'. */
    variant: {
        type: String,
        required: false,
        default: 'link',
    },
})
const emit = defineEmits(['refreshDutySchedules'])

const { isAtLeast, can } = usePermissions()

const state = reactive({
    count: null as PendingCount | null,
    isModalOpen: false,
})

const isVisible = computed(() => showPendingRequestsButton({ isAdmin: isAtLeast('Admin'), can, count: state.count }))

async function fetchCount() {
    try {
        state.count = parsePendingCount(await scheduleRequestService.getPendingRequestsCount())
    } catch {
        // No count is no reason to break the toolbar: Admins and permission holders
        // keep the button, everyone else simply doesn't get it.
        state.count = state.count ?? parsePendingCount(null)
    }
}

function closeModal() {
    state.isModalOpen = false
    fetchCount()
}

function onDecided() {
    fetchCount()
    emit('refreshDutySchedules')
}

onMounted(fetchCount)
</script>
