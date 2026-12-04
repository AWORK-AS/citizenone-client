<template>
    <!-- Roadmap #321: one pending request in pending-requests/modal-view.vue. Both tabs show the
         employee, the shift, a third column (the requested time or the colleague), the note,
         when it was sent, and approve / reject. -->
    <tr>
        <td>{{ props.row.employeeName || $t('dutySchedules.scheduleRequests.pending.unknownUser') }}</td>
        <td>
            <p>{{ props.row.shiftDate ? formatDateToReadable(props.row.shiftDate) : '' }}</p>
            <p class="text-xs text-gray-500">{{ [props.row.shiftName, props.row.shiftTime].filter(Boolean).join(', ') }}</p>
        </td>
        <td><slot /></td>
        <td class="whitespace-pre-line break-words">{{ props.row.note }}</td>
        <td>{{ props.row.sentAt ? formatDateTimeToReadable(props.row.sentAt) : '' }}</td>
        <td>
            <div class="flex items-end gap-2">
                <FormButton type="button" buttonStyle="success" @click="emit('approve', props.row.uuid)">
                    <Icon name="ph:check" class="size-4" />
                    {{ $t('dutySchedules.scheduleRequests.pending.approve') }}
                </FormButton>
                <FormButton type="button" buttonStyle="danger" @click="emit('reject', props.row.uuid)">
                    <Icon name="ph:x" class="size-4" />
                    {{ $t('dutySchedules.scheduleRequests.pending.reject') }}
                </FormButton>
            </div>
        </td>
    </tr>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import type { PendingChangeTimeRow, PendingSwapRow } from '@/composables/pendingShiftRequests'

const props = defineProps({
    row: {
        type: Object as PropType<PendingChangeTimeRow | PendingSwapRow>,
        required: true,
    },
})
const emit = defineEmits<{
    (event: 'approve', uuid: string): void
    (event: 'reject', uuid: string): void
}>()

const { formatDateToReadable, formatDateTimeToReadable } = useDatetimeFormatter()
</script>
