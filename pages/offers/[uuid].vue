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

            <div class="max-w-4xl xl:max-w-6xl">
                <LoadingSpinner :isActive="state.loading && !state.offer">
                    <Alert v-if="state.error" type="danger" :text="state.error" />

                    <ModulesOfferView v-if="state.offer" ref="view" dock="xl" :offer="state.offer" :messages="state.messages"
                        :codeSentTo="state.codeSentTo" :busy="state.saving" :posting="state.posting"
                        :paymentOpen="payment.open" :paymentBusy="payment.busy" :paymentError="payment.error"
                        @requestCode="requestCode" @accept="accept" @mitid="startMitId" @decline="decline" @send="postMessage" @receipt="receipt"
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
import { useCustomerOfferPage } from '@/composables/customerOfferPage'

definePageMeta({ middleware: 'require-admin' })

const runtimeConfig = useRuntimeConfig()
const route = useRoute()

const { view, state, payment, startPayment, load, requestCode, accept, startMitId, afterMitId, decline, postMessage, receipt } = useCustomerOfferPage()

const breadcrumbLinks = [
    { name: 'offers.title', translate: true, href: '/offers' },
]

onMounted(async () => {
    await load(String(route.params.uuid ?? ''))
    await afterMitId()
})
</script>
