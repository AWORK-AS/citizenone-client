import { useI18n } from 'vue-i18n'
import { toDisplayCurrency, showsEuro } from '@/composables/currency'

export function useAmountFormatter() {
    const { locale } = useI18n()

    function parseAmount(amount: any): number {
        if (amount === null || amount === undefined) return NaN
        if (typeof amount === 'number') return amount
        const str = String(amount).trim()
        // European format: "5.000,00" — comma is the decimal separator
        if (/,\d{1,2}$/.test(str)) {
            return parseFloat(str.replace(/\./g, '').replace(',', '.'))
        }
        // English format: "4,440.00" — period is the decimal separator
        return parseFloat(str.replace(/,/g, ''))
    }

    /**
     * An amount of money as it is: kroner, in every language. Invoices, quotes, payments and everything a company
     * bills its own citizens are kroner, so they say so even when the interface is read in English. (Until now the
     * English version put "EUR" in front of the same kroner amount.) `currency` pins another label.
     */
    function formatAmount(amount: any, currency?: string) {
        const code = currency ?? 'DKK'
        const value = parseAmount(amount)
        if (isNaN(value)) {
            return code + ' 0'
        }

        const isEn = locale.value === 'en'
        const thousandsSep = isEn ? ',' : '.'
        const decimalSep = isEn ? '.' : ','

        const parts = value.toFixed(2).split('.')
        const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, thousandsSep)

        return code + ' ' + integerPart + decimalSep + parts[1]
    }

    /**
     * One of CitizenOne's own list prices (a plan, an app, an add-on), given in kroner: in euro when read in English
     * (#153), converted rather than relabelled, otherwise in kroner. What is actually charged goes through
     * formatAmount, in kroner.
     */
    function formatPrice(amountDkk: any) {
        const value = parseAmount(amountDkk)
        if (isNaN(value)) return formatAmount(amountDkk)

        return showsEuro(locale.value)
            ? formatAmount(toDisplayCurrency(value, locale.value), 'EUR')
            : formatAmount(value, 'DKK')
    }

    return { formatAmount, formatPrice }
}
