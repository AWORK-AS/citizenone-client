<template>
    <div>
        <NuxtLayout name="superadmin">
            <Head>
                <Title>{{ $t('superadmin.offersPage.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #header>{{ $t('superadmin.offersPage.title') }}</template>

            <div class="p-1 space-y-4" data-testid="superadmin-offers">
                <div class="flex flex-wrap items-start justify-between gap-3">
                    <p class="text-[13px] text-ink-muted max-w-3xl">{{ $t('superadmin.offersPage.intro') }}</p>
                    <FormButton v-if="canCreate" buttonStyle="primary" @click="toggleCreate" :aria-expanded="state.create.open"
                        data-testid="offers-create">
                        <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('superadmin.offersPage.create.button') }}
                    </FormButton>
                </div>

                <!-- New offer: pick the customer, the order opens ready for products -->
                <section v-if="state.create.open" class="bg-white border border-line rounded-xl shadow-sm p-5 space-y-3" data-testid="offers-create-panel">
                    <div class="max-w-xl">
                        <FormLabel for="offers_create_search" :label="$t('superadmin.offersPage.create.label')" />
                        <input id="offers_create_search" ref="searchInput" v-model="state.create.search" @input="searchCompanies" type="search"
                            autocomplete="off" :placeholder="$t('superadmin.offersPage.create.placeholder')" data-testid="offers-create-search"
                            class="w-full text-sm border border-line rounded-lg px-3 py-2 bg-white text-ink outline-none focus:border-accent" />
                    </div>
                    <ul v-if="state.create.results.length" class="max-w-xl divide-y divide-line border border-line rounded-lg" data-testid="offers-create-results">
                        <li v-for="company in state.create.results" :key="company.uuid">
                            <button type="button" :disabled="state.create.busy" @click="createFor(company)"
                                class="w-full flex items-center justify-between gap-3 px-3 py-2 text-left text-[13px] hover:bg-surface-canvas disabled:opacity-50"
                                data-testid="offers-create-result">
                                <span class="font-medium text-ink">{{ company.name }}</span>
                                <span class="text-[12px] text-ink-muted">{{ company.cvr ? `CVR ${company.cvr}` : '' }}</span>
                            </button>
                        </li>
                    </ul>
                    <p v-else-if="state.create.search.trim().length >= 2 && !state.create.searching" class="text-[12px] text-ink-muted">
                        {{ $t('superadmin.offersPage.create.none') }}
                    </p>
                    <p class="text-[12px] text-ink-muted">
                        {{ $t('superadmin.offersPage.create.newCustomer') }}
                        <NuxtLink to="/superadmin/sales-inquiries" class="font-semibold text-secondary hover:underline">{{ $t('superadmin.offersPage.create.inquiries') }}</NuxtLink>
                    </p>
                </section>

                <div class="flex flex-wrap items-center gap-3">
                    <div class="inline-flex rounded-lg border border-line bg-white p-0.5" role="group" :aria-label="$t('superadmin.offersPage.whose')">
                        <button v-for="option in whoseOptions" :key="option.value" type="button" @click="state.whose = option.value"
                            class="rounded-md px-3 py-1 text-[12px] font-semibold transition-colors"
                            :class="state.whose === option.value ? 'bg-[#f0faf9] text-primary' : 'text-ink-muted hover:text-ink'"
                            :aria-pressed="state.whose === option.value" :data-testid="`offers-whose-${option.value}`">
                            {{ option.label }}
                        </button>
                    </div>
                    <div class="inline-flex rounded-lg border border-line bg-white p-0.5" role="group" :aria-label="$t('superadmin.offersPage.which')">
                        <button v-for="option in whichOptions" :key="option.value" type="button" @click="state.which = option.value"
                            class="rounded-md px-3 py-1 text-[12px] font-semibold transition-colors"
                            :class="state.which === option.value ? 'bg-[#f0faf9] text-primary' : 'text-ink-muted hover:text-ink'"
                            :aria-pressed="state.which === option.value" :data-testid="`offers-which-${option.value}`">
                            {{ option.label }}
                        </button>
                    </div>
                </div>

                <!-- How the offers go, per seller: the same report as on Ordrer -->
                <div class="space-y-2">
                    <div class="inline-flex rounded-lg border border-line bg-white p-0.5" role="group" :aria-label="$t('superadmin.offersPage.period')">
                        <button v-for="days in REPORT_PERIODS" :key="days" type="button" @click="state.reportDays = days"
                            class="rounded-md px-3 py-1 text-[12px] font-semibold transition-colors"
                            :class="state.reportDays === days ? 'bg-[#f0faf9] text-primary' : 'text-ink-muted hover:text-ink'"
                            :aria-pressed="state.reportDays === days" :data-testid="`offers-report-${days}`">
                            {{ $t('superadmin.offersPage.lastDays', { days }) }}
                        </button>
                    </div>
                    <ModulesSuperadminOrdersOfferReport :from="reportPeriod.from" :to="reportPeriod.to" />
                </div>

                <LoadingSpinner :isActive="state.loading">
                    <Alert v-if="state.error" type="danger" :text="state.error" />

                    <section class="bg-white border border-line rounded-xl shadow-sm overflow-x-auto">
                        <table class="w-full text-[13px]">
                            <thead>
                                <tr class="text-left text-[11px] uppercase tracking-wide text-ink-muted">
                                    <th class="px-5 py-2 font-semibold">{{ $t('superadmin.offersPage.col.customer') }}</th>
                                    <th class="px-3 py-2 font-semibold">{{ $t('superadmin.companyOffers.col.sent') }}</th>
                                    <th class="px-3 py-2 font-semibold">{{ $t('superadmin.companyOffers.col.status') }}</th>
                                    <th class="px-3 py-2 font-semibold">{{ $t('superadmin.companyOffers.col.messages') }}</th>
                                    <th class="px-5 py-2"><span class="sr-only">{{ $t('superadmin.companyOrders.open') }}</span></th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-if="!state.loading && !state.offers.length">
                                    <td colspan="5" class="px-5 py-8 text-center text-ink-muted">{{ $t(emptyKey) }}</td>
                                </tr>
                                <tr v-for="order in state.offers" :key="order.uuid" class="border-t border-surface-canvas"
                                    :class="{ 'bg-[#f0faf9]': order.offer.unread_messages > 0 }" data-testid="offers-row">
                                    <td class="px-5 py-2.5">
                                        <NuxtLink :to="`/superadmin/companies/${order.company?.uuid}/offers`" class="font-semibold text-ink hover:underline">
                                            {{ order.company?.name || '—' }}
                                        </NuxtLink>
                                        <span v-for="(product, index) in order.products" :key="index" class="block text-[11px] text-ink-muted">
                                            {{ product.quantity }} × {{ product.name }}
                                        </span>
                                    </td>
                                    <td class="px-3 py-2.5 whitespace-nowrap">
                                        <p class="text-ink">{{ formatDate(order.offer.sent_at) }}</p>
                                        <p class="text-[11px] text-ink-muted">{{ order.offer.sent_by?.name || order.offer.sent_by?.email || '—' }}</p>
                                    </td>
                                    <td class="px-3 py-2.5">
                                        <ModulesSuperadminStatusPill :variant="orderStatusVariant(order.status)" :label="$t(orderStatusKey(order.status))" />
                                        <p v-if="order.status === 'sent'" class="text-[11px] text-ink-muted mt-1">
                                            {{ order.offer.viewed_at ? $t('superadmin.companyOffers.viewed') : $t('superadmin.companyOrders.offer.notViewed') }}
                                            · {{ $t('superadmin.companyOrders.offer.daysLeft', { days: daysLeft(order.offer.expires_at) }) }}
                                        </p>
                                    </td>
                                    <td class="px-3 py-2.5">
                                        <span v-if="order.offer.unread_messages > 0"
                                            class="inline-flex items-center gap-1 rounded-full bg-[#2dbab2] px-2 py-0.5 text-[11px] font-semibold text-white">
                                            <Icon name="ph:chat-circle-dots" class="w-3.5 h-3.5" aria-hidden="true" />
                                            {{ $t('superadmin.companyOffers.unread', { count: order.offer.unread_messages }) }}
                                        </span>
                                        <span v-else-if="order.offer.last_message_at" class="text-[11px] text-ink-muted">
                                            {{ $t('superadmin.offersPage.lastMessage', { date: formatDate(order.offer.last_message_at) }) }}
                                        </span>
                                    </td>
                                    <td class="px-5 py-2.5 text-right whitespace-nowrap">
                                        <!-- The offer as a PDF (the receipt once accepted), without opening it -->
                                        <button type="button" class="mr-3 inline-flex align-middle text-ink-muted hover:text-primary disabled:opacity-50"
                                            :disabled="state.downloading === order.uuid" @click="download(order)"
                                            :aria-label="$t('superadmin.offersPage.pdf', { company: order.company?.name || '' })"
                                            :title="$t('superadmin.offersPage.pdf', { company: order.company?.name || '' })" data-testid="offers-pdf">
                                            <Icon name="ph:file-pdf" class="h-4 w-4" aria-hidden="true" />
                                        </button>
                                        <NuxtLink :to="`/superadmin/companies/${order.company?.uuid}/orders/${order.uuid}`"
                                            class="text-[12px] font-semibold text-secondary hover:underline" data-testid="offers-open">
                                            {{ order.offer.unread_messages > 0 ? $t('superadmin.offersPage.answer') : $t('superadmin.companyOrders.open') }}
                                        </NuxtLink>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </section>
                    <p v-if="state.more" class="text-[12px] text-ink-muted mt-2">{{ $t('superadmin.offersPage.more', { count: PER_PAGE }) }}</p>
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
/**
 * Superadmin: the seller's offers across all customers, the ones with customer
 * messages not read yet first. The offer itself is worked on the order page.
 */
import { useI18n } from 'vue-i18n'
import { companyOrderService } from '@/components/api/superadmin/CompanyOrderService'
import { companyService } from '@/components/api/superadmin/CompanyService'
import { responseRows } from '@/composables/dataTable'
import { apiSearchParam } from '@/composables/listQuery'
import { usePermissions } from '@/composables/usePermissions'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { orderStatusKey, orderStatusVariant } from '@/composables/superadminOrder'
import { daysLeft, downloadBlob } from '@/composables/customerOffer'

type Whose = 'mine' | 'all'
type Which = 'open' | 'unread' | 'all'

const PER_PAGE = 100
const REPORT_PERIODS = [30, 90, 365] as const

const runtimeConfig = useRuntimeConfig()
const { t } = useI18n()
const { formatDateToReadable } = useDatetimeFormatter()

const state = reactive({
    whose: 'mine' as Whose,
    which: 'open' as Which,
    offers: [] as any[],
    more: false,
    loading: true,
    error: '',
    reportDays: 90 as number,
    downloading: '' as string,
    create: { open: false, search: '', results: [] as any[], searching: false, busy: false },
})

const { can } = usePermissions()
// The same right as "Ny ordre" on a company's licences.
const canCreate = computed(() => can('manage_financials'))
const searchInput = ref<HTMLInputElement | null>(null)

async function toggleCreate() {
    state.create.open = !state.create.open
    if (state.create.open) {
        await nextTick()
        searchInput.value?.focus()
    }
}

let searchTimer: ReturnType<typeof setTimeout> | undefined
function searchCompanies() {
    clearTimeout(searchTimer)
    const term = state.create.search.trim()
    if (term.length < 2) {
        state.create.results = []
        return
    }
    state.create.searching = true
    searchTimer = setTimeout(async () => {
        try {
            const response = await companyService.getCompanies({ page: 1, search: apiSearchParam(term) })
            if (state.create.search.trim() === term) state.create.results = responseRows(response).slice(0, 8)
        } catch (error: any) {
            state.error = error?.message || ''
        }
        state.create.searching = false
    }, 250)
}

async function createFor(company: any) {
    if (state.create.busy) return
    state.create.busy = true
    try {
        const response = await companyOrderService.create(company.uuid)
        await navigateTo(`/superadmin/companies/${company.uuid}/orders/${response?.data?.uuid}`)
    } catch (error: any) {
        state.error = error?.message || t('superadmin.companyOrders.saveFailed')
    }
    state.create.busy = false
}

const whoseOptions = computed(() => [
    { value: 'mine' as Whose, label: t('superadmin.offersPage.mine') },
    { value: 'all' as Whose, label: t('superadmin.offersPage.everyone') },
])
const whichOptions = computed(() => [
    { value: 'open' as Which, label: t('superadmin.offersPage.open') },
    { value: 'unread' as Which, label: t('superadmin.offersPage.unread') },
    { value: 'all' as Which, label: t('superadmin.offersPage.all') },
])
const isoDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const reportPeriod = computed(() => {
    const to = new Date()
    const from = new Date(to)
    from.setDate(from.getDate() - state.reportDays + 1)
    return { from: isoDay(from), to: isoDay(to) }
})

async function download(order: any) {
    if (state.downloading) return
    state.downloading = order.uuid
    try {
        const name = String(order.company?.name || 'kunde').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        downloadBlob(await companyOrderService.offerReceipt(order.uuid), `tilbud-${name}.pdf`)
    } catch (error: any) {
        state.error = error?.message || t('superadmin.companyOrders.loadFailed')
    }
    state.downloading = ''
}

const emptyKey = computed(() => `superadmin.offersPage.empty.${state.which}`)

const formatDate = (value?: string | null) => value ? formatDateToReadable(value) : '—'

async function load() {
    state.loading = true
    state.error = ''
    try {
        const response = await companyOrderService.list({
            offered: 1,
            per_page: PER_PAGE,
            ...(state.whose === 'mine' ? { mine: 1 } : {}),
            ...(state.which === 'open' ? { open: 1 } : {}),
            ...(state.which === 'unread' ? { unread: 1 } : {}),
        })
        state.offers = (response?.data ?? []).filter((order: any) => order.offer)
        state.more = Number(response?.meta?.last_page ?? 1) > 1
    } catch (error: any) {
        state.error = error?.message || t('superadmin.companyOrders.loadFailed')
    }
    state.loading = false
}

watch(() => [state.whose, state.which], load)
onMounted(load)
</script>
