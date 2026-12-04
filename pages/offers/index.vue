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

            <div class="space-y-4">
                <p class="text-[13px] text-ink-muted max-w-3xl">{{ $t('offers.intro') }}</p>

                <LoadingSpinner :isActive="state.loading">
                    <Alert v-if="state.error" type="danger" :text="state.error" />

                    <p v-if="!state.loading && !state.error && !offers.length" class="text-[13px] text-ink-muted py-8 text-center">
                        {{ $t('offers.empty') }}
                    </p>

                    <ul class="space-y-3">
                        <li v-for="offer in offers" :key="offer.uuid">
                            <NuxtLink :to="`/offers/${offer.uuid}`" data-testid="offer-item"
                                class="flex flex-wrap items-center justify-between gap-3 bg-white border border-line rounded-xl shadow-sm px-5 py-4 hover:border-accent">
                                <div>
                                    <p class="text-[14px] font-semibold text-ink">
                                        {{ $t('offers.from', { seller: offer.seller?.name || 'CitizenOne' }) }}
                                    </p>
                                    <p class="text-[12px] text-ink-muted">
                                        {{ $t('offers.sentOn', { date: formatDate(offer.sent_at) }) }}
                                        <template v-if="offer.status === 'sent'">
                                            · {{ $t('offers.expiresOn', { date: formatDate(offer.expires_at), days: daysLeft(offer.expires_at) }) }}
                                        </template>
                                    </p>
                                </div>
                                <div class="flex items-center gap-3">
                                    <span v-if="offer.unread_messages > 0"
                                        class="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-ink">
                                        <Icon name="ph:chat-circle-dots" class="w-3.5 h-3.5" aria-hidden="true" />
                                        {{ $t('offers.unread', { count: offer.unread_messages }) }}
                                    </span>
                                    <span v-if="offer.total_amount !== null" class="text-[13px] tabular-nums text-ink">{{ dkk(offer.total_amount) }}</span>
                                    <ModulesSuperadminStatusPill :variant="offerStatusVariant(offer.status)" :label="$t(offerStatusKey(offer.status))" />
                                    <Icon name="ph:caret-right" class="w-4 h-4 text-ink-muted" aria-hidden="true" />
                                </div>
                            </NuxtLink>
                        </li>
                    </ul>
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
/**
 * Tilbud i CitizenOne: the offers CitizenOne sales sent this company. Admins
 * only; open offers first.
 */
import { useI18n } from 'vue-i18n'
import { customerOfferService } from '@/components/api/user/CustomerOfferService'
import { useAmountFormatter } from '@/composables/amountFormatter'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { daysLeft, offerStatusKey, offerStatusVariant, sortOffers } from '@/composables/customerOffer'

definePageMeta({ middleware: 'require-admin' })

const runtimeConfig = useRuntimeConfig()
const { t } = useI18n()
const { formatAmount } = useAmountFormatter()
const { formatDateToReadable } = useDatetimeFormatter()

const state = reactive({
    offers: [] as any[],
    loading: true,
    error: '',
})

const offers = computed(() => sortOffers(state.offers))

const breadcrumbLinks = [
    { name: 'offers.title', translate: true, href: '/offers' },
]

const dkk = (value: unknown) => formatAmount(Number(value ?? 0), 'DKK')
const formatDate = (value?: string | null) => value ? formatDateToReadable(value) : '—'

async function load() {
    state.loading = true
    state.error = ''
    try {
        const response = await customerOfferService.list()
        state.offers = response?.data ?? []
    } catch (error: any) {
        state.error = error?.message || t('offers.loadFailed')
    }
    state.loading = false
}

onMounted(load)
</script>
