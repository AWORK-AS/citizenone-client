<template>
	<div>
		<NuxtLayout name="superadmin">

			<Head>
				<Title>
					{{ $t('superadmin.finance.pageTitle') }} - {{ runtimeConfig?.public?.appName }}
				</Title>
			</Head>

			<template #header>
				{{ $t('superadmin.finance.header') }}
			</template>

			<div class="p-1 max-w-[1320px]">

				<!-- Header + period -->
				<ModulesSuperadminPageHeader :title="$t('superadmin.finance.header')"
					:subtitle="$t('superadmin.finance.real.subtitle')">
					<template #actions>
						<div class="flex items-center bg-white border border-line-strong rounded-lg p-0.5">
							<button v-for="r in timeRanges" :key="r" type="button"
								class="px-3 py-1.5 rounded-md text-[12px] font-medium transition-colors"
								:class="timeRange === r && !customRange ? 'bg-tertiary text-white' : 'text-ink-body'"
								@click="setTimeRange(r)">
								{{ r.toUpperCase() }}
							</button>
						</div>
						<div class="flex items-center gap-1.5 bg-white border rounded-lg px-3 py-1.5"
							:class="customRange ? 'border-accent ring-2 ring-accent/10' : 'border-line-strong'">
							<input v-model="dateFrom" type="date" :max="dateTo || undefined" :aria-label="$t('superadmin.finance.real.from')"
								class="text-[12px] text-ink outline-none bg-transparent w-[110px]" @change="onCustomDate" />
							<span class="text-line-strong text-[12px]">-</span>
							<input v-model="dateTo" type="date" :min="dateFrom || undefined" :aria-label="$t('superadmin.finance.real.to')"
								class="text-[12px] text-ink outline-none bg-transparent w-[110px]" @change="onCustomDate" />
							<button v-if="customRange" type="button" class="ml-1 text-ink-muted hover:text-danger"
								:aria-label="$t('superadmin.finance.real.clearDates')" @click="setTimeRange('30d')">
								<Icon name="ph:x" class="w-3 h-3" />
							</button>
						</div>
					</template>
				</ModulesSuperadminPageHeader>

				<!-- Who pays how: card, invoice, Leverandørservice, e-conomic -->
				<ModulesSuperadminFinancePaymentMethods />

				<Alert v-if="state.error" type="danger" :text="state.error" />

				<div v-if="state.isLoading && !data" class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-hidden="true">
					<div v-for="n in 8" :key="n" class="h-28 rounded-xl bg-white border border-line animate-pulse" />
				</div>

				<template v-else-if="data">
					<!-- ═══ Run rate and money in the period ═══ -->
					<section class="mb-8">
						<div class="flex items-baseline gap-2 mb-4">
							<div class="w-2 h-6 rounded-full bg-accent self-center"></div>
							<h2 class="text-[15px] font-semibold text-ink">{{ $t('superadmin.finance.real.revenueTitle') }}</h2>
							<span class="text-[12px] text-ink-muted">{{ data.from }} - {{ data.to }}</span>
						</div>

						<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
							<div class="co-metric-card">
								<p class="co-metric-label">MRR</p>
								<p class="co-metric-value">{{ fmt(data.mrr.mrr) }}</p>
								<p v-if="data.mrr.change_percent !== null" class="text-[12px] font-medium"
									:class="data.mrr.change_percent >= 0 ? 'text-success-ink' : 'text-danger-ink'">
									{{ data.mrr.change_percent >= 0 ? '+' : '' }}{{ data.mrr.change_percent }} % {{ $t('superadmin.finance.real.sinceStart') }}
								</p>
								<p v-else class="text-[12px] text-ink-muted">{{ $t('superadmin.finance.real.noGrowthYet') }}</p>
								<p class="co-metric-hint">{{ $t('superadmin.finance.real.mrrHint') }}</p>
							</div>
							<div class="co-metric-card">
								<p class="co-metric-label">ARR</p>
								<p class="co-metric-value">{{ fmt(data.mrr.arr) }}</p>
								<p class="co-metric-hint">{{ $t('superadmin.finance.real.arrHint') }}</p>
							</div>
							<div class="co-metric-card">
								<p class="co-metric-label">{{ $t('superadmin.finance.real.paid') }}</p>
								<p class="co-metric-value">{{ fmt(data.invoices.paid_amount) }}</p>
								<p class="co-metric-hint">{{ $t('superadmin.finance.real.invoiceCount', { n: data.invoices.paid_count }) }}</p>
							</div>
							<div class="co-metric-card">
								<p class="co-metric-label">{{ $t('superadmin.finance.real.open') }}</p>
								<p class="co-metric-value">{{ fmt(data.invoices.open_amount) }}</p>
								<p class="co-metric-hint">{{ $t('superadmin.finance.real.invoiceCount', { n: data.invoices.open_count }) }}</p>
							</div>
						</div>

						<!-- MRR over twelve months, from the nightly snapshot -->
						<div class="mt-3 bg-white border border-line rounded-xl p-5">
							<p class="text-[14px] font-semibold text-ink">{{ $t('superadmin.finance.real.historyTitle') }}</p>
							<p class="text-[12px] text-ink-muted">
								{{ data.mrr.recorded_since
									? $t('superadmin.finance.real.recordedSince', { date: data.mrr.recorded_since })
									: $t('superadmin.finance.real.notRecorded') }}
							</p>
							<div class="mt-4 flex items-end gap-2 h-36" role="img" :aria-label="$t('superadmin.finance.real.historyTitle')">
								<div v-for="point in data.mrr.history" :key="point.month" class="flex-1 h-full flex flex-col justify-end items-center gap-1"
									:title="point.mrr === null ? `${point.month}: -` : `${point.month}: ${fmt(point.mrr)}`">
									<div v-if="point.mrr !== null" class="w-full rounded-t bg-accent/70"
										:style="{ height: `${Math.max(2, Math.round(point.mrr / historyMax * 100))}%` }" />
									<div v-else class="w-full border-t border-dashed border-line-strong" />
									<span class="text-[10px] text-ink-muted tabular-nums">{{ monthLabel(point.month) }}</span>
								</div>
							</div>
						</div>
					</section>

					<!-- ═══ Customers ═══ -->
					<section class="mb-8">
						<div class="flex items-center gap-2 mb-4">
							<div class="w-2 h-6 rounded-full bg-tertiary"></div>
							<h2 class="text-[15px] font-semibold text-ink">{{ $t('superadmin.finance.real.customersTitle') }}</h2>
						</div>
						<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
							<div class="co-metric-card">
								<p class="co-metric-label">{{ $t('superadmin.finance.real.paying') }}</p>
								<p class="co-metric-value">{{ data.customers.paying }}</p>
								<p class="co-metric-hint">{{ $t('superadmin.finance.real.ofActive', { n: data.customers.active }) }}</p>
							</div>
							<div class="co-metric-card">
								<p class="co-metric-label">ARPU</p>
								<p class="co-metric-value">{{ data.customers.arpu === null ? '-' : fmt(data.customers.arpu) }}</p>
								<p class="co-metric-hint">{{ $t('superadmin.finance.real.arpuHint') }}</p>
							</div>
							<div class="co-metric-card">
								<p class="co-metric-label">{{ $t('superadmin.finance.real.new') }}</p>
								<p class="co-metric-value">{{ data.customers.new }}</p>
								<p class="co-metric-hint">{{ $t('superadmin.finance.real.newHint') }}</p>
							</div>
							<div class="co-metric-card">
								<p class="co-metric-label">{{ $t('superadmin.finance.real.churned') }}</p>
								<p class="co-metric-value">{{ data.customers.churned }}</p>
								<p class="co-metric-hint">{{ $t('superadmin.finance.real.churnedHint') }}</p>
							</div>
						</div>

						<div class="mt-3 grid gap-3 lg:grid-cols-2">
							<!-- Plan mix -->
							<div class="bg-white border border-line rounded-xl p-5">
								<p class="text-[14px] font-semibold text-ink">{{ $t('superadmin.finance.real.plansTitle') }}</p>
								<p class="text-[12px] text-ink-muted">{{ $t('superadmin.finance.real.plansHint') }}</p>
								<p v-if="!plans.length" class="mt-4 text-sm text-ink-muted">-</p>
								<div v-for="plan in plans" :key="plan.name" class="mt-4">
									<div class="flex justify-between text-[13px]">
										<span class="font-medium text-ink">{{ plan.name }}</span>
										<span class="tabular-nums text-ink-body">{{ $t('superadmin.finance.real.companies', { n: plan.count }) }}</span>
									</div>
									<div class="mt-1.5 h-2 rounded-full bg-surface-canvas overflow-hidden">
										<div class="h-full rounded-full bg-tertiary" :style="{ width: `${plan.share}%` }" />
									</div>
								</div>
							</div>

							<!-- Largest customers -->
							<div class="bg-white border border-line rounded-xl p-5">
								<p class="text-[14px] font-semibold text-ink">{{ $t('superadmin.finance.real.topTitle') }}</p>
								<p class="text-[12px] text-ink-muted">{{ $t('superadmin.finance.real.topHint', { share: data.top_share }) }}</p>
								<p v-if="!data.top_customers.length" class="mt-4 text-sm text-ink-muted">-</p>
								<ol class="mt-3 divide-y divide-line">
									<li v-for="(customer, index) in data.top_customers" :key="customer.company_uuid" class="flex items-center gap-3 py-2.5 text-[13px]">
										<span class="w-4 text-ink-muted tabular-nums">{{ index + 1 }}</span>
										<NuxtLink :to="`/superadmin/companies/${customer.company_uuid}/overview`" class="flex-1 font-medium text-ink hover:text-primary truncate">
											{{ customer.company_name }}
										</NuxtLink>
										<span class="tabular-nums text-ink">{{ fmt(customer.mrr) }}</span>
										<span class="w-14 text-right tabular-nums text-ink-muted">{{ customer.share }} %</span>
									</li>
								</ol>
							</div>
						</div>
					</section>

					<!-- ═══ Risk ═══ -->
					<section class="mb-8">
						<div class="flex items-center gap-2 mb-4">
							<div class="w-2 h-6 rounded-full bg-danger"></div>
							<h2 class="text-[15px] font-semibold text-ink">{{ $t('superadmin.finance.real.riskTitle') }}</h2>
						</div>
						<div class="grid grid-cols-2 gap-3 lg:grid-cols-3">
							<div class="co-metric-card">
								<p class="co-metric-label">{{ $t('superadmin.finance.real.failed') }}</p>
								<p class="co-metric-value">{{ fmt(data.invoices.failed_amount) }}</p>
								<p class="co-metric-hint">{{ $t('superadmin.finance.real.invoiceCount', { n: data.invoices.failed_count }) }}</p>
							</div>
							<div class="co-metric-card">
								<p class="co-metric-label">{{ $t('superadmin.finance.real.notCollecting') }}</p>
								<p class="co-metric-value">{{ fmt(Math.max(0, data.mrr.mrr - data.mrr.collecting_mrr)) }}</p>
								<p class="co-metric-hint">{{ $t('superadmin.finance.real.notCollectingHint', { n: data.mrr.not_collecting }) }}</p>
							</div>
							<NuxtLink to="/superadmin/billing-problems" class="co-metric-card hover:border-line-strong">
								<p class="co-metric-label">{{ $t('superadmin.finance.real.problemsLink') }}</p>
								<p class="mt-2 text-[13px] text-primary font-semibold">{{ $t('superadmin.finance.real.problemsCta') }}</p>
							</NuxtLink>
						</div>
					</section>
				</template>
			</div>
		</NuxtLayout>
	</div>
</template>

<script setup lang="ts">
/**
 * The finance page, from the API only (GET /superadmin/finance/overview).
 *
 * It used to compute its figures here from fixed guesses: 12.4 % growth, 72 %
 * conversion, ROAS 3.2, churn reasons and a churn chart with Math.random().
 * Those are gone. A figure the data cannot give yet (growth before the nightly
 * MRR snapshot reaches back far enough) is shown as not measured, never as a
 * placeholder number.
 */
import { financeService } from '@/components/api/superadmin/FinanceService'
import { useI18n } from 'vue-i18n'

const runtimeConfig = useRuntimeConfig()
const { t } = useI18n()

const timeRanges = ['7d', '30d', '90d', '12m'] as const
type TimeRange = typeof timeRanges[number]

const timeRange = ref<TimeRange>('30d')
const customRange = ref(false)
const dateFrom = ref('')
const dateTo = ref('')

const state = reactive({
	data: null as any,
	isLoading: false,
	error: '',
})

const data = computed<any>(() => state.data)

const historyMax = computed(() => Math.max(1, ...(state.data?.mrr?.history ?? []).map((point: any) => point.mrr ?? 0)))

const plans = computed(() => {
	const entries = Object.entries(state.data?.plans ?? {}) as Array<[string, number]>
	const total = entries.reduce((sum, [, count]) => sum + count, 0)

	return entries.map(([name, count]) => ({ name, count, share: total ? Math.round(count / total * 100) : 0 }))
})

function fmt(value: number) {
	return new Intl.NumberFormat('da-DK', { style: 'currency', currency: 'DKK', maximumFractionDigits: 0 }).format(value || 0)
}

/** "2026-11" -> "Nov". */
function monthLabel(key: string) {
	const month = Number(key.split('-')[1]) - 1

	return t('superadmin.finance.months.' + month)
}

function isoDay(date: Date) {
	return date.toISOString().slice(0, 10)
}

function windowParams(): Record<string, string> {
	if (customRange.value && dateFrom.value && dateTo.value) {
		return { date_from: dateFrom.value, date_to: dateTo.value }
	}

	const to = new Date()
	const from = new Date(to)
	const days = { '7d': 6, '30d': 29, '90d': 89, '12m': 364 }[timeRange.value]
	from.setDate(from.getDate() - days)

	return { date_from: isoDay(from), date_to: isoDay(to) }
}

function setTimeRange(range: TimeRange) {
	timeRange.value = range
	customRange.value = false
	dateFrom.value = ''
	dateTo.value = ''
	fetchData()
}

function onCustomDate() {
	if (dateFrom.value && dateTo.value) {
		customRange.value = true
		fetchData()
	}
}

let requestSeq = 0

async function fetchData() {
	const seq = ++requestSeq
	state.isLoading = true
	state.error = ''
	try {
		const response = await financeService.getOverview(windowParams())
		if (seq === requestSeq) state.data = response?.data ?? null
	} catch (error: any) {
		if (seq === requestSeq) state.error = error?.message ?? ''
	}
	if (seq === requestSeq) state.isLoading = false
}

onMounted(() => fetchData())
</script>

<style scoped>
.co-metric-card {
	@apply relative bg-white border border-line rounded-xl p-4 shadow-sm overflow-hidden block;
}

.co-metric-label {
	@apply text-[11px] font-semibold uppercase tracking-wide text-ink-muted;
}

.co-metric-value {
	@apply text-[24px] font-bold text-ink mt-1 tabular-nums;
}

.co-metric-hint {
	@apply text-[12px] text-ink-muted mt-0.5;
}
</style>
