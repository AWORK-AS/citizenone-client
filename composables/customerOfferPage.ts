/**
 * Tilbud i CitizenOne for a signed-in Admin: one offer, its messages, the
 * code, accept, decline, receipt and the card payment that follows a card
 * company's acceptance. Shared by the offer inside the app (/offers/{uuid})
 * and the focused page a new customer lands on (/offers/start).
 */
import { useI18n } from 'vue-i18n'
import { customerOfferService } from '@/components/api/user/CustomerOfferService'
import { downloadBlob } from '@/composables/customerOffer'
import { useOfferCardPayment } from '@/composables/offerCardPayment'
import { goToMitId, useOfferMitIdReturn } from '@/composables/offerMitId'

export function useCustomerOfferPage() {
    const { t } = useI18n()
    const { successAlert, errorAlert } = useAlert()

    const route = useRoute()
    const mitIdReturn = useOfferMitIdReturn()
    const uuid = ref('')
    const view = ref<{ clearMessage: () => void } | null>(null)

    const state = reactive({
        offer: null as any,
        messages: [] as any[],
        loading: true,
        saving: false,
        posting: false,
        error: '',
        codeSentTo: '',
    })

    const { payment, startPayment } = useOfferCardPayment({
        start: () => customerOfferService.pay(uuid.value),
        verify: (paymentId: string) => customerOfferService.verifyPayment(uuid.value, paymentId),
        onPaid: (offer: any) => {
            state.offer = offer
            successAlert(`${t('alert.success')}!`, t('offers.paidToast'))
        },
    })

    async function load(offerUuid?: string) {
        if (offerUuid) uuid.value = offerUuid
        state.loading = true
        state.error = ''
        try {
            const [offer, messages] = await Promise.all([
                customerOfferService.show(uuid.value),
                customerOfferService.messages(uuid.value).catch(() => null),
            ])
            state.offer = offer?.data ?? null
            state.messages = messages?.data ?? []
        } catch (error: any) {
            state.error = error?.message || t('offers.loadFailed')
        }
        state.loading = false
    }

    async function act(call: () => Promise<any>, success?: string): Promise<any> {
        state.saving = true
        try {
            const response = await call()
            if (success) successAlert(`${t('alert.success')}!`, success)
            return response
        } catch (error: any) {
            errorAlert(t('alert.warning'), error?.message ?? t('offers.failed'))
            // A changed or expired offer shows why on the page itself.
            if (['customer_offer_changed', 'customer_offer_expired', 'customer_offer_closed'].includes(error?.code)) await load()
            return null
        } finally {
            state.saving = false
        }
    }

    async function requestCode() {
        if (await act(() => customerOfferService.requestCode(uuid.value))) {
            state.codeSentTo = state.offer?.viewer?.email ?? ''
        }
    }

    async function accept(payload: { code: string; acceptTerms: boolean; version: number }) {
        const response = await act(
            () => customerOfferService.accept(uuid.value, { version: payload.version, accept_terms: payload.acceptTerms, code: payload.code }),
            t('offers.acceptedToast'),
        )
        if (response?.data) state.offer = response.data
        else if (response) await load()
        // A card company pays now; the licences start once it is paid.
        if (state.offer?.status === 'awaiting_payment' && state.offer?.can_pay) await startPayment()
    }

    /** To MitID Erhverv; the broker sends the person back to this page. */
    async function startMitId(payload: { acceptTerms: boolean; version: number }) {
        const response = await act(() => customerOfferService.mitid(uuid.value, { version: payload.version, accept_terms: payload.acceptTerms, return_path: route.path }))
        if (response?.data?.url) {
            state.saving = true
            goToMitId(response.data.url)
        }
    }

    /** Back from MitID: say how it went; a card company pays now. */
    async function afterMitId() {
        if (mitIdReturn.consume() === 'accepted' && state.offer?.status === 'awaiting_payment' && state.offer?.can_pay) await startPayment()
    }

    async function decline(reason: string | null) {
        const response = await act(() => customerOfferService.decline(uuid.value, reason), t('offers.declinedToast'))
        if (response?.data) state.offer = response.data
        else if (response) await load()
    }

    async function postMessage(body: string) {
        state.posting = true
        try {
            const response = await customerOfferService.postMessage(uuid.value, body)
            state.messages = response?.data ?? state.messages
            view.value?.clearMessage()
        } catch (error: any) {
            errorAlert(t('alert.warning'), error?.message ?? t('offers.failed'))
        }
        state.posting = false
    }

    async function receipt() {
        await act(async () => downloadBlob(await customerOfferService.receipt(uuid.value), `citizenone-tilbud-${uuid.value.slice(0, 8)}.pdf`))
    }

    return { uuid, view, state, payment, startPayment, load, requestCode, accept, startMitId, afterMitId, decline, postMessage, receipt }
}
