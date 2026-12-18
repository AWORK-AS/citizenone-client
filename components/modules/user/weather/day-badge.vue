<template>
    <!-- Roadmap #252: the forecast for one day. Renders nothing without a forecast. -->
    <span v-if="day" class="inline-flex items-center gap-x-1 whitespace-nowrap text-gray-500"
        :class="compact ? 'text-[11px]' : 'text-xs'" :title="label" :aria-label="label" data-testid="weather-day-badge"
        :data-date="day.date">
        <Icon :name="weatherIcon(day.symbol)" :class="compact ? 'h-3.5 w-3.5' : 'h-4 w-4'" class="flex-none text-sky-500" aria-hidden="true" />
        <span class="tabular-nums">
            <span class="font-semibold text-gray-700">{{ Math.round(day.max) }}°</span><span class="text-gray-400"> / {{ Math.round(day.min) }}°</span>
        </span>
    </span>
</template>

<script setup lang="ts">
import { computed, type PropType } from 'vue'
import { useI18n } from 'vue-i18n'
import { temperatureRange, weatherIcon, weatherKind, type DailyWeather } from '@/utils/weather'

const props = defineProps({
    day: { type: Object as PropType<DailyWeather | null | undefined>, default: null },
    compact: { type: Boolean, default: false },
})

const { t } = useI18n()

// "Regn, 7° / 2°, 3.5 mm nedbør, vind 6 m/s"
const label = computed(() => {
    const day = props.day
    if (!day) return ''
    const parts = [t(`weatherForecast.kind.${weatherKind(day.symbol)}`), temperatureRange(day)]
    if (day.precipitation_mm > 0) parts.push(t('weatherForecast.rain', { mm: day.precipitation_mm }))
    if (day.wind_max > 0) parts.push(t('weatherForecast.wind', { speed: day.wind_max }))
    return parts.join(', ')
})
</script>
