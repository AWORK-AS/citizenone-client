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
                @click="openModal">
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
import { useLatestRequest } from '@/composables/workingTimeCheckDebounce'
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

// Counts can be asked for in quick succession (mount, schedule reload, opening the
// window): only the latest answer is shown, so a slow old one can't bring a stale number back.
const latestCount = useLatestRequest()

async function fetchCount() {
    const isLatest = latestCount.start()
    try {
        const count = parsePendingCount(await scheduleRequestService.getPendingRequestsCount())
        if (isLatest()) state.count = count
    } catch {
        // No count is no reason to break the toolbar: Admins and permission holders
        // keep the button, everyone else simply doesn't get it.
        if (isLatest()) state.count = state.count ?? parsePendingCount(null)
    }
}

function openModal() {
    state.isModalOpen = true
    fetchCount()
}

function closeModal() {
    state.isModalOpen = false
    fetchCount()
}

// The view's schedule reload calls refreshCount (below), so the badge follows from that.
function onDecided() {
    emit('refreshDutySchedules')
}

onMounted(fetchCount)

// The views call this whenever they reload the schedule: a deleted, moved or edited
// shift, or a request decided in a red-dot window, can change what is pending.
defineExpose({ refreshCount: fetchCount })
</script>
