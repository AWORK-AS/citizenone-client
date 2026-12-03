/**
 * CitizenOne's own prices are set and charged in Danish kroner (Nexi is paid in DKK). Read in English they are shown
 * in euro, converted at the krone's fixed central rate to the euro (ERM II, 7.46038), so a reader abroad sees what a
 * price is worth instead of a kroner amount with a euro label. Display only: what is charged stays in kroner.
 *
 * Kept free of Vue so it can be unit tested.
 */

export const DKK_PER_EUR = 7.46038

/** Whether CitizenOne's prices are shown in euro for this interface language. */
export function showsEuro(locale: string): boolean {
    return locale === 'en'
}

/** A kroner price in the currency it is shown in: euro in English, kroner otherwise. */
export function toDisplayCurrency(amountDkk: number, locale: string): number {
    return showsEuro(locale) ? amountDkk / DKK_PER_EUR : amountDkk
}
