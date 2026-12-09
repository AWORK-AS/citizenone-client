<template>
    <div>
            

            

            <div class="space-y-5">
                <Alert type="danger" :text="state.error?.message"
                    v-if="state.error?.message && state.error.message.length > 0" />

                <!-- Filter -->
                <div class="bg-white border border-surface-200 rounded-xl p-5 shadow-sm">
                    <div class="flex flex-wrap items-center gap-2 mb-4">
                        <button type="button" v-for="preset in presets" :key="preset.key"
                            @click="applyPreset(preset.key); fetchReport()"
                            class="rounded-full border px-3 py-1 text-[13px] transition"
                            :class="state.preset === preset.key
                                ? 'border-primary bg-primary/5 text-primary'
                                : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700'">
                            {{ preset.label }}
                        </button>
                    </div>
                    <div class="flex flex-wrap items-end gap-4">
                        <div class="space-y-1">
                            <FormLabel for="from_date" :label="$t('managementEconomy.fromDate')" />
                            <FormDateField id="from_date" name="from_date"
                                :placeholder="$t('managementEconomy.fromDate')" v-model="state.filter.from_date" />
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="to_date" :label="$t('managementEconomy.toDate')" />
                            <FormDateField id="to_date" name="to_date" :placeholder="$t('managementEconomy.toDate')"
                                v-model="state.filter.to_date" />
                        </div>
                        <div class="space-y-1 w-56" v-if="state.departmentOptions.length">
                            <FormLabel for="department_uuid" :label="$t('managementEconomy.department')" />
                            <FormSelect id="department_uuid" :options="state.departmentOptions"
                                :placeholder="$t('managementEconomy.allDepartments')"
                                v-model="state.filter.department_uuid" />
                        </div>
                        <FormButton buttonStyle="primary" @click="fetchReport" :disabled="state.isLoading">
                            <Icon name="ph:chart-bar" class="w-4 h-4" />
                            {{ $t('managementEconomy.generate') }}
                        </FormButton>
                        <FormButton buttonStyle="action" @click="exportCsv"
                            v-if="state.hasFetched && state.economy.coordinators?.length">
                            <Icon name="ph:file-arrow-down" class="w-4 h-4" />
                            {{ $t('managementEconomy.exportCsv') }}
                        </FormButton>
                    </div>
                </div>

                <LoadingSpinner :isActive="state.isLoading">
                    <div v-if="!state.hasFetched"
                        class="bg-white border border-surface-200 rounded-xl p-12 text-center shadow-sm">
                        <Icon name="ph:chart-bar" class="w-12 h-12 text-slate-300 mx-auto mb-3" />
                        <p class="text-slate-400 text-sm">{{ $t('managementEconomy.selectPeriod') }}</p>
                    </div>

                    <div v-else>
                        <!-- KPI -->
                        <div class="grid grid-cols-2 md:grid-cols-3 gap-4 mb-5">
                            <div class="bg-white border border-surface-200 rounded-xl p-4 shadow-sm">
                                <p class="text-xs text-slate-400 uppercase tracking-wide">
                                    {{ $t('managementEconomy.allocatedRevenue') }}
                                </p>
                                <p class="text-2xl font-bold text-slate-900 mt-1">
                                    {{ formatAmount(state.economy.total_revenue) }}
                                </p>
                            </div>
                            <div class="bg-white border border-surface-200 rounded-xl p-4 shadow-sm">
                                <p class="text-xs text-slate-400 uppercase tracking-wide">
                                    {{ $t('managementEconomy.interventions') }}
                                </p>
                                <p class="text-2xl font-bold text-secondary mt-1">{{ state.economy.case_count }}</p>
                            </div>
                            <div class="bg-white border border-surface-200 rounded-xl p-4 shadow-sm">
                                <p class="text-xs text-slate-400 uppercase tracking-wide">
                                    {{ $t('managementEconomy.coordinators') }}
                                </p>
                                <p class="text-2xl font-bold text-[#2dbab2] mt-1">
                                    {{ coordinatorCount }}
                                </p>
                            </div>
                        </div>

                        <!-- Chart -->
                        <div v-if="state.economy.coordinators?.length"
                            class="bg-white border border-surface-200 rounded-xl shadow-sm p-5">
                            <h3 class="text-sm font-semibold text-slate-900">
                                {{ $t('managementEconomy.coordinatorSplit') }}
                            </h3>
                            <p class="mt-1 mb-4 text-xs text-slate-500">{{ $t('managementEconomy.revenueHint') }}</p>
                            <ClientOnly>
                                <VChart :option="economyChartOption" style="height: 340px; width: 100%;" autoresize />
                            </ClientOnly>

                            <div class="mt-5 overflow-x-auto">
                                <table class="min-w-full text-sm">
                                    <thead>
                                        <tr class="border-b border-surface-200 text-left text-xs uppercase tracking-wide text-slate-400">
                                            <th class="py-2 pr-4 font-medium">{{ $t('managementEconomy.coordinator') }}</th>
                                            <th class="py-2 px-4 font-medium text-right">{{ $t('managementEconomy.primary') }}</th>
                                            <th class="py-2 px-4 font-medium text-right">{{ $t('managementEconomy.secondary') }}</th>
                                            <th class="py-2 px-4 font-medium text-right">{{ $t('managementEconomy.total') }}</th>
                                            <th class="py-2 px-4 font-medium text-right">{{ $t('managementEconomy.primaryCases') }}</th>
                                            <th class="py-2 px-4 font-medium text-right">{{ $t('managementEconomy.secondaryCases') }}</th>
                                            <th class="py-2 pl-4 font-medium text-right">{{ $t('managementEconomy.interventions') }}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr v-for="row in state.economy.coordinators" :key="row.consultant_uuid ?? 'unassigned'"
                                            class="border-b border-surface-100 last:border-0">
                                            <td class="py-2 pr-4 text-slate-900"
                                                :class="{ 'italic text-slate-500': !row.consultant_uuid }">
                                                {{ coordinatorName(row) }}
                                            </td>
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap">{{ formatAmount(row.primary_revenue) }}</td>
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap">{{ formatAmount(row.secondary_revenue) }}</td>
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap font-semibold">{{ formatAmount(row.total_revenue) }}</td>
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap">{{ row.primary_cases ?? 0 }}</td>
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap">{{ row.secondary_cases ?? 0 }}</td>
                                            <td class="py-2 pl-4 text-right tabular-nums whitespace-nowrap">{{ row.case_count ?? 0 }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div v-else class="bg-white border border-surface-200 rounded-xl p-12 text-center shadow-sm">
                            <p class="text-slate-400 text-sm">{{ $t('managementEconomy.noData') }}</p>
                        </div>

                        <!-- Per department: only worth showing when there is more than one -->
                        <div v-if="showDepartments"
                            class="bg-white border border-surface-200 rounded-xl shadow-sm p-5 mt-5">
                            <h3 class="text-sm font-semibold text-slate-900">
                                {{ $t('managementEconomy.departmentSplit') }}
                            </h3>
                            <p class="mt-1 mb-4 text-xs text-slate-500">{{ $t('managementEconomy.departmentHint') }}</p>
                            <div class="overflow-x-auto">
                                <table class="min-w-full text-sm">
                                    <thead>
                                        <tr class="border-b border-surface-200 text-left text-xs uppercase tracking-wide text-slate-400">
                                            <th class="py-2 pr-4 font-medium">{{ $t('managementEconomy.department') }}</th>
                                            <th class="py-2 px-4 font-medium text-right">{{ $t('managementEconomy.allocatedRevenue') }}</th>
                                            <th class="py-2 pl-4 font-medium text-right">{{ $t('managementEconomy.interventions') }}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr v-for="row in state.economy.departments" :key="row.department_uuid ?? 'none'"
                                            class="border-b border-surface-100 last:border-0">
                                            <td class="py-2 pr-4">
                                                <button type="button" v-if="row.department_uuid"
                                                    class="text-primary hover:underline"
                                                    @click="state.filter.department_uuid = row.department_uuid">
                                                    {{ row.department_name }}
                                                </button>
                                                <span v-else class="italic text-slate-500">{{ $t('managementEconomy.noDepartment') }}</span>
                                            </td>
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap">{{ formatAmount(row.revenue) }}</td>
                                            <td class="py-2 pl-4 text-right tabular-nums whitespace-nowrap">{{ row.case_count }}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </LoadingSpinner>
            </div>
        
    </div>
</template>

<script setup lang="ts">
import { socialWelfareService } from '@/components/api/user/SocialWelfareService'
import { departmentService } from '@/components/api/user/DepartmentService'
import { useAmountFormatter } from '@/composables/amountFormatter'
import { useEconomyPeriod } from '@/composables/economyPeriod'
import { useUserStore } from '@/store/user'
import { useI18n } from 'vue-i18n'
import type { Error } from '@/types'

const { formatAmount } = useAmountFormatter()
const { presetRange, matchPreset } = useEconomyPeriod()
const { t } = useI18n()
const userStore = useUserStore() as any

// The screen opens on the running month with the figures already fetched: the
// old empty state asked for two dates before it would say anything at all.
onMounted(() => {
    if (!userStore.getUser?.pages?.some((page: any) => page.name === 'Management & Economy')) {
        navigateTo('/overview')

        return
    }

    applyPreset('thisMonth')
    fetchReport()
    fetchDepartments()
})

const presets = computed(() => [
    { key: 'thisMonth', label: t('managementEconomy.presetThisMonth') },
    { key: 'lastMonth', label: t('managementEconomy.presetLastMonth') },
    { key: 'thisYear', label: t('managementEconomy.presetThisYear') },
])

const state = reactive({
    error: {} as Error,
    hasFetched: false,
    isLoading: false,
    economy: { total_revenue: 0, case_count: 0, coordinators: [] as any[], departments: [] as any[] },
    preset: 'thisMonth' as string,
    filter: { from_date: '', to_date: '', department_uuid: null as string | null },
    departmentOptions: [] as Array<{ value: string; label: string }>,
})

// "Unassigned" is the cases nobody coordinates, not a person: it is not counted.
const coordinatorCount = computed(() =>
    (state.economy.coordinators ?? []).filter((c: any) => c.consultant_uuid).length)

function coordinatorName(row: any): string {
    return row.consultant_uuid ? row.consultant_name : t('managementEconomy.unassigned')
}

// With one department, or with one picked in the filter, the split says nothing new.
const showDepartments = computed(() => !state.filter.department_uuid
    && (state.economy.departments ?? []).some((d: any) => d.department_uuid)
    && (state.economy.departments ?? []).length > 1)

// Picking or clearing a department redraws straight away, like the presets.
watch(() => state.filter.department_uuid, () => {
    if (state.hasFetched) fetchReport()
})

async function fetchDepartments() {
    try {
        const response = await departmentService.getAllDepartments({})
        // The list starts with a made-up "All departments" row (uuid "all-departments"); the empty
        // choice already means that, and the report only takes a real department uuid.
        state.departmentOptions = (response?.data ?? [])
            .filter((d: any) => d.uuid && d.uuid !== 'all-departments' && String(d.name ?? '').trim() !== '')
            .map((d: any) => ({ value: d.uuid, label: d.name }))
    } catch {
        state.departmentOptions = []
    }
}

function applyPreset(key: string) {
    const range = presetRange(key)

    state.preset = key
    state.filter.from_date = range.from
    state.filter.to_date = range.to
}

watch(() => [state.filter.from_date, state.filter.to_date], () => {
    state.preset = matchPreset(state.filter.from_date, state.filter.to_date)
})

const economyChartOption = computed(() => {
    const names = state.economy.coordinators.map((c: any) => coordinatorName(c))
    return {
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        legend: { bottom: 0, icon: 'roundRect' },
        // Rotated names need room, or they run into the legend.
        grid: { left: 70, right: 20, top: 20, bottom: names.length > 4 ? 90 : 50 },
        xAxis: { type: 'category', data: names, axisLabel: { interval: 0, rotate: names.length > 4 ? 25 : 0 } },
        yAxis: { type: 'value' },
        series: [
            {
                name: t('managementEconomy.primary'),
                type: 'bar', stack: 'total', itemStyle: { color: '#1b6d8a' },
                data: state.economy.coordinators.map((c: any) => c.primary_revenue),
            },
            {
                name: t('managementEconomy.secondary'),
                type: 'bar', stack: 'total', itemStyle: { color: '#2dbab2' },
                data: state.economy.coordinators.map((c: any) => c.secondary_revenue),
            },
        ],
    }
})

// Client-side CSV of the coordinator split — a quick step before full Power BI.
function exportCsv() {
    const coordinators = state.economy.coordinators ?? []
    const header = [
        t('managementEconomy.coordinators'),
        t('managementEconomy.primary'),
        t('managementEconomy.secondary'),
        t('managementEconomy.total'),
        t('managementEconomy.primaryCases'),
        t('managementEconomy.secondaryCases'),
        t('managementEconomy.interventions'),
    ]
    const rows: any[] = coordinators.map((c: any) => {
        const primary = Number(c.primary_revenue ?? 0)
        const secondary = Number(c.secondary_revenue ?? 0)
        return [coordinatorName(c), primary, secondary, primary + secondary,
            c.primary_cases ?? 0, c.secondary_cases ?? 0, c.case_count ?? 0]
    })
    rows.push([
        t('managementEconomy.allocatedRevenue'),
        coordinators.reduce((s: number, c: any) => s + Number(c.primary_revenue ?? 0), 0),
        coordinators.reduce((s: number, c: any) => s + Number(c.secondary_revenue ?? 0), 0),
        Number(state.economy.total_revenue ?? 0),
        '', '', state.economy.case_count ?? 0,
    ])
    // Semicolon-delimited + UTF-8 BOM so Danish characters open correctly in Excel.
    const csv = [header, ...rows]
        .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(';'))
        .join('\r\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `koordinator-split_${state.filter.from_date || 'start'}_${state.filter.to_date || 'slut'}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
}

async function fetchReport() {
    state.error = {} as Error
    state.isLoading = true
    try {
        const response = await socialWelfareService.getCoordinatorEconomy({
            from_date: state.filter.from_date,
            to_date: state.filter.to_date,
            ...(state.filter.department_uuid ? { department_uuid: state.filter.department_uuid } : {}),
        })
        state.economy = response?.data ?? response ?? { total_revenue: 0, case_count: 0, coordinators: [], departments: [] }
        state.hasFetched = true
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}
</script>
