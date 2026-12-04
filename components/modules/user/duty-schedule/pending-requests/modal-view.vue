<template>
    <div>
        <!-- Roadmap #321: modelled on leave-requests/modal-view.vue. The backend lists only
             the requests the viewer may decide, soonest shift first. -->
        <Modal size="4xl" :title="$t('dutySchedules.scheduleRequests.pending.title')" :show="props.isModalOpen"
            @close="emit('close')">
            <template #modal-body>
                <div class="space-y-5">
                    <TabsLocal v-model="state.tab" :tabs="tabs" />
                    <Alert type="danger" :text="state?.error?.message"
                        v-if="state.error?.message && state.error.message.length > 0" />

                    <div class="table-responsive" v-if="state.tab === 'changeTime'">
                        <Table :columnHeaders="changeTimeHeaders" :data="state.changeTime" :isLoading="state.isTableLoading"
                            :emptyMessage="$t('dutySchedules.scheduleRequests.pending.emptyChangeTime')">
                            <template #body v-if="!state.isTableLoading && changeTimeRows.length > 0">
                                <tr v-for="row in changeTimeRows" :key="row.uuid" data-testid="pending-change-time-row">
                                    <td>{{ row.employeeName || $t('dutySchedules.scheduleRequests.pending.unknownUser') }}</td>
                                    <td>
                                        <p>{{ row.shiftDate ? formatDateToReadable(row.shiftDate) : '' }}</p>
                                        <p class="text-xs text-gray-500">{{ [row.shiftName, row.shiftTime].filter(Boolean).join(', ') }}</p>
                                    </td>
                                    <td>{{ row.requestedTime }}</td>
                                    <td class="whitespace-pre-line break-words">{{ row.note }}</td>
                                    <td>{{ row.sentAt ? formatDateTimeToReadable(row.sentAt) : '' }}</td>
                                    <td>
                                        <div class="flex items-end gap-2">
                                            <FormButton type="button" buttonStyle="success" @click="confirm('approve', row.uuid)">
                                                <Icon name="ph:check" class="size-4" />
                                                {{ $t('dutySchedules.scheduleRequests.pending.approve') }}
                                            </FormButton>
                                            <FormButton type="button" buttonStyle="danger" @click="confirm('reject', row.uuid)">
                                                <Icon name="ph:x" class="size-4" />
                                                {{ $t('dutySchedules.scheduleRequests.pending.reject') }}
                                            </FormButton>
                                        </div>
                                    </td>
                                </tr>
                            </template>
                        </Table>
                        <Pagination :data="state.changeTime" @previous="changePage(-1)" @next="changePage(1)" />
                    </div>

                    <div class="table-responsive" v-else>
                        <Table :columnHeaders="swapHeaders" :data="state.swap" :isLoading="state.isTableLoading"
                            :emptyMessage="$t('dutySchedules.scheduleRequests.pending.emptySwap')">
                            <template #body v-if="!state.isTableLoading && swapRows.length > 0">
                                <tr v-for="row in swapRows" :key="row.uuid" data-testid="pending-swap-row">
                                    <td>{{ row.employeeName || $t('dutySchedules.scheduleRequests.pending.unknownUser') }}</td>
                                    <td>
                                        <p>{{ row.shiftDate ? formatDateToReadable(row.shiftDate) : '' }}</p>
                                        <p class="text-xs text-gray-500">{{ [row.shiftName, row.shiftTime].filter(Boolean).join(', ') }}</p>
                                    </td>
                                    <td>{{ row.colleagueName || $t('dutySchedules.scheduleRequests.pending.unknownUser') }}</td>
                                    <td class="whitespace-pre-line break-words">{{ row.note }}</td>
                                    <td>{{ row.sentAt ? formatDateTimeToReadable(row.sentAt) : '' }}</td>
                                    <td>
                                        <div class="flex items-end gap-2">
                                            <FormButton type="button" buttonStyle="success" @click="confirm('approve', row.uuid)">
                                                <Icon name="ph:check" class="size-4" />
                                                {{ $t('dutySchedules.scheduleRequests.pending.approve') }}
                                            </FormButton>
                                            <FormButton type="button" buttonStyle="danger" @click="confirm('reject', row.uuid)">
                                                <Icon name="ph:x" class="size-4" />
                                                {{ $t('dutySchedules.scheduleRequests.pending.reject') }}
                                            </FormButton>
                                        </div>
                                    </td>
                                </tr>
                            </template>
                        </Table>
                        <Pagination :data="state.swap" @previous="changePage(-1)" @next="changePage(1)" />
                    </div>
                </div>
                <DialogConfirmation :isModalOpen="state.pending.action !== null" :message="confirmMessage"
                    @close="state.pending.action = null" @confirm="decide" />
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { useAlert } from '@/composables/alert'
import { scheduleRequestService } from '@/components/api/user/ScheduleRequestService'
import { shiftSwapRequestService } from '@/components/api/user/ShiftSwapRequestService'
import { mapPendingChangeTimeRequest, mapPendingSwapRequest } from '@/composables/pendingShiftRequests'
import type { PendingCount } from '@/composables/pendingShiftRequests'
import type { Error } from '@/types'

type Tab = 'changeTime' | 'swap'
type Action = 'approve' | 'reject'

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    /** From the toolbar button; null until it has loaded. */
    count: {
        type: Object as PropType<PendingCount | null>,
        required: false,
        default: null,
    },
})
const emit = defineEmits(['close', 'decided'])

const { t, locale } = useI18n()
const { formatDateToReadable, formatDateTimeToReadable } = useDatetimeFormatter()
const { successAlert } = useAlert()

const headers = (third: string) => [
    { name: 'dutySchedules.scheduleRequests.pending.employee', isTranslateName: true },
    { name: 'dutySchedules.scheduleRequests.pending.shift', isTranslateName: true },
    { name: third, isTranslateName: true },
    { name: 'dutySchedules.scheduleRequests.pending.note', isTranslateName: true },
    { name: 'dutySchedules.scheduleRequests.pending.sentAt', isTranslateName: true },
    { name: '' },
]
const changeTimeHeaders = headers('dutySchedules.scheduleRequests.pending.requestedTime')
const swapHeaders = headers('dutySchedules.scheduleRequests.pending.colleague')

const state = reactive({
    tab: 'changeTime' as Tab,
    page: { changeTime: 1, swap: 1 } as Record<Tab, number>,
    changeTime: {} as any,
    swap: {} as any,
    error: {} as Error,
    isTableLoading: false,
    pending: { action: null as Action | null, uuid: '' },
})

const changeTimeRows = computed(() => (state.changeTime?.data ?? []).map((row: any) => mapPendingChangeTimeRequest(row, locale.value)))
const swapRows = computed(() => (state.swap?.data ?? []).map((row: any) => mapPendingSwapRequest(row, locale.value)))

// The tab counts are the lists' own totals once loaded, else the toolbar's count.
const tabCount = (tab: Tab) => {
    const total = state[tab]?.meta?.total
    if (typeof total === 'number') return total
    return (tab === 'changeTime' ? props.count?.changeTime : props.count?.swap) ?? 0
}
const tabs = computed(() => [
    { key: 'changeTime', label: t('dutySchedules.scheduleRequests.pending.changeTimeTab'), icon: 'ph:clock', count: tabCount('changeTime') },
    { key: 'swap', label: t('dutySchedules.scheduleRequests.pending.swapTab'), icon: 'ph:swap', count: tabCount('swap') },
])

const confirmMessage = computed(() => {
    const key = `${state.pending.action ?? 'approve'}${state.tab === 'changeTime' ? 'ChangeTime' : 'Swap'}Confirm`
    return `${t(`dutySchedules.scheduleRequests.pending.${key}`)}.`
})

watch(() => props.isModalOpen, (isOpen: boolean) => {
    if (!isOpen) return
    state.error = {}
    state.page = { changeTime: 1, swap: 1 }
    state.changeTime = {}
    state.swap = {}
    // Open on the tab that has something waiting; a tab change fetches through the watcher below.
    const tab: Tab = props.count && props.count.changeTime === 0 && props.count.swap > 0 ? 'swap' : 'changeTime'
    if (state.tab !== tab) state.tab = tab
    else fetchList()
})

watch(() => state.tab, () => {
    state.error = {}
    if (props.isModalOpen) fetchList()
})

async function fetchList() {
    const tab = state.tab
    state.isTableLoading = true
    try {
        const params = { page: state.page[tab] }
        const response = tab === 'changeTime'
            ? await scheduleRequestService.getPendingScheduleRequests(params)
            : await shiftSwapRequestService.getPendingScheduleSwapRequests(params)
        state[tab] = response ?? {}
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function changePage(step: number) {
    state.page[state.tab] = Math.max(1, state.page[state.tab] + step)
    fetchList()
}

function confirm(action: Action, uuid: string) {
    state.pending.uuid = uuid
    state.pending.action = action
}

async function decide() {
    const action = state.pending.action
    const uuid = state.pending.uuid
    if (!action || !uuid) return

    state.error = {}
    state.isTableLoading = true
    try {
        if (state.tab === 'changeTime') {
            if (action === 'approve') await scheduleRequestService.approveScheduleRequest(uuid)
            else await scheduleRequestService.rejectScheduleRequest(uuid)
        } else {
            if (action === 'approve') await shiftSwapRequestService.approveScheduleSwapRequest(uuid)
            else await shiftSwapRequestService.rejectScheduleSwapRequest(uuid)
        }
        successAlert(`${t('alert.success')}!`, `${t(`dutySchedules.scheduleRequests.pending.${action === 'approve' ? 'approved' : 'rejected'}`)}.`)
        // The decided row is gone: step back a page if it was the last one on this page.
        if (state[state.tab]?.data?.length === 1 && state.page[state.tab] > 1) state.page[state.tab]--
        emit('decided')
    } catch (error: any) {
        state.error = error
    }
    state.pending.action = null
    state.isTableLoading = false
    fetchList()
}
</script>
