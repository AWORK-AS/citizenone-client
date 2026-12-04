<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('offers.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>{{ $t('offers.title') }}</template>

            <div class="max-w-4xl">
                <LoadingSpinner :isActive="state.loading && !state.offer">
                    <Alert v-if="state.error" type="danger" :text="state.error" />

                    <ModulesOfferView v-if="state.offer" ref="view" :offer="state.offer" :messages="state.messages"
                        :codeSentTo="state.codeSentTo" :busy="state.saving" :posting="state.posting"
                        :paymentOpen="payment.open" :paymentBusy="payment.busy" :paymentError="payment.error"
                        @requestCode="requestCode" @accept="accept" @decline="decline" @send="postMessage" @receipt="receipt"
                        @pay="startPayment" />
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
/**
 * One offer for a signed-in Admin. Accepting needs the terms ticked and a code
 * sent to the Admin's own email, so a session left open on a shared screen
 * cannot accept on its own. Support signed in as the customer can look, not act.
 * A card company pays right after accepting, in Nexi's checkout on this page.
 */
import { useI18n } from 'vue-i18n'
import { customerOfferService } from '@/components/api/user/CustomerOfferService'
import { downloadBlob } from '@/composables/customerOffer'
import { useOfferCardPayment } from '@/composables/offerCardPayment'

definePageMeta({ middleware: 'require-admin' })

const runtimeConfig = useRuntimeConfig()
const route = useRoute()
const { t } = useI18n()
const { successAlert, errorAlert } = useAlert()

const uuid = String(route.params.uuid ?? '')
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
    start: () => customerOfferService.pay(uuid),
    verify: (paymentId: string) => customerOfferService.verifyPayment(uuid, paymentId),
    onPaid: (offer: any) => {
        state.offer = offer
        successAlert(`${t('alert.success')}!`, t('offers.paidToast'))
    },
})

const breadcrumbLinks = [
    { name: 'offers.title', translate: true, href: '/offers' },
]

async function load() {
    state.loading = true
    state.error = ''
    try {
        const [offer, messages] = await Promise.all([
            customerOfferService.show(uuid),
            customerOfferService.messages(uuid).catch(() => null),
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
    if (await act(() => customerOfferService.requestCode(uuid))) {
        state.codeSentTo = state.offer?.viewer?.email ?? ''
    }
}

async function accept(payload: { code: string; acceptTerms: boolean; version: number }) {
    const response = await act(
        () => customerOfferService.accept(uuid, { version: payload.version, accept_terms: payload.acceptTerms, code: payload.code }),
        t('offers.acceptedToast'),
    )
    if (response?.data) state.offer = response.data
    else if (response) await load()
    // A card company pays now; the licences start once it is paid.
    if (state.offer?.status === 'awaiting_payment' && state.offer?.can_pay) await startPayment()
}

async function decline(reason: string | null) {
    const response = await act(() => customerOfferService.decline(uuid, reason), t('offers.declinedToast'))
    if (response?.data) state.offer = response.data
    else if (response) await load()
}

async function postMessage(body: string) {
    state.posting = true
    try {
        const response = await customerOfferService.postMessage(uuid, body)
        state.messages = response?.data ?? state.messages
        view.value?.clearMessage()
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('offers.failed'))
    }
    state.posting = false
}

async function receipt() {
    await act(async () => downloadBlob(await customerOfferService.receipt(uuid), `citizenone-tilbud-${uuid.slice(0, 8)}.pdf`))
}

onMounted(load)
</script>
