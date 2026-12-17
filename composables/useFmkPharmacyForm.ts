import { computed, reactive } from 'vue'
import type { FmkPharmacy } from '@/types/fmk'
import { useUserStore } from '@/store/user'

export const FMK_DELIVERY = ['send til anden adresse samme dag', 'send til anden adresse pr post', 'send til patientadresse samme dag', 'send til patientadresse pr post']

/**
 * Which pharmacy, how it is delivered and a message to it: used when ordering
 * from the basket (GK 16.2) and in a prescription request (GK 16.1.1).
 * Delivery to another address starts with the provider's own name and address.
 */
export function useFmkPharmacyForm(suggestions: () => FmkPharmacy[]) {
    const company = (useUserStore() as any).getUser?.company
    const initial = () => ({
        pharmacy: '0' as string,
        other: { name: '', id_source: 'SOR', id: '' } as FmkPharmacy,
        delivery: 'pickup' as string,
        street: (company?.company_address?.street ?? '').slice(0, 70) as string,
        postCode: (/^\d{4}$/.test(company?.company_address?.post_code ?? '') ? company.company_address.post_code : '') as string,
        contact: (company?.name ?? '').slice(0, 70) as string,
        instruction: '',
    })
    const form = reactive(initial())

    const pharmacy = computed<FmkPharmacy | null>(() => {
        const list = suggestions()
        return form.pharmacy === 'other' || !list.length ? form.other : list[Number(form.pharmacy)] ?? null
    })
    const elsewhere = computed(() => form.delivery.includes('anden adresse'))
    // Another address than the citizen's own must be written.
    const valid = computed(() => Boolean(pharmacy.value?.name && pharmacy.value?.id) && (!elsewhere.value || (form.street.trim() !== '' && /^\d{4}$/.test(form.postCode))))

    function payload() {
        return {
            pharmacy: pharmacy.value,
            delivery: form.delivery === 'pickup' ? null : {
                priority: form.delivery,
                street: (elsewhere.value && form.street) || null,
                post_code: (elsewhere.value && form.postCode) || null,
                contact: (elsewhere.value && form.contact) || null,
            },
            instruction: form.instruction || null,
        }
    }

    return { form, valid, payload, reset: () => Object.assign(form, initial()) }
}

export type FmkPharmacyForm = ReturnType<typeof useFmkPharmacyForm>['form']
