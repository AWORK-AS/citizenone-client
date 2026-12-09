<template>
    <Head>
        <Title>{{ $t('offers.start.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
    </Head>

    <div class="min-h-screen bg-gray-50" data-testid="offer-start">
        <div class="mx-auto w-full max-w-4xl lg:max-w-6xl px-4 py-10">
            <div class="mb-6 flex items-center justify-between gap-3">
                <div class="flex items-center gap-x-3">
                    <img src="/img/logo.svg" alt="CitizenOne" class="h-7 w-auto" />
                    <span class="hidden sm:inline border-l border-line pl-3 text-sm font-semibold text-primary">{{ $t('offers.start.title') }}</span>
                </div>
                <button type="button" class="text-[13px] text-ink-muted hover:text-ink hover:underline" @click="logout"
                    data-testid="offer-start-logout">
                    {{ $t('offers.start.logout') }}
                </button>
            </div>

            <LoadingSpinner :isActive="state.loading && !state.offer">
                <Alert v-if="state.error" type="danger" :text="state.error" />

                <!-- Bought: the way into CitizenOne, and only now. -->
                <div v-if="done" class="rounded-xl border border-gray-200 bg-white p-8 text-center" data-testid="offer-start-done">
                    <Icon name="ph:check-circle" class="mx-auto h-12 w-12 text-success" aria-hidden="true" />
                    <h1 class="mt-3 text-2xl font-semibold text-slate-900">
                        {{ $t('offers.start.doneTitle', { company: state.offer?.company?.name || '' }) }}
                    </h1>
                    <p class="mx-auto mt-2 max-w-xl text-sm text-slate-600">
                        {{ state.offer?.status === 'scheduled'
                            ? $t(state.offer?.payment?.method === 'card' ? 'offers.start.doneScheduledCard' : 'offers.start.doneScheduled', { date: startDay })
                            : $t(state.offer?.pays_by_card ? 'offers.start.donePaid' : 'offers.start.doneAccepted') }}
                    </p>
                    <!-- What to do now: add staff and hand out what was bought -->
                    <div class="mx-auto mt-6 max-w-xl rounded-lg border-l-4 border-[#2dbab2] bg-[#f0faf9] px-4 py-3 text-left text-sm text-slate-700" data-testid="offer-start-next">
                        <p class="font-semibold text-[#0f4c75]">{{ $t('offers.nextSteps.title') }}</p>
                        <p class="mt-1">{{ $t('offers.nextSteps.body') }}</p>
                    </div>
                    <div class="mt-6 flex flex-wrap justify-center gap-3">
                        <FormButton buttonStyle="action" @click="navigateTo('/employees')" data-testid="offer-start-employees">
                            <Icon name="ph:users-three" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('offers.nextSteps.link') }}
                        </FormButton>
                        <FormButton buttonStyle="primary" @click="enter" data-testid="offer-start-enter">
                            {{ $t('offers.start.enter') }}
                            <Icon name="ph:arrow-right" class="h-4 w-4" aria-hidden="true" />
                        </FormButton>
                        <FormButton buttonStyle="link" @click="receipt">{{ $t('offers.start.receipt') }}</FormButton>
                    </div>
                </div>

                <template v-else-if="state.offer">
                    <!-- No greeting on the page: the seller's card says hello. The heading is for screen readers. -->
                    <h1 class="sr-only">{{ $t('offers.start.title') }}</h1>

                    <ModulesOfferView ref="view" :offer="state.offer" :messages="state.messages"
                        :intro="$t(state.offer.status === 'awaiting_payment' ? 'offers.start.introPay' : 'offers.start.intro', { seller: state.offer.seller?.name || 'CitizenOne' })"
                        :codeSentTo="state.codeSentTo" :busy="state.saving" :posting="state.posting"
                        :paymentOpen="payment.open" :paymentBusy="payment.busy" :paymentError="payment.error"
                        @requestCode="requestCode" @accept="accept" @mitid="startMitId" @decline="decline" @send="postMessage" @receipt="receipt"
                        @pay="startPayment" />
                </template>
            </LoadingSpinner>
        </div>
    </div>
</template>

<script setup lang="ts">
/**
 * Tilbud i CitizenOne for a new customer: the page the offer mail opens. Only
 * the offer - no menu, no setup checklist, no upgrade button - until it is
 * accepted (and, for a card company, paid). Then one way into CitizenOne.
 *
 * The mail carries no offer id, so the page finds the company's open offer
 * itself; with none open it shows the one just bought, or the offer list.
 */
import { useI18n } from 'vue-i18n'
import { useUserStore } from '@/store/user'
import { customerOfferService } from '@/components/api/user/CustomerOfferService'
import { authService } from '@/components/api/user/AuthService'
import { signOutRevoking } from '@/composables/signOutRevoking'
import { sortOffers } from '@/composables/customerOffer'
import { useCustomerOfferPage } from '@/composables/customerOfferPage'

definePageMeta({
    layout: false,
    middleware: [
        // Signed out (an old mail, a closed browser): sign in and come back here.
        (to) => {
            if (!localStorage.getItem('_token')) return navigateTo({ path: '/', query: { redirect: to.path } })
        },
        'require-admin',
    ],
})

const runtimeConfig = useRuntimeConfig()
const { locale } = useI18n()
const userStore = useUserStore() as any

// No app layout here, so the user's own language is set by the page.
watchEffect(() => {
    const code = userStore.getUser?.language?.code
    if (code) locale.value = code
})

const { view, state, payment, startPayment, load, requestCode, accept, startMitId, afterMitId, decline, postMessage, receipt } = useCustomerOfferPage()

// Accepted and, for a card company, paid: nothing left to do here.
const done = computed(() => ['accepted', 'scheduled'].includes(state.offer?.status))
const startDay = computed(() => state.offer?.payment?.starts_on
    ? new Date(`${state.offer.payment.starts_on}T12:00:00`).toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'da-DK', { day: 'numeric', month: 'long', year: 'numeric' })
    : '')

/** The open offer; else the newest accepted one (the thank-you); else the list. */
async function findOffer() {
    try {
        const response = await customerOfferService.list()
        const offers = sortOffers(response?.data ?? [])
        const chosen = offers.find((offer: any) => ['sent', 'awaiting_payment'].includes(offer.status))
            ?? offers.find((offer: any) => ['accepted', 'scheduled'].includes(offer.status))
        if (!chosen) return navigateTo('/offers')
        await load(chosen.uuid)
        await afterMitId()
    } catch (error: any) {
        state.error = error?.message || ''
        state.loading = false
    }
}

// An admin's first session starts on Discover, as after any first sign-in.
function enter() {
    navigateTo('/discover')
}

async function logout() {
    await signOutRevoking({
        logout: () => authService.logout(),
        clearLocal: () => clearSessionToken(),
        done: () => {
            localStorage.removeItem('rememberMe')
            navigateTo('/')
        },
    })
}

onMounted(findOffer)
</script>
