/**
 * What a service costs one patient, as the backend worked it out from the
 * Danish public rates. Only public services in a Danish dental clinic have one.
 */
export interface DentalRate {
    code: string
    unit_price: number
    subsidy: number
    is_fixed: boolean
}

interface Line {
    service_uuid: string | null
    quantity: string
    unit_price: string
    subsidy_amount: string
    // The subsidy for one treatment, until somebody types their own.
    subsidy_each?: number | null
}

/** The subsidy for the whole line, never more than the line costs. Same rule as DentalRates::lineSubsidy. */
export function lineSubsidy(each: number, quantity: number, unitPrice: number): number {
    return Math.round(Math.min(each * quantity, unitPrice * quantity) * 100) / 100
}

/** Fills price and subsidy from the rate, or from the price list when there is none. */
export function fillDentalLine(line: Line, service: any, rate?: DentalRate | null) {
    const price = rate ? rate.unit_price : service.unit_price
    line.unit_price = price ? String(price) : ''
    line.subsidy_each = Number(rate ? rate.subsidy : service.default_subsidy) || 0
    refreshSubsidy(line)
}

/** Three treatments give three subsidies. A subsidy somebody typed is left alone. */
export function refreshSubsidy(line: Line) {
    if (line.subsidy_each == null) return
    const amount = lineSubsidy(line.subsidy_each, Number(line.quantity) || 0, Number(line.unit_price) || 0)
    line.subsidy_amount = amount ? String(amount) : ''
}

/**
 * A saved line follows the quantity again when its subsidy is what the rates
 * give. Anything else was typed by somebody.
 */
export function subsidyEachOf(line: Line, service: any, rate?: DentalRate | null): number | null {
    if (!service) return null
    const each = Number(rate ? rate.subsidy : service.default_subsidy) || 0
    const expected = lineSubsidy(each, Number(line.quantity) || 0, Number(line.unit_price) || 0)
    return Math.abs(expected - (Number(line.subsidy_amount) || 0)) < 0.005 ? each : null
}
