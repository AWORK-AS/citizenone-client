// Roadmap #252: the forecast beside each day in the calendar and the duty schedule.
// Also used by the info screen (weatherIcon), so it has no Nuxt imports.

export interface DailyWeather {
    date: string
    symbol: string | null
    max: number
    min: number
    precipitation_mm: number
    wind_max: number
}

export interface HourlyWeather {
    time: string
    temperature: number
    symbol: string | null
}

export type WeatherKind = 'thunder' | 'snow' | 'sleet' | 'rain' | 'fog' | 'cloudy' | 'partlycloudy' | 'clear' | 'unknown'

/** How many days ahead the forecast is asked for (MET covers about 9-10). */
export const WEATHER_DAYS_AHEAD = 10

/** MET Norway symbol codes (e.g. "partlycloudy_day") to a plain kind. */
export function weatherKind(symbol: string | null | undefined): WeatherKind {
    if (!symbol) return 'unknown'
    const base = symbol.replace(/_(day|night|polartwilight)$/, '')
    if (base.includes('thunder')) return 'thunder'
    if (base.includes('snow')) return 'snow'
    if (base.includes('sleet')) return 'sleet'
    if (base.includes('rain')) return 'rain'
    if (base === 'fog') return 'fog'
    if (base === 'cloudy') return 'cloudy'
    if (base === 'partlycloudy' || base === 'fair') return 'partlycloudy'
    if (base === 'clearsky') return 'clear'
    return 'cloudy'
}

/** MET Norway symbol codes (e.g. "partlycloudy_day") to Phosphor icons. */
export function weatherIcon(symbol: string | null | undefined): string {
    if (!symbol) return 'ph:thermometer-simple'
    const night = symbol.endsWith('_night') || symbol.endsWith('_polartwilight')
    switch (weatherKind(symbol)) {
        case 'thunder': return 'ph:cloud-lightning'
        case 'snow': return 'ph:snowflake'
        case 'sleet': return 'ph:cloud-snow'
        case 'rain': return 'ph:cloud-rain'
        case 'fog': return 'ph:cloud-fog'
        case 'partlycloudy': return night ? 'ph:cloud-moon' : 'ph:cloud-sun'
        case 'clear': return night ? 'ph:moon-stars' : 'ph:sun'
        default: return 'ph:cloud'
    }
}

/** "7° / 2°" */
export function temperatureRange(day: Pick<DailyWeather, 'max' | 'min'>): string {
    return `${Math.round(day.max)}° / ${Math.round(day.min)}°`
}

/** YYYY-MM-DD in local time. */
export function weatherIsoDate(date: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function addDays(date: string, days: number): string {
    const [y, m, d] = date.split('-').map(Number)
    return weatherIsoDate(new Date(y, m - 1, d + days))
}

/**
 * The part of a shown range the forecast can cover: today up to WEATHER_DAYS_AHEAD days on.
 * Null when the range is wholly in the past or too far ahead, so nothing is asked for.
 */
export function forecastWindow(start: string, end: string, today: string = weatherIsoDate(new Date())): { start: string; end: string } | null {
    if (!start || !end || end < start) return null
    const last = addDays(today, WEATHER_DAYS_AHEAD - 1)
    const from = start < today ? today : start
    const to = end > last ? last : end
    return from <= to ? { start: from, end: to } : null
}

/**
 * Which department the duty schedule asks for: its uuid when exactly one is chosen
 * in the filter, otherwise '' (= the company's place).
 */
export function dutyWeatherDepartment(departmentUuids: unknown): string {
    return Array.isArray(departmentUuids) && departmentUuids.length === 1 && departmentUuids[0]
        ? String(departmentUuids[0])
        : ''
}

/**
 * The place fields to save for a company or a department: a place only counts with a
 * point picked from the address list, otherwise all three are cleared.
 */
export function weatherPlaceParams(form: { weather_place?: string | null; weather_latitude?: number | string | null; weather_longitude?: number | string | null }) {
    const toNumber = (value: unknown) => (value === null || value === undefined || value === '' ? NaN : Number(value))
    const lat = toNumber(form.weather_latitude)
    const lng = toNumber(form.weather_longitude)
    const hasPoint = Number.isFinite(lat) && Number.isFinite(lng)
    const place = (form.weather_place ?? '').trim()
    return hasPoint && place
        ? { weather_place: place, weather_latitude: lat, weather_longitude: lng }
        : { weather_place: null, weather_latitude: null, weather_longitude: null }
}
