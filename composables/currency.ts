/**
 * CitizenOne's own prices are set and charged in Danish kroner (Nexi is paid in DKK). Read in English they are shown
 * in euro, the way the pricing page on citizenone.eu shows them, so the app and the website give the same figure:
 *
 *   - whole euro, converted at the krone's fixed central rate to the euro (ERM II, 7.46038): 299 kr. is €40;
 *   - a yearly price is the monthly figure twelve times (2,988 kr. a year is 249 kr. a month, €33, so €396 a year);
 *   - a quantity is the unit price times the quantity (4 extra users at €5 are €20);
 *   - where the website sets a figure of its own, that figure (WEBSITE_EURO).
 *
 * Display only: what is charged stays in kroner. Kept free of Vue so it can be unit tested.
 */

export const DKK_PER_EUR = 7.46038

/**
 * Monthly kroner prices the pricing page on citizenone.eu shows in euro other than by rounding the conversion, and
 * the euro it shows. Keyed on the kroner price, so a price change falls back to the conversion instead of showing an
 * old euro figure.
 */
const WEBSITE_EURO: Record<number, number> = {
    579: 77, // Pro billed yearly: 6,948 kr. / 12 (converted €77.61), shown as €77 a month.
}

/** Whether CitizenOne's prices are shown in euro for this interface language. */
export function showsEuro(locale: string): boolean {
    return locale === 'en'
}

/** A kroner price in whole euro, as the website shows it. */
export function toEuro(amountDkk: number): number {
    return WEBSITE_EURO[amountDkk] ?? Math.round(amountDkk / DKK_PER_EUR)
}

/** A yearly kroner price in euro: the monthly euro figure, twelve times. */
export function toEuroPerYear(amountDkk: number): number {
    return toEuro(Math.round(amountDkk / 12)) * 12
}

/** A kroner price in the currency it is shown in: euro in English (yearly or not), kroner otherwise. */
export function toDisplayCurrency(amountDkk: number, locale: string, perYear = false): number {
    if (!showsEuro(locale)) return amountDkk
    return perYear ? toEuroPerYear(amountDkk) : toEuro(amountDkk)
}
