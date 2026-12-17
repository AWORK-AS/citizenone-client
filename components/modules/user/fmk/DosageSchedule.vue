<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { FmkDosagePeriod, FmkScheduleDose } from '@/types/fmk'
import { fmkAmount, fmkScheduleTable } from '@/utils/fmk'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'

/**
 * GK 5.2.1/5.2.2: a dosage period as a table, one row per day and one column
 * per time, and whether it repeats. Doses given when needed are marked, and
 * doses for any day have a row of their own. hideRepeats: vitamin K antagonists
 * have their own rule for when to say it.
 */
const props = defineProps<{ period: FmkDosagePeriod, singular?: string | null, plural?: string | null, hideRepeats?: boolean }>()

const { t, locale } = useI18n()
const { formatDateToReadable } = useDatetimeFormatter()
const table = computed(() => fmkScheduleTable(props.period))

const FIXED_TIMES = ['morning', 'noon', 'evening', 'night']
const timeLabel = (time: string | null) => (time === null ? t('fmk.schedule.noTime') : FIXED_TIMES.includes(time) ? t(`fmk.schedule.times.${time}`) : time.slice(0, 5))

function rowLabel(row: { day: number | null, date: string | null }): string {
    if (row.day === null) return t('fmk.schedule.anyDay')
    if (props.period.iteration_days === 1) return t('fmk.schedule.daily')
    if (props.period.iteration_days === 7 && row.date) return t(`calendar.days.${formatWeekday(row.date)}`)
    if (!props.period.iteration_days && row.date) return formatDateToReadable(row.date)
    return t('fmk.schedule.day', { number: row.day })
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const formatWeekday = (date: string) => WEEKDAYS[new Date(`${date}T12:00:00`).getDay()]

function doseText(dose: FmkScheduleDose): string {
    const range = dose.quantity !== null ? fmkAmount(dose.quantity, locale.value) : `${fmkAmount(dose.min, locale.value)}-${fmkAmount(dose.max, locale.value)}`
    const unit = Number(dose.quantity ?? dose.max) > 1 ? props.plural : (props.singular ?? props.plural)
    return [range, unit, dose.as_needed ? t('fmk.schedule.asNeeded') : ''].filter(Boolean).join(' ')
}

const repeats = computed(() => {
    const n = props.period.iteration_days
    if (!n) return props.period.end ? t('fmk.schedule.notRepeatedUntil', { date: formatDateToReadable(props.period.end) }) : t('fmk.schedule.notRepeated')
    return n === 1 ? t('fmk.schedule.repeatsDaily') : n === 7 ? t('fmk.schedule.repeatsWeekly') : t('fmk.schedule.repeatsEvery', { count: n })
})
</script>

<template>
    <div v-if="table.rows.length" class="mt-1.5">
        <div class="overflow-x-auto rounded-lg border border-[#e2e8f0]">
            <table class="w-full text-left text-xs">
                <caption class="sr-only">{{ $t('fmk.schedule.caption') }}</caption>
                <thead class="bg-[#f8fafc] text-[#64748b]">
                    <tr>
                        <th scope="col" class="px-3 py-1.5 font-semibold">{{ $t('fmk.schedule.dayColumn') }}</th>
                        <th v-for="time in table.times" :key="time ?? ''" scope="col" class="px-3 py-1.5 font-semibold">{{ timeLabel(time) }}</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-[#f1f5f9] text-[#1a2332]">
                    <tr v-for="row in table.rows" :key="row.day ?? 'any'">
                        <th scope="row" class="whitespace-nowrap px-3 py-1.5 font-semibold">{{ rowLabel(row) }}</th>
                        <td v-for="(doses, i) in row.cells" :key="i" class="px-3 py-1.5 align-top">
                            <template v-if="doses.length"><span v-for="(dose, j) in doses" :key="j" class="block">{{ doseText(dose) }}</span></template>
                            <span v-else class="text-[#94a3b8]">–</span>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
        <p v-if="!hideRepeats" class="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#1b6d8a]">
            <Icon :name="period.iteration_days ? 'ph:repeat' : 'ph:arrow-line-right'" class="size-3.5" aria-hidden="true" />
            {{ repeats }}
        </p>
    </div>
</template>
