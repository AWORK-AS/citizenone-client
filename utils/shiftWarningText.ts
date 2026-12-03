/**
 * Roadmap #553: one working-time warning from the validation endpoint as text in the
 * planner's language. The server only sends message_en and message_dk, so each known
 * `type` is written from dutySchedules.shiftWarning.rules.* with the numbers the warning
 * carries. An unknown type, or one missing a number it needs (an older server), keeps
 * the server's own message as before: English for en, Danish otherwise.
 */

type Translate = (key: string, params?: Record<string, unknown>) => string

const NUMBER_LOCALES: Record<string, string> = { dk: 'da-DK', da: 'da-DK', en: 'en-GB', no: 'nb-NO', sv: 'sv-SE' }

function isNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value)
}

function formatNumber(value: number, locale: string, digits: { min?: number, max: number }): string {
    return value.toLocaleString(NUMBER_LOCALES[locale] ?? 'da-DK', {
        minimumFractionDigits: digits.min ?? 0,
        maximumFractionDigits: digits.max,
    })
}

function serverMessage(warning: any, locale: string): string {
    const message = locale === 'en'
        ? (warning?.message_en ?? warning?.message_dk)
        : (warning?.message_dk ?? warning?.message_en)
    return typeof message === 'string' ? message : ''
}

export function shiftWarningText(warning: any, t: Translate, locale: string): string {
    const hours = (value: number) => formatNumber(value, locale, { max: 2 })

    switch (warning?.type) {
        case 'insufficient_rest':
            if (isNumber(warning.rest_hours) && (warning.neighbour === 'previous' || warning.neighbour === 'next')) {
                const key = warning.neighbour === 'previous' ? 'insufficientRestPrevious' : 'insufficientRestNext'
                return t(`dutySchedules.shiftWarning.rules.${key}`, { hours: hours(warning.rest_hours) })
            }
            break
        case 'max_duration_exceeded':
            if (isNumber(warning.duration_hours)) {
                return t('dutySchedules.shiftWarning.rules.maxDuration', { hours: hours(warning.duration_hours) })
            }
            break
        case '48_hour_rule_exceeded':
            if (isNumber(warning.average_hours) && isNumber(warning.measured_weeks)) {
                return t('dutySchedules.shiftWarning.rules.average48Exceeded', {
                    average: formatNumber(warning.average_hours, locale, { min: 2, max: 2 }),
                    weeks: formatNumber(warning.measured_weeks, locale, { max: 1 }),
                })
            }
            break
    }

    return serverMessage(warning, locale)
}

/**
 * Roadmap #553: the employee's current weekly average as the list endpoints send it
 * (average_weekly_work_time), for the new-shift modal's alert: over the 48-hour limit
 * (48_hour_rule_exceeded) or close to it (48_hour_rule_warning). Worded from average_hours
 * and measured_weeks; any other type, or an older server without the numbers, keeps the
 * server's own message as above.
 */
export function weeklyAverageText(average: any, t: Translate, locale: string): string {
    const key = average?.type === '48_hour_rule_exceeded' ? 'rowAverageExceeded'
        : average?.type === '48_hour_rule_warning' ? 'rowAverageApproaching'
            : null

    if (key && isNumber(average.average_hours) && isNumber(average.measured_weeks)) {
        return t(`dutySchedules.shiftWarning.rules.${key}`, {
            average: formatNumber(average.average_hours, locale, { min: 2, max: 2 }),
            weeks: formatNumber(average.measured_weeks, locale, { max: 1 }),
        })
    }

    return serverMessage(average, locale)
}
