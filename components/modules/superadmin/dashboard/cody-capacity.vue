<template>
    <section class="mt-8" data-testid="funnel-cody-capacity">
        <h2 class="text-[17px] font-semibold text-ink">{{ $t('superadmin.funnel.codyCapacity.title') }}</h2>
        <p class="text-sm text-ink-body mt-0.5 max-w-2xl">{{ $t('superadmin.funnel.codyCapacity.subtitle') }}</p>

        <div class="mt-4 grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
            <div class="bg-white border border-line rounded-xl p-4">
                <div class="flex flex-wrap items-baseline justify-between gap-2">
                    <p class="text-[14px] font-semibold text-ink">{{ $t('superadmin.funnel.codyCapacity.purchases') }}</p>
                    <p class="text-[13px] text-ink-body tabular-nums">
                        {{ $t('superadmin.funnel.codyCapacity.totals', { purchases: report.totals.purchases, companies: report.totals.companies }) }}
                        <span v-if="showMoney" class="font-semibold text-ink">· {{ kr(report.totals.paid_ore) }}</span>
                    </p>
                </div>
                <div class="mt-3 overflow-x-auto">
                    <table class="w-full text-sm">
                        <thead class="text-left text-[12px] text-ink-body">
                            <tr>
                                <th class="py-2 pr-3 font-medium">{{ $t('superadmin.funnel.codyCapacity.date') }}</th>
                                <th class="py-2 pr-3 font-medium">{{ $t('superadmin.funnel.codyCapacity.company') }}</th>
                                <th class="py-2 px-2 font-medium">{{ $t('superadmin.funnel.codyCapacity.how') }}</th>
                                <th v-if="showMoney" class="py-2 px-2 font-medium text-right">{{ $t('superadmin.funnel.codyCapacity.paid') }}</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-line">
                            <tr v-if="!report.purchases.length">
                                <td :colspan="showMoney ? 4 : 3" class="py-4 text-center text-ink-muted">{{ $t('superadmin.funnel.codyCapacity.noPurchases') }}</td>
                            </tr>
                            <tr v-for="(row, index) in report.purchases" :key="index">
                                <td class="py-2 pr-3 text-ink whitespace-nowrap">{{ row.purchased_at ? moment(row.purchased_at).format('D. MMM YYYY') : '-' }}</td>
                                <td class="py-2 pr-3 text-ink">
                                    <NuxtLink v-if="row.company_uuid" :to="`/superadmin/companies/${row.company_uuid}/overview`" class="hover:underline">{{ row.company }}</NuxtLink>
                                    <template v-else>-</template>
                                </td>
                                <td class="py-2 px-2 text-ink-body">{{ $t(`superadmin.funnel.codyCapacity.${row.source === 'auto_reload' ? 'auto' : 'manual'}`) }}</td>
                                <td v-if="showMoney" class="py-2 px-2 text-right tabular-nums">{{ kr(row.paid_ore) }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="bg-white border border-line rounded-xl p-4">
                <p class="text-[14px] font-semibold text-ink">{{ $t('superadmin.funnel.codyCapacity.nearLimit') }}</p>
                <div class="mt-3 overflow-x-auto">
                    <table class="w-full text-sm">
                        <thead class="text-left text-[12px] text-ink-body">
                            <tr>
                                <th class="py-2 pr-3 font-medium">{{ $t('superadmin.funnel.codyCapacity.company') }}</th>
                                <th v-for="col in COLUMNS" :key="col" class="py-2 px-2 font-medium text-right">{{ $t(`superadmin.funnel.codyCapacity.columns.${col}`) }}</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-line">
                            <tr v-if="!report.companies.length">
                                <td :colspan="COLUMNS.length + 1" class="py-4 text-center text-ink-muted">{{ $t('superadmin.funnel.codyCapacity.noUse') }}</td>
                            </tr>
                            <tr v-for="row in report.companies" :key="row.uuid">
                                <td class="py-2 pr-3 text-ink">
                                    <NuxtLink :to="`/superadmin/companies/${row.uuid}/overview`" class="hover:underline">{{ row.name }}</NuxtLink>
                                    <span v-if="row.has_balance" class="ml-2 text-[11px] text-ink-muted">{{ $t('superadmin.funnel.codyCapacity.hasBalance') }}</span>
                                </td>
                                <td class="py-2 px-2 text-right tabular-nums">{{ row.seats }}</td>
                                <td class="py-2 px-2 text-right tabular-nums whitespace-nowrap">{{ row.peak_day }} / {{ row.company_limit }}</td>
                                <td class="py-2 px-2 text-right tabular-nums whitespace-nowrap">{{ row.peak_person }} / {{ row.user_limit }}</td>
                                <td class="py-2 px-2 text-right tabular-nums">{{ row.days_near }}</td>
                                <td class="py-2 px-2 text-right tabular-nums" :class="row.days_full > 0 ? 'font-semibold text-ink' : ''">{{ row.days_full }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
        <p class="mt-2 text-[12px] text-ink-muted max-w-3xl">{{ $t('superadmin.funnel.codyCapacity.footnote') }}</p>
    </section>
</template>

<script setup lang="ts">
// Who bought extra Cody AI capacity, and which companies come near the day's included answers.
// GET /superadmin/analytics/cody-capacity. The amounts are null without view_financials.
import moment from 'moment'

const props = defineProps<{ report: any }>()

const COLUMNS = ['seats', 'peakDay', 'peakPerson', 'daysNear', 'daysFull'] as const

const showMoney = computed(() => props.report.totals.paid_ore !== null)

function kr(ore: number | null): string {
    return new Intl.NumberFormat('da-DK', { style: 'currency', currency: 'DKK' }).format((ore ?? 0) / 100)
}
</script>
