<template>
    <!-- Roadmap #626: one clear status badge for a treatment: active, overdue or completed. -->
    <span :data-state="state" :class="[
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        styles[state].className,
    ]">
        <Icon :name="styles[state].icon" class="size-3.5" aria-hidden="true" />
        {{ $t(`citizens.treatments.status.${state}`) }}
        <template v-if="state === 'completed' && props.treatment?.date_completed">
            · {{ formatDateToReadable(props.treatment.date_completed) }}
        </template>
        <template v-else-if="state === 'overdue' && props.treatment?.completion_date">
            · {{ formatDateToReadable(props.treatment.completion_date) }}
        </template>
    </span>
</template>

<script setup lang="ts">
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { treatmentState } from '@/composables/treatmentStatus'

const props = defineProps({
    treatment: {
        type: Object,
        required: true,
    },
})

const { formatDateToReadable } = useDatetimeFormatter()

const state = computed(() => treatmentState(props.treatment))

const styles = {
    active: { className: 'bg-green-100 text-green-700', icon: 'ph:circle-dashed' },
    overdue: { className: 'bg-red-100 text-red-700', icon: 'ph:warning-circle-fill' },
    completed: { className: 'bg-gray-200 text-gray-600', icon: 'ph:check-circle-fill' },
} as const
</script>
