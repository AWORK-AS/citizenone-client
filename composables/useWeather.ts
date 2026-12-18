import { computed, ref, watch, type Ref } from 'vue'
import { useUserStore } from '@/store/user'
import { weatherService } from '@/components/api/user/WeatherService'
import { forecastWindow, type DailyWeather, type HourlyWeather } from '@/utils/weather'

// Roadmap #252: the forecast beside each day in the calendar and the duty schedule.
// Off unless an admin turned it on in the company settings.

const CACHE_MS = 30 * 60 * 1000
const cache = new Map<string, { at: number; value: any }>()

async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
    const hit = cache.get(key)
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.value
    const value = await load()
    cache.set(key, { at: Date.now(), value })
    return value
}

/** Drops the cached forecasts, e.g. after the place was changed in the settings. */
export function clearWeatherCache(): void {
    cache.clear()
}

export function isWeatherOn(company: any): boolean {
    return company?.weather_enabled === true
}

export function useWeatherEnabled() {
    const userStore = useUserStore() as any
    return computed(() => isWeatherOn(userStore.getUser?.company))
}

export interface DailyWeatherQuery {
    start: string
    end: string
    /** undefined = the user's own department (calendar); '' = the company; a uuid = that department. */
    departmentUuid?: string
    /** False hides the weather (e.g. the read-only citizen/patient calendars). */
    active?: boolean
}

/** The daily forecast for the shown range, keyed by YYYY-MM-DD. Empty when off or not covered. */
export function useDailyWeather(query: () => DailyWeatherQuery) {
    const enabled = useWeatherEnabled()
    const byDate: Ref<Record<string, DailyWeather>> = ref({})
    let requestId = 0

    const load = async () => {
        const q = query()
        const window = q.active === false || !enabled.value ? null : forecastWindow(q.start, q.end)
        const id = ++requestId
        if (!window) {
            byDate.value = {}
            return
        }

        const params: { start_date: string; end_date: string; department_uuid?: string } = { start_date: window.start, end_date: window.end }
        if (q.departmentUuid !== undefined) params.department_uuid = q.departmentUuid

        try {
            const response = await cached(`daily:${JSON.stringify(params)}`, () => weatherService.daily(params))
            if (id !== requestId) return
            const data = response?.data
            byDate.value = data?.enabled && data.days && typeof data.days === 'object' ? { ...data.days } : {}
        } catch {
            // No forecast is not an error worth showing: the days just have no badge.
            if (id === requestId) byDate.value = {}
        }
    }

    watch(() => [JSON.stringify(query()), enabled.value], load, { immediate: true })

    return { byDate, reload: load }
}

/** The 06-22 hours for one day (the calendar's day view). Empty when off or not covered. */
export function useHourlyWeather(query: () => { date: string; active?: boolean }) {
    const enabled = useWeatherEnabled()
    const hours: Ref<HourlyWeather[]> = ref([])
    let requestId = 0

    const load = async () => {
        const q = query()
        const id = ++requestId
        if (q.active === false || !enabled.value || !forecastWindow(q.date, q.date)) {
            hours.value = []
            return
        }

        try {
            const response = await cached(`hourly:${q.date}`, () => weatherService.hourly({ date: q.date }))
            if (id !== requestId) return
            const data = response?.data
            hours.value = data?.enabled && Array.isArray(data.hours) ? data.hours : []
        } catch {
            if (id === requestId) hours.value = []
        }
    }

    watch(() => [JSON.stringify(query()), enabled.value], load, { immediate: true })

    return { hours }
}
