<template>
    <!-- Roadmap #252: the day's weather hour by hour (06-22), above the day view. -->
    <div v-if="hours.length" class="flex items-center gap-x-3 overflow-x-auto border-b border-gray-100 py-2"
        data-testid="weather-hourly-strip">
        <span class="flex-none text-xs font-medium text-gray-500">{{ $t('weatherForecast.hourlyTitle') }}</span>
        <div class="flex gap-x-1">
            <div v-for="hour in hours" :key="hour.time"
                class="flex w-11 flex-none flex-col items-center rounded-lg py-1 text-[11px] text-gray-500"
                :title="`${hour.time}: ${$t('weatherForecast.kind.' + weatherKind(hour.symbol))}, ${hour.temperature}°`">
                <span class="tabular-nums">{{ hour.time }}</span>
                <Icon :name="weatherIcon(hour.symbol)" class="my-0.5 h-4 w-4 text-sky-500" aria-hidden="true" />
                <span class="font-semibold tabular-nums text-gray-700">{{ hour.temperature }}°</span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { weatherIcon, weatherKind, type HourlyWeather } from '@/utils/weather'

defineProps({
    hours: { type: Array as PropType<HourlyWeather[]>, default: () => [] },
})
</script>
