/**
 * Pure helpers for superadmin's customer health pages. Free of Nuxt
 * auto-imports so they can be tested with `node --test`.
 */

export type HealthStatus = 'green' | 'yellow' | 'red'

export type HealthReason = { code: string; level: 'red' | 'yellow'; value: number | null }

export type CustomerList = 'at_risk' | 'paid_unused' | 'upsell' | 'free_active' | 'onboarding' | 'companies'

export const CUSTOMER_LISTS: CustomerList[] = ['at_risk', 'paid_unused', 'upsell', 'free_active', 'onboarding', 'companies']

/** The status pill variant for a health colour. */
export function healthVariant(status: HealthStatus | null | undefined): 'success' | 'warning' | 'danger' | 'neutral' {
    if (status === 'green') return 'success'
    if (status === 'yellow') return 'warning'
    if (status === 'red') return 'danger'

    return 'neutral'
}

/** "+12 %", "-40 %", or "" when there was nothing to compare with. */
export function changeLabel(change: number | null | undefined): string {
    if (change === null || change === undefined) return ''

    return `${change > 0 ? '+' : ''}${change} %`
}

/** Text colour for a change: a fall is bad news, a rise good. */
export function changeTone(change: number | null | undefined): string {
    if (change === null || change === undefined || change === 0) return 'text-ink-muted'

    return change < 0 ? 'text-danger-ink' : 'text-success-ink'
}

/** Bar heights in percent of the busiest day, for the 30-day chart. */
export function barHeights(daily: Array<{ count: number }>): number[] {
    const max = Math.max(0, ...daily.map((day) => day.count))
    if (max === 0) return daily.map(() => 0)

    return daily.map((day) => Math.round((day.count / max) * 100))
}
