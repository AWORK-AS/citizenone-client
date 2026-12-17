import { citizenInvoiceService } from '@/components/api/user/CitizenInvoiceService'
import type { DentalRate } from '@/composables/dentalLineRates'

/** The public rates for one patient on one day. Empty for everyone but a Danish dental clinic. */
export function useDentalRates() {
    const { industryHasFeature } = useIndustryFeatures()
    const isDental = computed(() => industryHasFeature('publicRates'))
    const rates = ref<Record<string, DentalRate>>({})
    const reason = ref<string | null>(null)
    let latest = 0

    async function load(citizenUuid?: string | null, date?: string | null) {
        const request = ++latest
        rates.value = {}
        reason.value = null
        if (!isDental.value || !citizenUuid) return

        try {
            const response = await citizenInvoiceService.getDentalRates(citizenUuid, date ? { date } : {})
            // Another patient was picked while this one was on its way.
            if (request !== latest) return
            rates.value = response?.data?.rates ?? {}
            reason.value = Object.keys(rates.value).length ? response?.data?.reason ?? null : null
        } catch {
            // Without rates the price list still fills the line, and the server sets a fixed price when it is saved.
        }
    }

    function rateOf(uuid?: string | null): DentalRate | null {
        return uuid ? rates.value[uuid] ?? null : null
    }

    return { isDental, rates, reason, load, rateOf }
}
