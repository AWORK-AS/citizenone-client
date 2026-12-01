<template>
    <div>
        <NuxtLayout name="superadmin">

            <Head>
                <Title>{{ $t('superadmin.customerHealth.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>
            <template #header>{{ $t('superadmin.customerHealth.title') }}</template>

            <div class="p-1 space-y-5">

                <ModulesSuperadminDashboardTab />

                <ModulesSuperadminPageHeader :title="$t('superadmin.customerHealth.title')"
                    :subtitle="$t('superadmin.customerHealth.subtitle')" />

                <Alert type="danger" :text="state.error" v-if="state.error" />

                <LoadingSpinner :isActive="state.isLoading">
                    <template v-if="state.data">
                        <!-- Summary -->
                        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <div class="bg-white border border-line rounded-xl p-4">
                                <p class="text-[12px] font-medium text-ink-muted">{{ $t('superadmin.customerHealth.summary.payingActive') }}</p>
                                <p class="text-[24px] font-bold text-ink mt-1 tabular-nums">
                                    {{ state.data.summary.paying_active_7 }}
                                    <span class="text-[14px] font-medium text-ink-muted">/ {{ state.data.summary.paying }}</span>
                                </p>
                                <p class="text-[12px] text-ink-body mt-0.5">{{ $t('superadmin.customerHealth.summary.payingActiveHint') }}</p>
                            </div>
                            <div v-for="status in (['red', 'yellow', 'green'] as const)" :key="status"
                                class="bg-white border border-line rounded-xl p-4">
                                <ModulesSuperadminStatusPill :variant="healthVariant(status)"
                                    :label="$t(`superadmin.customerHealth.status.${status}`)" />
                                <p class="text-[24px] font-bold text-ink mt-2 tabular-nums">{{ state.data.summary.health[status] }}</p>
                                <p class="text-[12px] text-ink-body mt-0.5">{{ $t('superadmin.customerHealth.summary.payingCustomers') }}</p>
                            </div>
                        </div>

                        <!-- Which list -->
                        <div class="mt-5 flex flex-wrap gap-2" role="tablist" :aria-label="$t('superadmin.customerHealth.listsLabel')">
                            <button v-for="list in CUSTOMER_LISTS" :key="list" type="button" role="tab"
                                :aria-selected="state.list === list"
                                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors"
                                :class="state.list === list ? 'bg-primary-50 border-primary-200 text-primary' : 'bg-white border-surface-200 text-gray-600 hover:text-gray-900'"
                                @click="state.list = list">
                                {{ $t(`superadmin.customerHealth.lists.${list}.title`) }}
                                <span class="tabular-nums text-ink-muted">{{ (state.data[list] ?? []).length }}</span>
                            </button>
                        </div>
                        <p class="mt-2 text-[12px] text-ink-muted">{{ $t(`superadmin.customerHealth.lists.${state.list}.hint`) }}</p>

                        <div class="mt-3 bg-white border border-line rounded-xl overflow-x-auto">
                            <p v-if="!rows.length" class="p-8 text-center text-sm text-ink-muted">
                                {{ $t('superadmin.customerHealth.empty') }}
                            </p>

                            <!-- New customers: their first steps -->
                            <table v-else-if="state.list === 'onboarding'" class="w-full text-sm">
                                <thead class="bg-surface-subtle text-left text-[12px] text-ink-body">
                                    <tr>
                                        <th class="px-4 py-3 font-medium">{{ $t('superadmin.customerHealth.columns.company') }}</th>
                                        <th class="px-4 py-3 font-medium text-right">{{ $t('superadmin.customerHealth.columns.days') }}</th>
                                        <th v-for="step in STEPS" :key="step" class="px-4 py-3 font-medium">
                                            {{ $t(`superadmin.customerHealth.steps.${step}`) }}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="row in rows" :key="row.uuid" class="border-t border-line">
                                        <td class="px-4 py-3">
                                            <NuxtLink :to="`/superadmin/companies/${row.uuid}/usage`" class="font-semibold text-ink hover:text-primary">{{ row.name }}</NuxtLink>
                                            <ModulesSuperadminStatusPill v-if="row.stalled" class="ml-2" variant="warning"
                                                :label="$t('superadmin.customerHealth.stalled')" />
                                        </td>
                                        <td class="px-4 py-3 text-right tabular-nums">{{ row.days_since_signup }}</td>
                                        <td v-for="step in row.steps" :key="step.key" class="px-4 py-3">
                                            <span v-if="step.at" class="inline-flex items-center gap-1 text-success-ink">
                                                <Icon name="ph:check-circle-fill" class="w-4 h-4" aria-hidden="true" />
                                                {{ $t('superadmin.customerHealth.dayN', { n: step.days_after_signup }) }}
                                            </span>
                                            <span v-else class="text-ink-muted">-</span>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>

                            <!-- Every other list: one row per customer -->
                            <table v-else class="w-full text-sm">
                                <thead class="bg-surface-subtle text-left text-[12px] text-ink-body">
                                    <tr>
                                        <th class="px-4 py-3 font-medium">{{ $t('superadmin.customerHealth.columns.company') }}</th>
                                        <th class="px-4 py-3 font-medium">{{ $t('superadmin.customerHealth.columns.health') }}</th>
                                        <th class="px-4 py-3 font-medium text-right">{{ $t('superadmin.customerHealth.columns.active7') }}</th>
                                        <th class="px-4 py-3 font-medium text-right">{{ $t('superadmin.customerHealth.columns.actions30') }}</th>
                                        <th class="px-4 py-3 font-medium">{{ $t(`superadmin.customerHealth.lists.${state.list}.detail`) }}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="row in rows" :key="row.uuid" class="border-t border-line align-top">
                                        <td class="px-4 py-3">
                                            <NuxtLink :to="`/superadmin/companies/${row.uuid}/usage`" class="font-semibold text-ink hover:text-primary">{{ row.name }}</NuxtLink>
                                        </td>
                                        <td class="px-4 py-3">
                                            <ModulesSuperadminStatusPill :variant="healthVariant(row.health.status)"
                                                :label="$t(`superadmin.customerHealth.status.${row.health.status}`)" />
                                        </td>
                                        <td class="px-4 py-3 text-right tabular-nums">{{ row.users.active_7 }} / {{ row.users.total }}</td>
                                        <td class="px-4 py-3 text-right tabular-nums">
                                            {{ row.actions_30 }}
                                            <span v-if="changeLabel(row.change)" class="ml-1 text-[12px]" :class="changeTone(row.change)">{{ changeLabel(row.change) }}</span>
                                        </td>
                                        <td class="px-4 py-3 text-[13px] text-ink-body">
                                            <template v-if="state.list === 'paid_unused'">
                                                <p v-for="unused in row.unused_apps" :key="unused.app">
                                                    {{ $t('superadmin.customerHealth.unusedApp', { module: $t(`superadmin.customerHealth.modules.${unused.module}`) }) }}
                                                </p>
                                                <p v-if="row.unused_licenses > 0">{{ $t('superadmin.customerHealth.unusedLicenses', { n: row.unused_licenses }) }}</p>
                                            </template>
                                            <template v-else-if="state.list === 'upsell'">
                                                <p v-for="suggestion in row.suggestions" :key="suggestion.module">
                                                    {{ $t(`superadmin.customerHealth.suggestions.${suggestion.code}`, { module: $t(`superadmin.customerHealth.modules.${suggestion.module}`) }) }}
                                                </p>
                                            </template>
                                            <template v-else-if="state.list === 'free_active'">
                                                {{ row.modules_used.map((m: string) => $t(`superadmin.customerHealth.modules.${m}`)).join(', ') || '-' }}
                                            </template>
                                            <template v-else>
                                                <p v-for="reason in row.health.reasons" :key="reason.code">
                                                    {{ $t(`superadmin.customerHealth.reasons.${reason.code}`, { value: reason.value }) }}
                                                </p>
                                                <span v-if="!row.health.reasons.length" class="text-ink-muted">-</span>
                                            </template>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <p class="mt-3 text-[12px] text-ink-muted">{{ $t('superadmin.customerHealth.footnote', { days: state.data.window_days }) }}</p>
                    </template>
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { customerHealthService } from '@/components/api/superadmin/CustomerHealthService'
import { CUSTOMER_LISTS, changeLabel, changeTone, healthVariant, type CustomerList } from '@/composables/customerHealth'

const runtimeConfig = useRuntimeConfig()

const STEPS = ['first_citizen', 'first_journal', 'second_user', 'first_shift'] as const

const state = reactive({
    data: null as any,
    list: 'at_risk' as CustomerList,
    isLoading: false,
    error: '',
})

const rows = computed<any[]>(() => state.data?.[state.list] ?? [])

onMounted(async () => {
    state.isLoading = true
    try {
        const response = await customerHealthService.getOverview()
        state.data = response?.data ?? null
    } catch (error: any) {
        state.error = error?.message ?? ''
    }
    state.isLoading = false
})
</script>
