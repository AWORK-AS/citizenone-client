<template>
    <Head>
        <Title>{{ $t('offers.link.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
        <!-- A personal link must never end up in a search engine or a referrer header. -->
        <Meta name="robots" content="noindex, nofollow" />
        <Meta name="referrer" content="no-referrer" />
    </Head>

    <div class="min-h-screen bg-gray-50">
        <div class="mx-auto w-full max-w-4xl lg:max-w-6xl px-4 py-10">
            <div class="mb-6 flex items-center gap-x-2 text-primary">
                <Icon name="ph:paper-plane-tilt" class="h-6 w-6" aria-hidden="true" />
                <span class="text-sm font-semibold">CitizenOne · {{ $t('offers.link.title') }}</span>
            </div>

            <LoadingSpinner :isActive="state.loading">
                <!-- Unknown or withdrawn link -->
                <div v-if="state.step === 'closed'" class="rounded-xl border border-gray-200 bg-white p-8 text-center">
                    <Icon name="ph:link-break" class="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
                    <h1 class="mt-3 text-lg font-semibold text-slate-900">{{ $t('offers.link.closedTitle') }}</h1>
                    <p class="mt-1 text-sm text-slate-600">{{ $t('offers.link.closedText') }}</p>
                </div>

                <!-- Send a code to the signatory's email -->
                <div v-else-if="state.step === 'start'" class="space-y-5">
                    <div>
                        <h1 class="text-2xl font-semibold text-slate-900">{{ $t('offers.link.heading') }}</h1>
                        <p class="mt-2 text-sm text-slate-600">{{ $t('offers.link.intro') }}</p>
                    </div>
                    <Alert v-if="state.errorText" type="danger" :text="state.errorText" />
                    <div class="flex justify-end">
                        <FormButton buttonStyle="primary" :disabled="state.sending" @click="requestCode" data-testid="offer-link-code">
                            <Icon name="ph:envelope-simple" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('offers.sendCode') }}
                        </FormButton>
                    </div>
                </div>

                <!-- Type the code -->
                <form v-else-if="state.step === 'code'" class="space-y-5" @submit.prevent="verify" novalidate>
                    <div>
                        <h1 class="text-2xl font-semibold text-slate-900">{{ $t('offers.link.codeHeading') }}</h1>
                        <p class="mt-2 text-sm text-slate-600">{{ $t('offers.codeSent', { email: state.maskedEmail }) }}</p>
                    </div>
                    <Alert v-if="state.errorText" type="danger" :text="state.errorText" />
                    <div class="space-y-2 rounded-xl border border-gray-200 bg-white p-5">
                        <FormLabel for="offer_link_code" :label="$t('offers.code')" />
                        <input id="offer_link_code" v-model="state.code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"
                            class="block w-48 rounded-md border-0 py-2 px-3 tracking-widest text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-primary sm:text-sm"
                            data-testid="offer-link-code-input" />
                    </div>
                    <div class="flex flex-wrap justify-end gap-2">
                        <FormButton buttonStyle="link" :disabled="state.sending" @click="requestCode">{{ $t('offers.resendCode') }}</FormButton>
                        <FormButton type="submit" buttonStyle="primary" :disabled="!/^\d{6}$/.test(state.code.trim()) || state.sending"
                            data-testid="offer-link-verify">
                            {{ $t('offers.link.open') }}
                        </FormButton>
                    </div>
                </form>

                <!-- The offer -->
                <ModulesOfferView v-else-if="state.step === 'offer' && state.offer" ref="view" :offer="state.offer"
                    :messages="state.messages" :needsCode="false" :busy="state.sending" :posting="state.posting"
                    :paymentOpen="payment.open" :paymentBusy="payment.busy" :paymentError="payment.error"
                    @accept="accept" @mitid="startMitId" @decline="decline" @send="postMessage" @receipt="receipt" @pay="startPayment" />
            </LoadingSpinner>
        </div>
    </div>
</template>

<script setup lang="ts">
/**
 * Tilbud i CitizenOne for the company's authorised signatory, who may have no
 * CitizenOne login: the link from the mail finds the offer, a code sent to the
 * signatory's email opens it for two hours (kept in sessionStorage so a
 * reload does not ask again). A card company pays right after accepting.
 */
import { useI18n } from 'vue-i18n'
import { PublicOfferLinkClient } from '@/components/api/public/PublicOfferLinkClient'
import { downloadBlob } from '@/composables/customerOffer'
import { useOfferCardPayment } from '@/composables/offerCardPayment'
import { goToMitId, useOfferMitIdReturn } from '@/composables/offerMitId'

definePageMeta({ layout: false })

const runtimeConfig = useRuntimeConfig()
const route = useRoute()
const { t } = useI18n()
const { successAlert, errorAlert } = useAlert()

const token = String(route.params.token ?? '')
const mitIdReturn = useOfferMitIdReturn()
const client = new PublicOfferLinkClient(runtimeConfig.public.apiBaseURL as string, token)
const storageKey = `offer-session:${token.slice(0, 12)}`
const view = ref<{ clearMessage: () => void } | null>(null)

const { payment, startPayment } = useOfferCardPayment({
    start: () => client.pay(),
    verify: (paymentId: string) => client.verifyPayment(paymentId),
    onPaid: (offer: any) => {
        state.offer = offer
        successAlert(`${t('alert.success')}!`, t('offers.paidToast'))
    },
})

const state = reactive({
    step: 'start' as 'start' | 'code' | 'offer' | 'closed',
    loading: false,
    sending: false,
    posting: false,
    maskedEmail: '',
    code: '',
    errorText: '',
    offer: null as any,
    messages: [] as any[],
})

function message(error: any): string {
    return error?.message || t('offers.failed')
}

/** A gone link, or a session that ran out: say so, or start over. */
function handle(error: any): void {
    if (error?.status === 404) {
        state.step = 'closed'
        return
    }
    if (error?.code === 'customer_offer_session_invalid' || error?.status === 401) {
        sessionStorage.removeItem(storageKey)
        client.session = null
        state.step = 'start'
        state.errorText = t('offers.link.sessionEnded')
        return
    }
    errorAlert(t('alert.warning'), message(error))
}

async function requestCode() {
    state.sending = true
    state.errorText = ''
    try {
        const response = await client.requestCode()
        state.maskedEmail = response?.data?.email ?? ''
        state.step = 'code'
    } catch (error: any) {
        if (error?.status === 404) state.step = 'closed'
        else state.errorText = message(error)
    }
    state.sending = false
}

async function verify() {
    state.sending = true
    state.errorText = ''
    try {
        await client.verify(state.code.trim())
        if (client.session) sessionStorage.setItem(storageKey, client.session)
        state.code = ''
        await open()
    } catch (error: any) {
        if (error?.status === 404) state.step = 'closed'
        else state.errorText = message(error)
    }
    state.sending = false
}

async function open() {
    state.loading = true
    try {
        const [offer, messages] = await Promise.all([client.show(), client.messages().catch(() => null)])
        state.offer = offer?.data ?? null
        state.messages = messages?.data ?? []
        state.step = 'offer'
    } catch (error: any) {
        handle(error)
    }
    state.loading = false
}

async function act(call: () => Promise<any>, success?: string): Promise<any> {
    state.sending = true
    try {
        const response = await call()
        if (success) successAlert(`${t('alert.success')}!`, success)
        return response
    } catch (error: any) {
        handle(error)
        if (['customer_offer_changed', 'customer_offer_expired', 'customer_offer_closed'].includes(error?.code)) await open()
        return null
    } finally {
        state.sending = false
    }
}

async function accept(payload: { acceptTerms: boolean; version: number }) {
    const response = await act(() => client.accept(payload.version, payload.acceptTerms), t('offers.acceptedToast'))
    if (response?.data) state.offer = response.data
    // A card company pays now; the licences start once it is paid.
    if (state.offer?.status === 'awaiting_payment' && state.offer?.can_pay) await startPayment()
}

/** To MitID Erhverv; the broker sends the signatory back here, where the session is kept. */
async function startMitId(payload: { acceptTerms: boolean; version: number }) {
    const response = await act(() => client.mitid(payload.version, payload.acceptTerms, route.path))
    if (response?.data?.url) goToMitId(response.data.url)
}

async function decline(reason: string | null) {
    const response = await act(() => client.decline(reason), t('offers.declinedToast'))
    if (response?.data) state.offer = response.data
}

async function postMessage(body: string) {
    state.posting = true
    try {
        const response = await client.postMessage(body)
        state.messages = response?.data ?? state.messages
        view.value?.clearMessage()
    } catch (error: any) {
        handle(error)
    }
    state.posting = false
}

async function receipt() {
    await act(async () => downloadBlob(await client.receipt(), 'citizenone-tilbud-kvittering.pdf'))
}

onMounted(async () => {
    const saved = sessionStorage.getItem(storageKey)
    if (saved) {
        client.session = saved
        await open()
    }
    // Back from MitID Erhverv: say how it went; a card company pays now.
    if (mitIdReturn.consume() === 'accepted' && state.offer?.status === 'awaiting_payment' && state.offer?.can_pay) await startPayment()
})
</script>
