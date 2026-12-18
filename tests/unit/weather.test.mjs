/**
 * Unit tests for utils/weather.ts (Roadmap #252): the forecast beside each day in the
 * calendar and the duty schedule.
 *
 *   node --test tests/unit/weather.test.mjs
 */
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
    weatherKind, weatherIcon, temperatureRange, forecastWindow, dutyWeatherDepartment,
    weatherPlaceParams, weatherIsoDate, WEATHER_DAYS_AHEAD,
} from '../../utils/weather.ts'

describe('weatherKind', () => {
    test('maps MET symbols to plain kinds', () => {
        assert.equal(weatherKind('heavyrainandthunder'), 'thunder')
        assert.equal(weatherKind('lightsnowshowers_day'), 'snow')
        assert.equal(weatherKind('sleet'), 'sleet')
        assert.equal(weatherKind('rainshowers_night'), 'rain')
        assert.equal(weatherKind('fog'), 'fog')
        assert.equal(weatherKind('cloudy'), 'cloudy')
        assert.equal(weatherKind('fair_day'), 'partlycloudy')
        assert.equal(weatherKind('partlycloudy_polartwilight'), 'partlycloudy')
        assert.equal(weatherKind('clearsky_day'), 'clear')
    })

    test('no symbol is unknown', () => {
        assert.equal(weatherKind(null), 'unknown')
        assert.equal(weatherKind(''), 'unknown')
    })
})

describe('weatherIcon', () => {
    test('keeps the info screen icons, day and night', () => {
        assert.equal(weatherIcon('clearsky_day'), 'ph:sun')
        assert.equal(weatherIcon('clearsky_night'), 'ph:moon-stars')
        assert.equal(weatherIcon('fair_night'), 'ph:cloud-moon')
        assert.equal(weatherIcon('partlycloudy_day'), 'ph:cloud-sun')
        assert.equal(weatherIcon('rain'), 'ph:cloud-rain')
        assert.equal(weatherIcon('snowandthunder'), 'ph:cloud-lightning')
        assert.equal(weatherIcon('sleetshowers_day'), 'ph:cloud-snow')
        assert.equal(weatherIcon('heavysnow'), 'ph:snowflake')
        assert.equal(weatherIcon('fog'), 'ph:cloud-fog')
        assert.equal(weatherIcon('cloudy'), 'ph:cloud')
        assert.equal(weatherIcon(undefined), 'ph:thermometer-simple')
    })
})

test('temperatureRange rounds max and min', () => {
    assert.equal(temperatureRange({ max: 7.4, min: -2.6 }), '7° / -3°')
})

describe('forecastWindow', () => {
    const today = '2026-12-18'

    test('a week that holds today starts today', () => {
        assert.deepEqual(forecastWindow('2026-12-14', '2026-12-20', today), { start: '2026-12-18', end: '2026-12-20' })
    })

    test('a month is cut to the days the forecast covers', () => {
        assert.equal(WEATHER_DAYS_AHEAD, 10)
        assert.deepEqual(forecastWindow('2026-12-01', '2026-12-31', today), { start: '2026-12-18', end: '2026-12-27' })
    })

    test('a month view across the new year', () => {
        assert.deepEqual(forecastWindow('2026-12-28', '2027-02-07', '2026-12-30'), { start: '2026-12-30', end: '2027-01-08' })
    })

    test('past or far-off ranges ask for nothing', () => {
        assert.equal(forecastWindow('2026-12-07', '2026-12-13', today), null)
        assert.equal(forecastWindow('2026-12-28', '2027-01-03', today), null)
        assert.equal(forecastWindow('', '', today), null)
        assert.equal(forecastWindow('2026-12-20', '2026-12-19', today), null)
    })

    test('defaults to the local today', () => {
        const now = weatherIsoDate(new Date())
        assert.deepEqual(forecastWindow(now, now), { start: now, end: now })
    })
})

describe('dutyWeatherDepartment', () => {
    test('one department chosen uses it', () => {
        assert.equal(dutyWeatherDepartment(['8f6c0a7e-1111-4f00-9000-000000000001']), '8f6c0a7e-1111-4f00-9000-000000000001')
    })

    test('none or several uses the company', () => {
        assert.equal(dutyWeatherDepartment([]), '')
        assert.equal(dutyWeatherDepartment(['a', 'b']), '')
        assert.equal(dutyWeatherDepartment(undefined), '')
        assert.equal(dutyWeatherDepartment([null]), '')
    })
})

describe('weatherPlaceParams', () => {
    test('keeps a place with a picked point', () => {
        assert.deepEqual(
            weatherPlaceParams({ weather_place: ' Vejle ', weather_latitude: 55.7, weather_longitude: 9.53 }),
            { weather_place: 'Vejle', weather_latitude: 55.7, weather_longitude: 9.53 },
        )
    })

    test('accepts the API decimals as strings', () => {
        assert.deepEqual(
            weatherPlaceParams({ weather_place: 'Vejle', weather_latitude: '55.700000', weather_longitude: '9.530000' }),
            { weather_place: 'Vejle', weather_latitude: 55.7, weather_longitude: 9.53 },
        )
    })

    test('typed text without a point, or a point without text, clears all three', () => {
        const cleared = { weather_place: null, weather_latitude: null, weather_longitude: null }
        assert.deepEqual(weatherPlaceParams({ weather_place: 'Vejle', weather_latitude: null, weather_longitude: null }), cleared)
        assert.deepEqual(weatherPlaceParams({ weather_place: '', weather_latitude: 55.7, weather_longitude: 9.53 }), cleared)
        assert.deepEqual(weatherPlaceParams({}), cleared)
    })
})
