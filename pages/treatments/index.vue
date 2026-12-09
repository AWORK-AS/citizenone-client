<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>
                    {{ $t('treatmentsOverview.pageTitle') }} - {{ runtimeConfig?.public?.appName }}
                </Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>
                {{ $t('treatmentsOverview.pageTitle') }}
            </template>

            <!-- Roadmap #626: every citizen's treatments in one place, opened from
                 the dashboard's "Active treatments" card. -->
            <div class="space-y-5">
                <Alert type="danger" :text="state?.error?.message"
                    v-if="state.error?.message && state.error.message.length > 0" />

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3" data-testid="treatments-summary">
                    <button v-for="card in summaryCards" :key="card.value" type="button" :data-status="card.value"
                        @click="setStatus(card.value)"
                        :class="[
                            'text-left rounded-md bg-white px-5 py-4 ring-1 transition-all border-l-4',
                            card.border,
                            state.status === card.value ? 'ring-2 ring-secondary' : 'ring-gray-200 hover:ring-secondary',
                        ]">
                        <p class="flex items-center gap-2 text-sm text-gray-600">
                            <Icon :name="card.icon" :class="['size-4', card.text]" aria-hidden="true" />
                            {{ card.label }}
                        </p>
                        <p :class="['mt-1 text-3xl font-semibold', card.text]" data-testid="summary-count">
                            {{ card.count }}
                        </p>
                    </button>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                    <div class="relative w-full sm:w-72">
                        <Icon name="ph:magnifying-glass"
                            class="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                            aria-hidden="true" />
                        <input v-model="state.search" type="search"
                            :placeholder="$t('citizens.treatments.searchPlaceholder')"
                            :aria-label="$t('citizens.treatments.searchPlaceholder')"
                            class="w-full rounded-md border border-gray-300 py-1.5 pl-8 pr-3 text-sm focus:border-primary focus:outline-none" />
                    </div>
                    <div class="w-full sm:w-64">
                        <FormSelect id="area_type_filter" :options="areaOptions" v-model="state.areaType" />
                    </div>
                    <button v-if="state.status !== 'all'" type="button"
                        class="text-sm text-primary hover:underline" @click="setStatus('all')">
                        {{ $t('treatmentsOverview.showAll') }}
                    </button>
                </div>

                <LoadingSpinner :isActive="state.isPageLoading">
                    <div class="overflow-x-auto bg-white ring-1 ring-gray-200 rounded-md">
                        <table class="min-w-full divide-y divide-gray-200 text-sm">
                            <thead class="bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th class="px-4 py-3">{{ $t('treatmentsOverview.table.status') }}</th>
                                    <th class="px-4 py-3">{{ $t('treatmentsOverview.table.citizen') }}</th>
                                    <th class="px-4 py-3">{{ $t('treatmentsOverview.table.treatment') }}</th>
                                    <th class="px-4 py-3">{{ $t('citizens.treatments.form.areaTypes.areaType') }}</th>
                                    <th class="px-4 py-3">{{ $t('citizens.treatments.table.completionDate') }}</th>
                                    <th class="px-4 py-3">{{ $t('citizens.treatments.table.createdBy') }}</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100">
                                <tr v-for="treatment in state.treatments?.data" :key="treatment.uuid"
                                    :data-treatment-uuid="treatment.uuid"
                                    class="cursor-pointer hover:bg-gray-50" @click="openTreatment(treatment)">
                                    <td class="px-4 py-3 whitespace-nowrap">
                                        <ModulesUserCitizenTreatmentStateBadge :treatment="treatment" />
                                    </td>
                                    <td class="px-4 py-3 whitespace-nowrap font-medium text-gray-900">
                                        {{ treatment?.citizen?.firstname }} {{ treatment?.citizen?.lastname }}
                                    </td>
                                    <td class="px-4 py-3">{{ treatment?.name }}</td>
                                    <td class="px-4 py-3">{{ careAreaLabel(treatment?.area_type, t) }}</td>
                                    <td class="px-4 py-3 whitespace-nowrap">
                                        {{ treatment?.completion_date ? formatDateToReadable(treatment.completion_date) : '' }}
                                    </td>
                                    <td class="px-4 py-3 whitespace-nowrap">
                                        {{ treatment?.user ? `${treatment.user.firstname} ${treatment.user.lastname}` : '' }}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                        <p v-if="state.treatments?.data?.length === 0" class="p-6 text-center text-sm text-gray-500">
                            {{ $t('theresNoDataAvailableToDisplay') }}.
                        </p>
                    </div>
                    <Pagination :data="state.treatments" @previous="previous" @next="next" />
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { treatmentService } from '@/components/api/user/TreatmentService'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { careAreaLabel, careAreaOptions } from '@/composables/careAreaOptions'
import { useDepartmentStore } from '@/store/department'
import type { Error } from '@/types'

type Status = 'all' | 'active' | 'overdue' | 'completed'
const STATUSES: Status[] = ['all', 'active', 'overdue', 'completed']

const runtimeConfig = useRuntimeConfig()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const { formatDateToReadable } = useDatetimeFormatter()
const departmentStore = useDepartmentStore() as any

const breadcrumbLinks = [
    { name: 'treatmentsOverview.pageTitle', translate: true, href: '/treatments' },
]

const initialStatus = route.query.status as Status
let currentTablePage = 1

const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    treatments: [] as any,
    counts: { active: 0, overdue: 0, completed: 0 },
    status: (STATUSES.includes(initialStatus) ? initialStatus : 'active') as Status,
    areaType: '',
    search: '',
})

const areaOptions = computed(() => [
    { value: '', label: t('treatmentsOverview.allAreas') },
    ...careAreaOptions(t),
])

const summaryCards = computed(() => [
    { value: 'active' as Status, label: t('citizens.treatments.status.active'), count: state.counts.active,
        icon: 'ph:circle-dashed', border: 'border-green-500', text: 'text-green-600' },
    { value: 'overdue' as Status, label: t('citizens.treatments.status.overdue'), count: state.counts.overdue,
        icon: 'ph:warning-circle-fill', border: 'border-red-500', text: 'text-red-600' },
    { value: 'completed' as Status, label: t('citizens.treatments.status.completed'), count: state.counts.completed,
        icon: 'ph:check-circle-fill', border: 'border-gray-400', text: 'text-gray-600' },
])

onMounted(() => fetchTreatments())

watch(() => departmentStore.getSelectedDepartmentName, () => {
    currentTablePage = 1
    fetchTreatments()
})

watch(() => state.areaType, () => {
    currentTablePage = 1
    fetchTreatments()
})

let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(() => state.search, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
        currentTablePage = 1
        fetchTreatments()
    }, 300)
})

function setStatus(status: Status) {
    state.status = status
    currentTablePage = 1
    router.replace({ query: { ...route.query, status } })
    fetchTreatments()
}

async function fetchTreatments() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await treatmentService.getCompanyTreatments({
            page: currentTablePage,
            department: departmentStore.getSelectedDepartmentName,
            ...(state.status !== 'all' ? { status: state.status } : {}),
            ...(state.areaType ? { area_type: state.areaType } : {}),
            ...(state.search.trim() ? { search: JSON.stringify([state.search.trim()]) } : {}),
        })
        if (response) {
            state.treatments = response
            state.counts = response.counts ?? state.counts
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

function previous() {
    currentTablePage--
    fetchTreatments()
}

function next() {
    currentTablePage++
    fetchTreatments()
}

function openTreatment(treatment: any) {
    if (!treatment?.citizen?.uuid) return
    navigateTo(`/citizens/${treatment.citizen.uuid}/nursing-areas?open=treatments&treatment=${treatment.uuid}`)
}
</script>
