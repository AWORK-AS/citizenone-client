<template>
    <Modal size="sm" :show="isModalOpen" :title="title || $t('patient.appointments.appointment')"
        @close="$emit('close')">
        <template #modal-body>
            <div data-testid="portal-calendar-event">
                <p v-if="isCancelledEvent(event)" data-testid="portal-calendar-event-cancelled"
                    class="mb-3 inline-flex rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-700">
                    {{ $t('patient.appointments.cancelled') }}
                </p>
                <dl class="space-y-3 text-sm" v-if="event">
                    <div class="flex gap-4">
                        <dt class="w-32 shrink-0 italic text-gray-400">{{ $t('patient.appointments.what') }}</dt>
                        <dd class="font-semibold text-gray-900">
                            {{ event.title ?? $t('patient.appointments.appointment') }}
                        </dd>
                    </div>
                    <div class="flex gap-4">
                        <dt class="w-32 shrink-0 italic text-gray-400">{{ $t('patient.appointments.when') }}</dt>
                        <dd class="text-gray-900">
                            {{ formatDateTime(event.date_time_start) }}<template v-if="event.date_time_end"> - {{
                                formatTime(event.date_time_end) }}</template>
                        </dd>
                    </div>
                    <div class="flex gap-4" v-if="event.unit?.name">
                        <dt class="w-32 shrink-0 italic text-gray-400">{{ $t('patient.appointments.where') }}</dt>
                        <dd class="text-gray-900">{{ event.unit.name }}</dd>
                    </div>
                    <div class="flex gap-4" v-if="event.user?.firstname">
                        <dt class="w-32 shrink-0 italic text-gray-400">{{ $t('patient.appointments.who') }}</dt>
                        <dd class="text-gray-900">{{ event.user.firstname }} {{ event.user.lastname }}</dd>
                    </div>
                    <div class="flex gap-4" v-if="meetingLink(event)">
                        <dt class="w-32 shrink-0 italic text-gray-400">{{ $t('patient.appointments.online') }}</dt>
                        <dd>
                            <a :href="meetingLink(event) ?? undefined" target="_blank" rel="noopener"
                                class="text-primary underline">
                                {{ $t('patient.appointments.joinOnline') }}
                            </a>
                        </dd>
                    </div>
                </dl>
                <p class="text-sm text-gray-500 mt-4 whitespace-pre-line" v-if="showDescription && event?.description">
                    {{ event.description }}
                </p>
            </div>
        </template>
    </Modal>
</template>

<script setup lang="ts">
/**
 * Roadmap #379: one appointment in the read-only portal calendar. Patients
 * also see the description; citizens never get it from the server.
 */
import moment from 'moment'
import { isCancelledEvent, meetingLink } from '@/utils/portalCalendar'

const { formatLocalized } = useDatetimeFormatter()

defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    event: {
        type: Object as any,
        default: null,
    },
    title: {
        type: String,
        default: '',
    },
    showDescription: {
        type: Boolean,
        default: false,
    },
})
defineEmits(['close'])

function formatDateTime(value: any) {
    return value ? formatLocalized(moment(value), 'dddd D. MMMM YYYY, HH:mm') : '-'
}

function formatTime(value: any) {
    return value ? moment(value).format('HH:mm') : ''
}
</script>
