import { useI18n } from 'vue-i18n'
import { nexiCheckoutLanguage } from '@/composables/nexiCheckoutLanguage'

declare const Dibs: any

/**
 * Pays an accepted card offer in Nexi's embedded checkout, as an invoice is
 * paid on Settings -> Invoices: `start` asks the API for a payment id, the
 * checkout opens in #offer-pay-checkout (ModulesOfferView), and once Nexi says
 * it is paid, `verify` has the API check it and start the licences. Nexi's
 * webhook does the same if the browser is closed first.
 */
export function useOfferCardPayment(options: {
    start: () => Promise<any>
    verify: (paymentId: string) => Promise<any>
    onPaid: (offer: any) => void
}) {
    const runtimeConfig = useRuntimeConfig()
    const { t, locale } = useI18n()
    let checkout: any = null

    const payment = reactive({ open: false, busy: false, error: '' })

    function close() {
        checkout?.cleanup?.()
        checkout = null
        payment.open = false
    }

    async function verify(paymentId: string) {
        close()
        payment.busy = true
        try {
            const response = await options.verify(paymentId)
            if (response?.data) options.onPaid(response.data)
        } catch (error: any) {
            payment.error = error?.message || t('offers.paymentFailed')
        } finally {
            payment.busy = false
        }
    }

    async function startPayment() {
        if (payment.busy || payment.open) return
        payment.error = ''
        payment.busy = true
        try {
            const response = await options.start()
            const paymentId = response?.data?.payment_id

            if (!paymentId) {
                payment.error = t('offers.paymentFailed')
                return
            }

            payment.open = true
            await nextTick()

            checkout = new Dibs.Checkout({
                checkoutKey: runtimeConfig?.public?.checkoutKey,
                paymentId,
                containerId: 'offer-pay-checkout',
                language: nexiCheckoutLanguage(locale.value),
                theme: { buttonRadius: '5px' },
            })
            checkout.on('payment-completed', (result: any) => verify(result?.paymentId ?? paymentId))
        } catch (error: any) {
            payment.error = error?.message || t('offers.paymentFailed')
            close()
        } finally {
            payment.busy = false
        }
    }

    onUnmounted(close)

    return { payment, startPayment }
}
