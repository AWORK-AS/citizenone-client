import { inject, provide, shallowRef } from 'vue'
import type { InjectionKey, ShallowRef } from 'vue'
import { fMKService } from '@/components/api/user/FMKService'
import type { FmkPharmacyOrder, FmkPrescriptionRequest } from '@/types/fmk'

interface FmkPharmacy {
    citizenUuid: string
    /** Orders at the pharmacy, newest first (GK 3.14.2). */
    orders: ShallowRef<FmkPharmacyOrder[]>
    /** Prescription requests, so the waiting ones show on the medicine (GK 3.14.1). */
    requests: ShallowRef<FmkPrescriptionRequest[]>
    error: ShallowRef<string | null>
    load: (withRequests: boolean) => Promise<void>
}

const KEY: InjectionKey<FmkPharmacy> = Symbol('fmk-pharmacy')

/**
 * What is ordered at the pharmacy and requested from the doctor for one
 * citizen. The page owns it and loads it with the card; the medicine rows and
 * the prescriptions deep in the details window read it with useFmkPharmacy.
 */
export function provideFmkPharmacy(citizenUuid: string): FmkPharmacy {
    const orders = shallowRef<FmkPharmacyOrder[]>([])
    const requests = shallowRef<FmkPrescriptionRequest[]>([])
    const error = shallowRef<string | null>(null)
    let current = 0

    async function load(withRequests: boolean) {
        const request = ++current
        const [orderResult, requestResult] = await Promise.allSettled([
            fMKService.getOrders(citizenUuid),
            withRequests ? fMKService.getPrescriptionRequests(citizenUuid) : Promise.resolve([]),
        ])
        if (request !== current) return
        if (orderResult.status === 'fulfilled') orders.value = orderResult.value?.data ?? orderResult.value ?? []
        if (requestResult.status === 'fulfilled') requests.value = requestResult.value?.data ?? requestResult.value ?? []
        // GK 18.1: never silently missing. Both failing has one cause, so one message.
        const failed = [orderResult, requestResult].find(r => r.status === 'rejected') as PromiseRejectedResult | undefined
        error.value = failed ? (failed.reason?.message ?? String(failed.reason)) : null
    }

    const pharmacy = { citizenUuid, orders, requests, error, load }
    provide(KEY, pharmacy)
    return pharmacy
}

export function useFmkPharmacy(): FmkPharmacy | null {
    return inject(KEY, null)
}
