<template>
    <div class="mt-2 space-y-5" data-testid="portal-calendar">
        <Alert type="danger" :text="state.error?.message"
            v-if="state.error?.message && state.error.message.length > 0" />

        <div class="inline-flex items-center gap-x-0.5 rounded-lg bg-gray-100 p-0.5">
            <button type="button" v-for="opt in viewOptions" :key="opt.value" @click="selectView(opt.value)"
                :data-testid="`portal-calendar-view-${opt.value}`"
                :class="[
                    state.calendarView === opt.value
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-500 hover:text-gray-800',
                    'rounded-md px-4 py-1.5 text-xs font-semibold transition active:scale-95'
                ]">
                {{ $t(opt.label) }}
            </button>
        </div>

        <LoadingSpinner :isActive="state.isLoading">
            <ModulesUserMyCalendarDefaultView :myCalendarEvents="state.myCalendarEvents" :readOnly="true"
                @changeMonthYear="changeMonthYear" @viewEvent="openEventDetail"
                v-if="state.calendarView === 'default'" />
            <ModulesUserMyCalendarWeekView :myCalendarEvents="state.myCalendarEvents" :readOnly="true"
                @changeDatePerWeek="changeDatePerWeek" @viewEvent="openEventDetail"
                v-if="state.calendarView === 'week'" />
            <ModulesUserMyCalendarMonthView :myCalendarEvents="state.myCalendarEvents" :readOnly="true"
                @changeMonthYear="changeMonthYear" @viewEvent="openEventDetail"
                v-if="state.calendarView === 'month'" />
        </LoadingSpinner>

        <ModulesPortalCalendarEventDetailModal :isModalOpen="state.modal.isDetailOpen" :event="state.selectedEvent"
            :title="detailTitle" :showDescription="showDescription" @close="state.modal.isDetailOpen = false" />
    </div>
</template>

<script setup lang="ts">
/**
 * Roadmap #379: the read-only calendar shared by the patient portal and the
 * citizen portal (Citizen Access). The staff calendar views in read-only
 * mode, fed by the portal's own events endpoint.
 */
import { rangeForMonth, rangeForView } from '@/utils/portalCalendar'
import type { Error } from '@/types'

const props = defineProps({
    // (params: { start_date, end_date }) => Promise<{ data, holidays }>
    loadEvents: {
        type: Function,
        required: true,
    },
    detailTitle: {
        type: String,
        default: '',
    },
    showDescription: {
        type: Boolean,
        default: false,
    },
})

const state = reactive({
    error: {} as Error,
    isLoading: false,
    calendarView: 'default',
    selectedDate: rangeForView('default'),
    myCalendarEvents: { data: [], holidays: [] } as any,
    modal: { isDetailOpen: false },
    selectedEvent: null as any,
})

const viewOptions = [
    { value: 'default', label: 'calendar.view.day' },
    { value: 'week', label: 'calendar.view.week' },
    { value: 'month', label: 'calendar.view.month' },
]

onMounted(() => {
    fetchEvents()
})

function selectView(viewStyle: string) {
    if (state.calendarView === viewStyle) return
    state.calendarView = viewStyle
    state.selectedDate = rangeForView(viewStyle)
    fetchEvents()
}

function changeMonthYear(year: any, month: any) {
    state.selectedDate = rangeForMonth(Number(year), Number(month))
    fetchEvents()
}

function changeDatePerWeek(dates: [string, string]) {
    state.selectedDate = { start_date: dates[0], end_date: dates[1] }
    fetchEvents()
}

function openEventDetail(event: any) {
    state.selectedEvent = event
    state.modal.isDetailOpen = true
}

// A slow answer for a range the user already left must not overwrite the
// one they are looking at.
let requestId = 0

async function fetchEvents() {
    const id = ++requestId
    state.error = {}
    state.isLoading = true
    try {
        const response: any = await props.loadEvents({ ...state.selectedDate })
        if (id !== requestId) return
        state.myCalendarEvents = {
            data: response?.data ?? [],
            holidays: response?.holidays ?? [],
        }
    } catch (error: any) {
        if (id !== requestId) return
        state.error = error
    }
    state.isLoading = false
}
</script>
