<template>
    <div>
        <NuxtLayout name="superadmin">

            <Head>
                <Title>{{ $t('superadmin.companyHeader.tabs.offers') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #header>{{ $t('superadmin.companyHeader.tabs.offers') }}</template>

            <div class="p-1 space-y-4">
                <ModulesSuperadminCompanyHeader />

                <div class="flex flex-wrap items-start justify-between gap-3">
                    <p class="text-[13px] text-ink-muted max-w-3xl">{{ $t('superadmin.companyOffers.intro') }}</p>
                    <!-- Straight to a new order for this customer, ready for products -->
                    <FormButton v-if="can('manage_financials')" buttonStyle="primary" :disabled="creating" @click="createOffer"
                        data-testid="company-offers-create">
                        <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('superadmin.offersPage.create.button') }}
                    </FormButton>
                </div>

                <LoadingSpinner :isActive="state.loading">
                    <Alert v-if="state.error" type="danger" :text="state.error" />

                    <section class="bg-white border border-line rounded-xl shadow-sm overflow-x-auto">
                        <table class="w-full text-[13px]">
                            <thead>
                                <tr class="text-left text-[11px] uppercase tracking-wide text-ink-muted">
                                    <th class="px-5 py-2 font-semibold">{{ $t('superadmin.companyOffers.col.sent') }}</th>
                                    <th class="px-3 py-2 font-semibold">{{ $t('superadmin.companyOffers.col.products') }}</th>
                                    <th class="px-3 py-2 font-semibold">{{ $t('superadmin.companyOffers.col.recipient') }}</th>
                                    <th class="px-3 py-2 font-semibold">{{ $t('superadmin.companyOffers.col.status') }}</th>
                                    <th class="px-3 py-2 font-semibold text-right">{{ $t('superadmin.companyOffers.col.messages') }}</th>
                                    <th class="px-5 py-2"><span class="sr-only">{{ $t('superadmin.companyOrders.open') }}</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-if="!state.loading && !state.offers.length">
                                    <td colspan="6" class="px-5 py-8 text-center text-ink-muted">{{ $t('superadmin.companyOffers.empty') }}</td>
                                </tr>
                                <tr v-for="order in state.offers" :key="order.uuid" class="border-t border-surface-canvas">
                                    <td class="px-5 py-2.5 whitespace-nowrap">
                                        <p class="text-ink">{{ formatDate(order.offer.sent_at) }}</p>
                                        <p class="text-[11px] text-ink-muted">
                                            {{ order.offer.sent_by?.name || order.offer.sent_by?.email || '—' }} · v{{ order.offer.version }}
                                        </p>
                                    </td>
                                    <td class="px-3 py-2.5">
                                        <span v-for="(product, index) in order.products" :key="index" class="block text-ink-body">
                                            {{ product.quantity }} × {{ product.name }}
                                        </span>
                                    </td>
                                    <td class="px-3 py-2.5">
                                        <p class="text-ink">{{ order.offer.recipient?.name || '—' }}</p>
                                        <p class="text-[11px] text-ink-muted">{{ order.offer.recipient?.email }}</p>
                                    </td>
                                    <td class="px-3 py-2.5">
                                        <ModulesSuperadminStatusPill :variant="orderStatusVariant(order.status)" :label="$t(orderStatusKey(order.status))" />
                                        <p v-if="order.offer.acceptance" class="text-[11px] text-ink-muted mt-1">
                                            {{ $t('superadmin.companyOffers.acceptedBy', { name: order.offer.acceptance.name, date: formatDate(order.offer.acceptance.accepted_at) }) }}
                                        </p>
                                        <p v-else-if="order.status === 'sent'" class="text-[11px] text-ink-muted mt-1">
                                            <template v-if="order.offer.viewed_at">{{ $t('superadmin.companyOffers.viewedCount', { count: order.offer.view_count, date: formatDate(order.offer.last_viewed_at) }) }}</template>
                                            <span v-else-if="order.offer.link_opened_at" class="text-warning-ink">{{ $t('superadmin.companyOffers.stuckAtCode') }}</span>
                                            <template v-else>{{ $t('superadmin.companyOrders.offer.notViewed') }}</template>
                                            · {{ $t('superadmin.companyOrders.offer.daysLeft', { days: daysLeft(order.offer.expires_at) }) }}
                                        </p>
                                    </td>
                                    <td class="px-3 py-2.5 text-right tabular-nums">
                                        <span v-if="order.offer.unread_messages > 0"
                                            class="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-ink">
                                            <Icon name="ph:chat-circle-dots" class="w-3.5 h-3.5" aria-hidden="true" />
                                            {{ $t('superadmin.companyOffers.unread', { count: order.offer.unread_messages }) }}
                                        </span>
                                    </td>
                                    <td class="px-5 py-2.5 text-right">
                                        <NuxtLink :to="`/superadmin/companies/${companyUuid}/orders/${order.uuid}`"
                                            class="text-[12px] text-secondary hover:underline">{{ $t('superadmin.companyOrders.open') }}</NuxtLink>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </section>
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
/**
 * Superadmin: every offer sent to this customer through CitizenOne, with where
 * it stands and unread messages. The offer itself is worked on the order page.
 */
import { useI18n } from 'vue-i18n'
import { companyOrderService } from '@/components/api/superadmin/CompanyOrderService'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { orderStatusKey, orderStatusVariant } from '@/composables/superadminOrder'
import { daysLeft } from '@/composables/customerOffer'
import { usePermissions } from '@/composables/usePermissions'

const runtimeConfig = useRuntimeConfig()
const route = useRoute()
const { t } = useI18n()
const { formatDateToReadable } = useDatetimeFormatter()
const companyUuid = String(route.params.company_uuid ?? '')
const { can } = usePermissions()
const creating = ref(false)

async function createOffer() {
    if (creating.value) return
    creating.value = true
    try {
        const response = await companyOrderService.create(companyUuid)
        await navigateTo(`/superadmin/companies/${companyUuid}/orders/${response?.data?.uuid}`)
    } catch (error: any) {
        state.error = error?.message || t('superadmin.companyOrders.saveFailed')
    }
    creating.value = false
}

const state = reactive({
    offers: [] as any[],
    loading: true,
    error: '',
})

const formatDate = (value?: string | null) => value ? formatDateToReadable(value) : '—'

async function load() {
    state.loading = true
    state.error = ''
    try {
        const response = await companyOrderService.list({ company_uuid: companyUuid, offered: 1, per_page: 100 })
        state.offers = (response?.data ?? []).filter((order: any) => order.offer)
    } catch (error: any) {
        state.error = error?.message || t('superadmin.companyOrders.loadFailed')
    }
    state.loading = false
}

onMounted(load)
</script>
