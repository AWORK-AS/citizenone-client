<template>
    <!-- What the time went to, and registered hours against the duty schedule,
         for the period at the top. The list's filters do not apply here. -->
    <section v-if="state.error?.message || types.length || employees.length" class="mt-4 rounded-xl ring-1 ring-gray-200 p-4"
        aria-labelledby="hours-overview-heading">
        <div class="flex flex-wrap items-baseline gap-x-2">
            <h3 id="hours-overview-heading" class="font-semibold text-gray-900">
                {{ $t('citizens.interventionHours.overview.title') }}
            </h3>
            <span class="text-xs text-gray-500 tabular-nums">
                {{ formatDateToReadable(props.dateStart) }} - {{ formatDateToReadable(props.dateEnd) }}
            </span>
        </div>
        <Alert v-if="state.error?.message" type="danger" class="mt-2" :text="state.error.message" />

        <div class="mt-3 grid grid-cols-1 gap-6" :class="types.length && employees.length && 'lg:grid-cols-2'">
            <div v-if="types.length">
                <h4 class="text-xs font-medium text-gray-500">
                    {{ $t('citizens.interventionHours.overview.byType', { hours: hours(state.data.registered_hours) }) }}
                </h4>
                <ul class="mt-2 space-y-2.5">
                    <li v-for="type in types" :key="type.key" class="text-sm">
                        <div class="flex items-baseline justify-between gap-3">
                            <span class="min-w-0 break-words text-gray-800">{{ type.label }}</span>
                            <span class="shrink-0 text-gray-600 tabular-nums">
                                {{ hours(type.hours) }} t · <span class="font-medium text-gray-900">{{ type.percent }} %</span>
                            </span>
                        </div>
                        <div class="mt-1 h-2" aria-hidden="true">
                            <div class="h-2 rounded-r bg-primary" :style="{ width: `${type.width}%` }" />
                        </div>
                    </li>
                </ul>
            </div>

            <div v-if="employees.length" class="min-w-0">
                <h4 class="text-xs font-medium text-gray-500">
                    {{ $t('citizens.interventionHours.overview.againstSchedule') }}
                </h4>
                <div class="mt-1 overflow-x-auto">
                    <table class="min-w-full text-sm">
                        <thead>
                            <tr class="text-left text-xs text-gray-500">
                                <th scope="col" class="py-2 pr-3 font-medium">{{ $t('citizens.interventionHours.distribution.employee') }}</th>
                                <th scope="col" class="hidden py-2 pr-3 text-right font-medium sm:table-cell">{{ $t('citizens.interventionHours.overview.planned') }}</th>
                                <th scope="col" class="hidden py-2 pr-3 text-right font-medium sm:table-cell">{{ $t('citizens.interventionHours.overview.registered') }}</th>
                                <th scope="col" class="py-2 text-right font-medium">{{ $t('citizens.interventionHours.overview.difference') }}</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            <tr v-for="person in employees" :key="person.uuid">
                                <td class="py-2 pr-3 text-gray-800">
                                    {{ person.name }}
                                    <!-- On a phone the two figures go here, so the difference stays in view. -->
                                    <span class="block text-xs text-gray-500 tabular-nums sm:hidden">
                                        {{ $t('citizens.interventionHours.overview.planned') }} {{ hours(person.planned_hours) }} ·
                                        {{ $t('citizens.interventionHours.overview.registered') }} {{ hours(person.registered_hours) }}
                                    </span>
                                </td>
                                <td class="hidden py-2 pr-3 text-right tabular-nums sm:table-cell">{{ hours(person.planned_hours) }}</td>
                                <td class="hidden py-2 pr-3 text-right tabular-nums sm:table-cell">{{ hours(person.registered_hours) }}</td>
                                <td class="py-2 text-right tabular-nums"
                                    :class="person.difference ? 'font-medium text-gray-900' : 'text-gray-500'">
                                    {{ person.difference > 0 ? '+' : '' }}{{ hours(person.difference) }}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p class="mt-2 text-xs text-gray-500">{{ $t('citizens.interventionHours.overview.hint') }}</p>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import { interventionHoursService } from '@/components/api/user/InterventionHoursService'
import { hoursShares, type HoursByType } from '@/composables/careHoursOverview'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { useNumberFormatter } from '@/composables/numberFormatter'
import { useI18n } from 'vue-i18n'
import type { Error } from '@/types'

const props = defineProps<{ citizenUuid: string, dateStart: string, dateEnd: string }>()

const { t, locale } = useI18n()
const { formatDateToReadable } = useDatetimeFormatter()
const { formatNumber } = useNumberFormatter()

const state = reactive({
    data: { registered_hours: 0, hours_by_type: [] as HoursByType[], employees: null as any[] | null },
    error: {} as Error,
})

const types = computed(() => hoursShares(
    state.data.hours_by_type,
    t('citizens.interventionHours.overview.withoutType'),
    t('citizens.interventionHours.table.transport'),
))
// Null when this person may not compare colleagues; the server decides.
const employees = computed(() => state.data.employees ?? [])

function hours(value: number) {
    return formatNumber(locale.value, value)
}

// Only the newest answer counts when the period is changed quickly.
let latest = 0
async function load() {
    const mine = ++latest
    try {
        const response = await interventionHoursService.getOverview(props.citizenUuid, { date_start: props.dateStart, date_end: props.dateEnd })
        if (mine !== latest) return
        state.error = {}
        if (response?.data) state.data = response.data
    } catch (error: any) {
        if (mine === latest) state.error = error
    }
}

watch(() => [props.citizenUuid, props.dateStart, props.dateEnd], load, { immediate: true })
defineExpose({ load })
</script>
