<template>
    <section class="mb-8" aria-labelledby="mrr-by-method">
        <div class="flex items-center gap-2 mb-1">
            <div class="w-2 h-6 rounded-full bg-accent"></div>
            <h2 id="mrr-by-method" class="text-[15px] font-semibold text-ink">{{ $t('superadmin.finance.byMethod.title') }}</h2>
        </div>
        <p class="text-[12px] text-ink-muted mb-4">{{ $t('superadmin.finance.byMethod.subtitle') }}</p>

        <Alert v-if="state.error" type="danger" :text="state.error" />

        <div v-if="state.isLoading" class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-hidden="true">
            <div v-for="n in 4" :key="n" class="h-24 rounded-xl bg-white border border-line animate-pulse" />
        </div>

        <template v-else-if="state.data">
            <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <button v-for="group in state.data.groups" :key="group.key" type="button"
                    class="text-left bg-white border rounded-xl p-4 transition-colors"
                    :class="state.open === group.key ? 'border-primary-200 ring-2 ring-primary/10' : 'border-line hover:border-line-strong'"
                    :aria-pressed="state.open === group.key"
                    @click="state.open = state.open === group.key ? null : group.key">
                    <p class="flex items-center gap-1.5 text-[12px] font-medium text-ink-muted">
                        <Icon :name="ICONS[group.key]" class="w-3.5 h-3.5" aria-hidden="true" />
                        {{ $t(`superadmin.finance.byMethod.groups.${group.key}`) }}
                    </p>
                    <p class="text-[22px] font-bold text-ink mt-1 tabular-nums">{{ formatAmount(group.mrr) }}</p>
                    <p class="text-[12px] text-ink-body mt-0.5 tabular-nums">
                        {{ $t('superadmin.finance.byMethod.customers', { n: group.count }) }} · {{ group.share }} %
                    </p>
                </button>
            </div>

            <div v-if="openGroup" class="mt-3 bg-white border border-line rounded-xl overflow-x-auto">
                <p v-if="!openGroup.companies.length" class="p-6 text-center text-sm text-ink-muted">
                    {{ $t('superadmin.finance.byMethod.none') }}
                </p>
                <table v-else class="w-full text-sm">
                    <thead class="bg-surface-subtle text-left text-[12px] text-ink-body">
                        <tr>
                            <th class="px-4 py-3 font-medium">{{ $t('superadmin.finance.byMethod.company') }}</th>
                            <th class="px-4 py-3 font-medium text-right">MRR</th>
                            <th class="px-4 py-3 font-medium">{{ $t('superadmin.finance.byMethod.collecting') }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="company in openGroup.companies" :key="company.company_uuid" class="border-t border-line">
                            <td class="px-4 py-2.5">
                                <NuxtLink :to="`/superadmin/companies/${company.company_uuid}/overview`" class="font-semibold text-ink hover:text-primary">
                                    {{ company.company_name }}
                                </NuxtLink>
                            </td>
                            <td class="px-4 py-2.5 text-right tabular-nums">{{ formatAmount(company.mrr) }}</td>
                            <td class="px-4 py-2.5">
                                <ModulesSuperadminStatusPill :variant="company.is_collecting ? 'success' : 'danger'"
                                    :label="company.is_collecting ? $t('superadmin.finance.byMethod.yes') : $t('superadmin.finance.byMethod.failing')" />
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <p class="mt-2 text-[12px] text-ink-muted tabular-nums">
                {{ $t('superadmin.finance.byMethod.total', { amount: formatAmount(state.data.total_mrr) }) }}
            </p>
        </template>
    </section>
</template>

<script setup lang="ts">
/**
 * Who pays by card, and how much of the run rate that is. Real contract MRR
 * from the API (RecurringRevenueService::byPaymentMethod), not an estimate.
 * Click a tile to see the customers in it.
 */
import { financeService } from '@/components/api/superadmin/FinanceService'

// MRR is kept in DKK. The shared formatter labels English as EUR (#153), which
// would put a wrong currency on these amounts, so they are formatted as DKK
// here like the rest of the finance page.
function formatAmount(value: number) {
    return new Intl.NumberFormat('da-DK', { style: 'currency', currency: 'DKK', maximumFractionDigits: 0 }).format(value || 0)
}

const ICONS: Record<string, string> = {
    card: 'ph:credit-card',
    invoice: 'ph:bank',
    leverandorservice: 'ph:arrows-clockwise',
    economic: 'ph:file-text',
}

const state = reactive({
    data: null as any,
    open: 'card' as string | null,
    isLoading: true,
    error: '',
})

const openGroup = computed(() => state.data?.groups?.find((group: any) => group.key === state.open) ?? null)

onMounted(async () => {
    try {
        const response = await financeService.getPaymentMethods()
        state.data = response?.data ?? null
    } catch (error: any) {
        state.error = error?.message ?? ''
    }
    state.isLoading = false
})
</script>
