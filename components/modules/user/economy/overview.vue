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
                        <FormButton buttonStyle="action" @click="exportCasesCsv"
                            v-if="state.hasFetched && state.economy.cases?.length">
                            <Icon name="ph:file-arrow-down" class="w-4 h-4" />
                            {{ $t('managementEconomy.exportCases') }}
                        </FormButton>
                        <FormButton buttonStyle="action" @click="exportCsv"
                            v-if="state.hasFetched && state.economy.coordinators?.length">
                            <Icon name="ph:file-arrow-down" class="w-4 h-4" />
                            {{ $t('managementEconomy.exportCsv') }}
                        </FormButton>
                    </div>
                    <!-- Case status: none picked means all -->
                    <div class="flex flex-wrap items-center gap-2 mt-4">
                        <span class="text-xs text-slate-500 mr-1">{{ $t('managementEconomy.statusFilter') }}</span>
                        <button type="button" v-for="status in STATUSES" :key="status"
                            @click="toggleStatus(status)"
                            class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] transition"
                            :class="state.filter.statuses.includes(status)
                                ? 'border-primary bg-primary/5 text-primary'
                                : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-700'">
                            <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: STATUS_COLORS[status] }" />
                            {{ statusLabel(status) }}
                            <span class="tabular-nums text-slate-400" v-if="state.hasFetched && !state.filter.statuses.length">
                                {{ state.economy.status_counts?.[status] ?? 0 }}
                            </span>
                        </button>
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
                            <p class="mt-1 text-xs text-slate-500">{{ $t('managementEconomy.revenueHint') }}</p>
                            <div class="flex items-center gap-2 mt-3 mb-4 text-[13px]">
                                <span class="text-xs text-slate-500">{{ $t('managementEconomy.colourBy') }}</span>
                                <button type="button" v-for="mode in ['role', 'status']" :key="mode"
                                    @click="state.colourBy = mode"
                                    class="rounded-full border px-3 py-0.5 transition"
                                    :class="state.colourBy === mode
                                        ? 'border-primary bg-primary/5 text-primary'
                                        : 'border-slate-200 text-slate-500 hover:border-slate-300'">
                                    {{ mode === 'role' ? $t('managementEconomy.colourByRole') : $t('managementEconomy.colourByStatus') }}
                                </button>
                                <span class="ml-auto text-xs text-slate-400">{{ $t('managementEconomy.clickHint') }}</span>
                            </div>
                            <ClientOnly>
                                <VChart :option="economyChartOption" style="height: 340px; width: 100%; cursor: pointer;" autoresize
                                    @click="onChartClick" />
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
                                            <td class="py-2 pr-4">
                                                <button type="button" class="text-left hover:underline"
                                                    :class="row.consultant_uuid ? 'text-slate-900' : 'italic text-slate-500'"
                                                    @click="showCases({ coordinator: row })">
                                                    {{ coordinatorName(row) }}
                                                </button>
                                            </td>
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap">
                                                <button type="button" class="hover:underline" @click="showCases({ coordinator: row, role: 'primary' })">{{ formatAmount(row.primary_revenue) }}</button>
                                            </td>
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap">
                                                <button type="button" class="hover:underline" @click="showCases({ coordinator: row, role: 'secondary' })">{{ formatAmount(row.secondary_revenue) }}</button>
                                            </td>
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap font-semibold">
                                                <button type="button" class="hover:underline" @click="showCases({ coordinator: row })">{{ formatAmount(row.total_revenue) }}</button>
                                            </td>
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap">
                                                <button type="button" class="hover:underline" @click="showCases({ coordinator: row, role: 'primary' })">{{ row.primary_cases ?? 0 }}</button>
                                            </td>
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap">
                                                <button type="button" class="hover:underline" @click="showCases({ coordinator: row, role: 'secondary' })">{{ row.secondary_cases ?? 0 }}</button>
                                            </td>
                                            <td class="py-2 pl-4 text-right tabular-nums whitespace-nowrap">
                                                <button type="button" class="hover:underline" @click="showCases({ coordinator: row })">{{ row.case_count ?? 0 }}</button>
                                            </td>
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
                                            <td class="py-2 px-4 text-right tabular-nums whitespace-nowrap">
                                                <button type="button" class="hover:underline" @click="showCases({ department: row })">{{ formatAmount(row.revenue) }}</button>
                                            </td>
                                            <td class="py-2 pl-4 text-right tabular-nums whitespace-nowrap">
                                                <button type="button" class="hover:underline" @click="showCases({ department: row })">{{ row.case_count }}</button>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <!-- The cases behind the numbers -->
                        <div v-if="state.economy.cases?.length" ref="casesCard"
                            class="bg-white border border-surface-200 rounded-xl shadow-sm p-5 mt-5">
                            <div class="flex flex-wrap items-center gap-2">
                                <h3 class="text-sm font-semibold text-slate-900">
                                    {{ $t('managementEconomy.cases') }} ({{ visibleCases.length }})
                                </h3>
                                <span v-if="state.drill" class="inline-flex items-center gap-1 rounded-full bg-primary/5 border border-primary px-3 py-0.5 text-[13px] text-primary">
                                    {{ drillLabel }}
                                    <button type="button" @click="state.drill = null" :aria-label="$t('managementEconomy.showAllCases')">
                                        <Icon name="ph:x" class="w-3.5 h-3.5" />
                                    </button>
                                </span>
                            </div>
                            <div class="mt-4 overflow-x-auto">
                                <table class="min-w-full text-sm">
                                    <thead>
                                        <tr class="border-b border-surface-200 text-left text-xs uppercase tracking-wide text-slate-400">
                                            <th class="py-2 pr-4 font-medium">{{ $t('managementEconomy.case') }}</th>
                                            <th class="py-2 px-4 font-medium">{{ $t('managementEconomy.status') }}</th>
                                            <th class="py-2 px-4 font-medium">{{ $t('managementEconomy.primary') }}</th>
                                            <th class="py-2 px-4 font-medium">{{ $t('managementEconomy.secondary') }}</th>
                                            <th class="py-2 px-4 font-medium text-right">{{ $t('managementEconomy.primaryShare') }}</th>
                                            <th class="py-2 pl-4 font-medium text-right">{{ $t('managementEconomy.total') }}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr v-for="row in visibleCases" :key="row.citizen_uuid" class="border-b border-surface-100 last:border-0">
                                            <td class="py-2 pr-4">
                                                <NuxtLink :to="`/citizens/${row.citizen_uuid}`" class="text-primary hover:underline">{{ row.name }}</NuxtLink>
                                                <span v-if="row.case_number" class="ml-1 text-xs text-slate-400">{{ row.case_number }}</span>
                                                <div class="text-xs text-slate-400">{{ caseDepartments(row) }}</div>
                                            </td>
                                            <td class="py-2 px-4 whitespace-nowrap">
                                                <span class="inline-flex items-center gap-1.5">
                                                    <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: STATUS_COLORS[row.status] }" />
                                                    {{ statusLabel(row.status) }}
                                                </span>
                                                <div class="text-xs text-slate-400">{{ caseDates(row) }}</div>
                                            </td>
                                            <td class="py-2 px-4" :class="{ 'italic text-slate-400': !row.primary_uuid }">
                                                {{ row.primary_name || $t('managementEconomy.unassigned') }}
                                                <div class="text-xs text-slate-400 tabular-nums">{{ formatAmount(row.primary_revenue) }}</div>
                                            </td>
                                            <td class="py-2 px-4">
                                                <template v-if="row.secondary_uuid">
                                                    {{ row.secondary_name }}
                                                    <div class="text-xs text-slate-400 tabular-nums">{{ formatAmount(row.secondary_revenue) }}</div>
                                                </template>
                                                <span v-else class="text-slate-300">–</span>
                                            </td>
                                            <td class="py-2 px-4 text-right tabular-nums">{{ row.primary_split_percentage }} %</td>
                                            <td class="py-2 pl-4 text-right tabular-nums whitespace-nowrap font-semibold">{{ formatAmount(row.revenue) }}</td>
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
    economy: { total_revenue: 0, case_count: 0, coordinators: [] as any[], departments: [] as any[], cases: [] as any[], status_counts: {} as Record<string, number> },
    preset: 'thisMonth' as string,
    filter: { from_date: '', to_date: '', department_uuid: null as string | null, statuses: [] as string[] },
    colourBy: 'role' as 'role' | 'status',
    // What was clicked: the case list below shows only the cases behind it.
    drill: null as null | { coordinator?: any, role?: 'primary' | 'secondary', department?: any, status?: string },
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
        series: state.colourBy === 'status' ? STATUSES.map((status) => ({
            name: statusLabel(status),
            type: 'bar', stack: 'total', itemStyle: { color: STATUS_COLORS[status] },
            data: state.economy.coordinators.map((c: any) => c.status_revenue?.[status] ?? 0),
        })) : [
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

const STATUSES = ['not_started', 'active', 'ending', 'ended']
const STATUS_COLORS: Record<string, string> = {
    not_started: '#94a3b8',
    active: '#1b6d8a',
    ending: '#f59e0b',
    ended: '#2dbab2',
}

function statusLabel(status: string): string {
    return t(`managementEconomy.statuses.${status}`)
}

function toggleStatus(status: string) {
    const picked = state.filter.statuses
    state.filter.statuses = picked.includes(status) ? picked.filter((s) => s !== status) : [...picked, status]
    if (state.hasFetched) fetchReport()
}

const casesCard = ref<HTMLElement | null>(null)

function showCases(drill: NonNullable<typeof state.drill>) {
    state.drill = drill
    nextTick(() => casesCard.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}

// A bar is a coordinator; its part is a role or a status, by the colouring.
function onChartClick(params: any) {
    const coordinator = state.economy.coordinators[params?.dataIndex]
    if (!coordinator) return
    if (state.colourBy === 'status') {
        showCases({ coordinator, status: STATUSES[params.seriesIndex] })
    } else {
        showCases({ coordinator, role: params.seriesIndex === 1 ? 'secondary' : 'primary' })
    }
}

function holds(row: any, uuid: string | null, role?: string): boolean {
    if (role === 'primary') return row.primary_uuid === uuid
    if (role === 'secondary') return uuid !== null && row.secondary_uuid === uuid
    // "Unassigned" is the cases with no primary coordinator.
    return uuid === null ? row.primary_uuid === null : (row.primary_uuid === uuid || row.secondary_uuid === uuid)
}

const visibleCases = computed(() => {
    const drill = state.drill
    const cases = state.economy.cases ?? []
    if (!drill) return cases

    return cases.filter((row: any) => {
        if (drill.coordinator && !holds(row, drill.coordinator.consultant_uuid ?? null, drill.role)) return false
        if (drill.status && row.status !== drill.status) return false
        if (drill.department) {
            const uuid = drill.department.department_uuid
            const inIt = uuid ? row.departments.some((d: any) => d.uuid === uuid) : row.departments.length === 0
            if (!inIt) return false
        }
        return true
    })
})

const drillLabel = computed(() => {
    const drill = state.drill
    if (!drill) return ''
    const parts: string[] = []
    if (drill.coordinator) parts.push(coordinatorName(drill.coordinator))
    if (drill.role) parts.push(t(`managementEconomy.${drill.role}`))
    if (drill.status) parts.push(statusLabel(drill.status))
    if (drill.department) parts.push(drill.department.department_name ?? t('managementEconomy.noDepartment'))
    return parts.join(' · ')
})

function caseDepartments(row: any): string {
    return (row.departments ?? []).map((d: any) => d.name).join(', ')
}

function formatDay(date: string | null): string {
    return date ? new Date(date).toLocaleDateString('da-DK') : ''
}

function caseDates(row: any): string {
    if (!row.start_date) return ''
    return `${formatDay(row.start_date)} – ${row.end_date ? formatDay(row.end_date) : ''}`
}

function downloadCsv(rows: any[][], filename: string) {
    // Semicolon-delimited + UTF-8 BOM so Danish characters open correctly in Excel.
    const csv = rows
        .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(';'))
        .join('\r\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
}

// Every case in the report (or the clicked part of it) with its economy.
function exportCasesCsv() {
    const header = [
        t('managementEconomy.case'), t('managementEconomy.caseNumber'), t('managementEconomy.department'),
        t('managementEconomy.status'), t('managementEconomy.startDate'), t('managementEconomy.endDate'),
        t('managementEconomy.primary'), t('managementEconomy.primaryRevenue'),
        t('managementEconomy.secondary'), t('managementEconomy.secondaryRevenue'),
        t('managementEconomy.primaryShare'), t('managementEconomy.total'),
    ]
    const rows = visibleCases.value.map((c: any) => [
        c.name, c.case_number ?? '', caseDepartments(c), statusLabel(c.status), c.start_date ?? '', c.end_date ?? '',
        c.primary_name ?? t('managementEconomy.unassigned'), Number(c.primary_revenue ?? 0),
        c.secondary_name ?? '', Number(c.secondary_revenue ?? 0),
        c.primary_split_percentage, Number(c.revenue ?? 0),
    ])
    downloadCsv([header, ...rows], `indsatser_${state.filter.from_date || 'start'}_${state.filter.to_date || 'slut'}.csv`)
}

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
    downloadCsv([header, ...rows], `koordinator-split_${state.filter.from_date || 'start'}_${state.filter.to_date || 'slut'}.csv`)
}

async function fetchReport() {
    state.error = {} as Error
    state.isLoading = true
    try {
        const response = await socialWelfareService.getCoordinatorEconomy({
            from_date: state.filter.from_date,
            to_date: state.filter.to_date,
            ...(state.filter.department_uuid ? { department_uuid: state.filter.department_uuid } : {}),
            ...(state.filter.statuses.length ? { statuses: state.filter.statuses.join(',') } : {}),
        })
        state.economy = response?.data ?? response ?? { total_revenue: 0, case_count: 0, coordinators: [], departments: [], cases: [], status_counts: {} }
        state.drill = null
        state.hasFetched = true
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}
</script>
