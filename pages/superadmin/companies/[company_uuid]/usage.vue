<template>
    <div>
        <NuxtLayout name="superadmin">

            <Head>
                <Title>{{ $t('superadmin.customerHealth.usage.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>
            <template #header>{{ $t('superadmin.customerHealth.usage.title') }}</template>

            <div class="p-1 space-y-5">
                <ModulesSuperadminCompanyHeader />

                <Alert v-if="state.error" type="danger" :text="state.error" />

                <LoadingSpinner :isActive="state.isLoading">
                    <template v-if="usage">
                        <!-- Health and why -->
                        <div class="bg-white border border-line rounded-xl p-5">
                            <div class="flex flex-wrap items-center gap-3">
                                <p class="text-[14px] font-semibold text-ink">{{ $t('superadmin.customerHealth.columns.health') }}</p>
                                <ModulesSuperadminStatusPill :variant="healthVariant(usage.health.status)"
                                    :label="$t(`superadmin.customerHealth.status.${usage.health.status}`)" />
                                <ModulesSuperadminStatusPill v-if="!usage.is_paying" variant="info"
                                    :label="$t('superadmin.customerHealth.freeAccount')" :dot="false" />
                            </div>
                            <ul v-if="usage.health.reasons.length" class="mt-3 space-y-1 text-[13px] text-ink-body">
                                <li v-for="reason in usage.health.reasons" :key="reason.code" class="flex items-center gap-2">
                                    <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="reason.level === 'red' ? 'bg-danger' : 'bg-warning'" aria-hidden="true" />
                                    {{ $t(`superadmin.customerHealth.reasons.${reason.code}`, { value: reason.value }) }}
                                </li>
                            </ul>
                            <p v-else class="mt-3 text-[13px] text-ink-muted">{{ $t('superadmin.customerHealth.usage.noConcerns') }}</p>
                        </div>

                        <!-- Key numbers -->
                        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <div class="bg-white border border-line rounded-xl p-4">
                                <p class="text-[12px] font-medium text-ink-muted">{{ $t('superadmin.customerHealth.columns.active7') }}</p>
                                <p class="text-[24px] font-bold text-ink mt-1 tabular-nums">
                                    {{ usage.users.active_7 }} <span class="text-[14px] font-medium text-ink-muted">/ {{ usage.users.total }}</span>
                                </p>
                                <p class="text-[12px] text-ink-body mt-0.5">{{ $t('superadmin.customerHealth.usage.active30', { n: usage.users.active_30 }) }}</p>
                            </div>
                            <div class="bg-white border border-line rounded-xl p-4">
                                <p class="text-[12px] font-medium text-ink-muted">{{ $t('superadmin.customerHealth.columns.actions30') }}</p>
                                <p class="text-[24px] font-bold text-ink mt-1 tabular-nums">{{ usage.actions_30 }}</p>
                                <p class="text-[12px] mt-0.5" :class="changeTone(usage.change)">
                                    {{ changeLabel(usage.change) ? $t('superadmin.customerHealth.usage.vsPrevious', { change: changeLabel(usage.change) }) : $t('superadmin.customerHealth.usage.noPrevious') }}
                                </p>
                            </div>
                            <div class="bg-white border border-line rounded-xl p-4">
                                <p class="text-[12px] font-medium text-ink-muted">{{ $t('superadmin.customerHealth.usage.modulesUsed') }}</p>
                                <p class="text-[24px] font-bold text-ink mt-1 tabular-nums">{{ usage.modules_used.length }}</p>
                                <p class="text-[12px] text-ink-body mt-0.5">{{ $t('superadmin.customerHealth.usage.ofModules', { n: usage.modules.length }) }}</p>
                            </div>
                            <div class="bg-white border border-line rounded-xl p-4">
                                <p class="text-[12px] font-medium text-ink-muted">{{ $t('superadmin.customerHealth.usage.licensesAndNps') }}</p>
                                <p class="text-[24px] font-bold text-ink mt-1 tabular-nums">{{ usage.unused_licenses }}</p>
                                <p class="text-[12px] text-ink-body mt-0.5">
                                    {{ $t('superadmin.customerHealth.usage.unusedLicensesLabel') }}
                                    · NPS {{ usage.nps ?? '-' }}
                                </p>
                            </div>
                        </div>

                        <!-- The last 30 days -->
                        <div class="bg-white border border-line rounded-xl p-5">
                            <p class="text-[14px] font-semibold text-ink">{{ $t('superadmin.customerHealth.usage.dailyTitle') }}</p>
                            <div class="mt-4 flex items-end gap-1 h-28" role="img"
                                :aria-label="$t('superadmin.customerHealth.usage.dailyLabel', { total: usage.actions_30 })">
                                <div v-for="(day, index) in usage.daily" :key="day.date" class="flex-1 h-full flex items-end"
                                    :title="`${day.date}: ${day.count}`">
                                    <div class="w-full rounded-t bg-primary/70" :style="{ height: `${Math.max(heights[index], day.count ? 4 : 1)}%` }" />
                                </div>
                            </div>
                            <div class="mt-1 flex justify-between text-[11px] text-ink-muted tabular-nums">
                                <span>{{ usage.daily[0]?.date }}</span>
                                <span>{{ usage.daily[usage.daily.length - 1]?.date }}</span>
                            </div>
                        </div>

                        <!-- Module by module -->
                        <div class="bg-white border border-line rounded-xl overflow-x-auto">
                            <table class="w-full text-sm">
                                <thead class="bg-surface-subtle text-left text-[12px] text-ink-body">
                                    <tr>
                                        <th class="px-4 py-3 font-medium">{{ $t('superadmin.customerHealth.usage.module') }}</th>
                                        <th class="px-4 py-3 font-medium text-right">{{ $t('superadmin.customerHealth.usage.last30') }}</th>
                                        <th class="px-4 py-3 font-medium text-right">{{ $t('superadmin.customerHealth.usage.previous30') }}</th>
                                        <th class="px-4 py-3 font-medium text-right">{{ $t('superadmin.customerHealth.usage.change') }}</th>
                                        <th class="px-4 py-3 font-medium">{{ $t('superadmin.customerHealth.usage.app') }}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="module in usage.modules" :key="module.key" class="border-t border-line"
                                        :class="module.last_30 === 0 && module.previous_30 === 0 ? 'text-ink-muted' : 'text-ink'">
                                        <td class="px-4 py-3 font-medium">{{ $t(`superadmin.customerHealth.modules.${module.key}`) }}</td>
                                        <td class="px-4 py-3 text-right tabular-nums">{{ module.last_30 }}</td>
                                        <td class="px-4 py-3 text-right tabular-nums">{{ module.previous_30 }}</td>
                                        <td class="px-4 py-3 text-right tabular-nums" :class="changeTone(module.change)">{{ changeLabel(module.change) || '-' }}</td>
                                        <td class="px-4 py-3 text-[13px]">
                                            <template v-if="module.app">
                                                <ModulesSuperadminStatusPill v-if="module.app_paid"
                                                    :variant="module.last_30 > 0 ? 'success' : 'warning'"
                                                    :label="module.last_30 > 0 ? $t('superadmin.customerHealth.usage.paidUsed') : $t('superadmin.customerHealth.usage.paidUnused')" />
                                                <span v-else class="text-ink-muted">{{ $t('superadmin.customerHealth.usage.notBought') }}</span>
                                            </template>
                                            <span v-else class="text-ink-muted">{{ $t('superadmin.customerHealth.usage.core') }}</span>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <!-- Getting started -->
                        <div class="bg-white border border-line rounded-xl p-5">
                            <p class="text-[14px] font-semibold text-ink">{{ $t('superadmin.customerHealth.usage.onboardingTitle') }}</p>
                            <p class="text-[12px] text-ink-muted mt-0.5">{{ $t('superadmin.customerHealth.usage.signedUp', { n: usage.onboarding.days_since_signup }) }}</p>
                            <ol class="mt-3 grid gap-2 sm:grid-cols-4">
                                <li v-for="step in usage.onboarding.steps" :key="step.key"
                                    class="rounded-lg border px-3 py-2 text-[13px]"
                                    :class="step.at ? 'border-success-line bg-success-soft text-success-ink' : 'border-line text-ink-muted'">
                                    <p class="font-semibold">{{ $t(`superadmin.customerHealth.steps.${step.key}`) }}</p>
                                    <p class="text-[12px]">
                                        {{ step.at ? $t('superadmin.customerHealth.dayN', { n: step.days_after_signup }) : $t('superadmin.customerHealth.notYet') }}
                                    </p>
                                </li>
                            </ol>
                        </div>

                        <p class="text-[12px] text-ink-muted">{{ $t('superadmin.customerHealth.privacyNote') }}</p>
                    </template>
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { customerHealthService } from '@/components/api/superadmin/CustomerHealthService'
import { barHeights, changeLabel, changeTone, healthVariant } from '@/composables/customerHealth'

const runtimeConfig = useRuntimeConfig()
const route = useRoute()
const companyUuid = String(route.params.company_uuid ?? '')

const state = reactive({
    usage: null as any,
    isLoading: false,
    error: '',
})

const usage = computed<any>(() => state.usage)
const heights = computed<number[]>(() => barHeights(state.usage?.daily ?? []))

onMounted(async () => {
    state.isLoading = true
    try {
        const response = await customerHealthService.getCompanyUsage(companyUuid)
        state.usage = response?.data ?? null
    } catch (error: any) {
        state.error = error?.message ?? ''
    }
    state.isLoading = false
})
</script>
