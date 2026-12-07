<template>
    <section class="bg-white border border-line rounded-xl shadow-sm overflow-hidden" data-testid="offer-report">
        <div class="px-5 py-4 border-b border-line">
            <h2 class="text-[13px] font-semibold text-ink">{{ $t('superadmin.offerReport.title') }}</h2>
            <p class="text-[11px] text-ink-muted mt-0.5">{{ $t('superadmin.offerReport.hint') }}</p>
        </div>

        <div v-if="state.loading" class="flex justify-center py-8">
            <Icon name="ph:spinner" class="w-6 h-6 text-accent animate-spin" aria-hidden="true" />
        </div>
        <p v-else-if="state.error" class="px-5 py-6 text-center text-[13px] text-danger-ink">{{ state.error }}</p>
        <p v-else-if="!sellers.length" class="px-5 py-8 text-center text-[13px] text-ink-muted">
            {{ $t('superadmin.offerReport.empty') }}
        </p>

        <div v-else class="overflow-x-auto">
            <table class="w-full text-[13px]">
                <thead>
                    <tr class="text-left text-[11px] uppercase tracking-wide text-ink-muted border-b border-line">
                        <th scope="col" class="px-5 py-2 font-semibold">{{ $t('superadmin.offerReport.seller') }}</th>
                        <th v-for="column in columns" :key="column.key" scope="col" class="px-3 py-2 font-semibold text-right whitespace-nowrap"
                            :title="column.hint">
                            {{ column.label }}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr v-for="row in sellers" :key="row.seller?.uuid ?? 'none'" class="border-b border-surface-canvas last:border-0">
                        <td class="px-5 py-2.5 font-medium text-ink">{{ row.seller?.name || $t('superadmin.offerReport.unknownSeller') }}</td>
                        <td v-for="column in columns" :key="column.key" class="px-3 py-2.5 text-right tabular-nums text-ink">
                            {{ column.format(row) }}
                        </td>
                    </tr>
                </tbody>
                <tfoot v-if="sellers.length > 1">
                    <tr class="border-t border-line bg-surface-subtle font-semibold">
                        <td class="px-5 py-2.5 text-ink">{{ $t('superadmin.offerReport.total') }}</td>
                        <td v-for="column in columns" :key="column.key" class="px-3 py-2.5 text-right tabular-nums text-ink">
                            {{ column.format(state.total) }}
                        </td>
                    </tr>
                </tfoot>
            </table>
        </div>
    </section>
</template>

<script setup lang="ts">
/**
 * Tilbud i CitizenOne: offers sent in the page's period, per seller. An
 * answered offer counts as seen; conversion is accepted over sent, with the
 * share of the answered or run-out offers (open ones left out) beside it.
 */
import { useI18n } from 'vue-i18n'
import { orderService } from '@/components/api/superadmin/OrderService'
import { useAmountFormatter } from '@/composables/amountFormatter'

const props = defineProps<{ from: string; to: string }>()

const { t, locale } = useI18n()
const { formatAmount } = useAmountFormatter()

const state = reactive({
    loading: false,
    error: '',
    total: null as any,
    sellers: [] as any[],
})

const sellers = computed(() => state.sellers)

// One decimal in the reader's own way (33,3 or 33.3); the app's 'dk' is not a locale tag.
const decimal = (value: number) => value.toLocaleString(locale.value === 'dk' ? 'da' : locale.value, { maximumFractionDigits: 1 })
const percent = (value: number | null | undefined) => value === null || value === undefined ? '—' : `${decimal(value)} %`
const days = (value: number | null | undefined) => value === null || value === undefined ? '—' : decimal(value)

const columns = computed(() => [
    { key: 'sent', label: t('superadmin.offerReport.sent'), format: (row: any) => row?.sent ?? 0 },
    { key: 'viewed', label: t('superadmin.offerReport.viewed'), format: (row: any) => row?.viewed ?? 0 },
    { key: 'accepted', label: t('superadmin.offerReport.accepted'), format: (row: any) => row?.accepted ?? 0 },
    { key: 'declined', label: t('superadmin.offerReport.declined'), format: (row: any) => row?.declined ?? 0 },
    { key: 'expired', label: t('superadmin.offerReport.expired'), format: (row: any) => row?.expired ?? 0 },
    { key: 'open', label: t('superadmin.offerReport.open'), format: (row: any) => row?.open ?? 0 },
    { key: 'conversion', label: t('superadmin.offerReport.conversion'), hint: t('superadmin.offerReport.conversionHint'),
        format: (row: any) => percent(row?.conversion) },
    { key: 'settled_conversion', label: t('superadmin.offerReport.settledConversion'), hint: t('superadmin.offerReport.settledConversionHint'),
        format: (row: any) => percent(row?.settled_conversion) },
    { key: 'accepted_value', label: t('superadmin.offerReport.value'), format: (row: any) => formatAmount(Number(row?.accepted_value ?? 0), 'DKK') },
    { key: 'average_days_to_accept', label: t('superadmin.offerReport.days'), hint: t('superadmin.offerReport.daysHint'),
        format: (row: any) => days(row?.average_days_to_accept) },
])

let seq = 0
async function load() {
    const mine = ++seq
    state.loading = true
    state.error = ''
    try {
        const response = await orderService.getOfferReport({ from: props.from, to: props.to })
        if (mine !== seq) return
        state.total = response?.data?.total ?? null
        state.sellers = response?.data?.sellers ?? []
    } catch (error: any) {
        if (mine !== seq) return
        state.error = error?.message || t('superadmin.dataTable.errorTitle')
    }
    if (mine === seq) state.loading = false
}

watch(() => [props.from, props.to], load)
onMounted(load)
</script>
