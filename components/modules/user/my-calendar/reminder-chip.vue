<template>
    <!-- Roadmap #490: a reminder on its day. The box ticks it off for me (no
         "completed" email); the title opens the reminder. -->
    <div data-testid="calendar-reminder" :data-reminder="props.item.reminder_uuid" :data-due="props.item.due_date_time"
        class="flex min-w-0 items-center gap-x-1 rounded-md px-1 py-0.5 ring-1 ring-inset transition-colors"
        :class="[
            props.item.is_done
                ? 'bg-gray-50 text-gray-400 ring-gray-200'
                : (props.item.is_overdue ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-amber-50 text-amber-800 ring-amber-200'),
            props.compact ? 'text-[11px]' : 'text-xs',
        ]"
        @click.stop @dblclick.stop>
        <button v-if="props.item.can_toggle && actions" type="button" role="checkbox" data-testid="calendar-reminder-toggle"
            :aria-checked="props.item.is_done"
            :aria-label="props.item.is_done ? $t('calendar.reminders.markUndone') : $t('calendar.reminders.markDone')"
            :title="props.item.is_done ? $t('calendar.reminders.markUndone') : $t('calendar.reminders.markDone')"
            :disabled="actions.isBusy(props.item)"
            class="flex h-3.5 w-3.5 flex-none items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50"
            :class="props.item.is_done ? 'border-gray-400 bg-gray-400 text-white' : 'border-current bg-white hover:bg-white/60'"
            @click.stop="actions.toggle(props.item)">
            <Icon v-if="props.item.is_done" name="ph:check-bold" class="h-2.5 w-2.5" aria-hidden="true" />
        </button>
        <Icon v-else name="ph:bell-ringing" class="h-3 w-3 flex-none" aria-hidden="true" />
        <button type="button" data-testid="calendar-reminder-open"
            class="flex min-w-0 flex-1 items-center gap-x-1 text-left font-medium hover:underline focus-visible:outline-none"
            :title="tooltip"
            @click.stop="actions?.open(props.item)">
            <Icon v-if="props.item.can_toggle" name="ph:bell" class="h-3 w-3 flex-none opacity-70" aria-hidden="true" />
            <span class="flex-none tabular-nums opacity-80">{{ timeLabel }}</span>
            <span class="truncate" :class="props.item.is_done && 'line-through'">{{ props.item.title }}</span>
            <span v-if="props.showDate && (props.item.missed_count ?? 0) > 1" class="flex-none rounded bg-red-100 px-1 text-[10px] font-semibold"
                data-testid="calendar-reminder-missed">{{ $t('calendar.reminders.missedCount', { count: props.item.missed_count }) }}</span>
        </button>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { CALENDAR_REMINDER_ACTIONS, type CalendarReminder, type CalendarReminderActions } from '@/utils/calendarReminders'
import { formatDay } from '@/utils/reminderRepeat'

const props = defineProps<{
    item: CalendarReminder
    compact?: boolean
    // Overdue list: show the day in front of the time.
    showDate?: boolean
}>()

const { t } = useI18n()
const { repeatLabel } = useReminderRepeat()
const actions = inject<CalendarReminderActions | null>(CALENDAR_REMINDER_ACTIONS, null)

const timeLabel = computed(() => {
    const time = props.item.is_hourly ? repeatLabel(props.item) : props.item.time
    return props.showDate ? `${formatDay(props.item.date)} ${time}` : time
})

const tooltip = computed(() => [
    `${t('reminders.reminder')}: ${props.item.title}`,
    props.item.citizen?.name ? props.item.citizen.name : '',
    props.item.is_hourly ? t('calendar.reminders.hourlyHelp', { count: props.item.times_that_day }) : '',
    props.item.is_overdue ? t('calendar.reminders.overdue') : '',
].filter(Boolean).join(' · '))
</script>
