<template>
    <LoadingSpinner :isActive="state.isPageLoading">
        <div class="space-y-3">
            <Alert type="danger" :text="state?.error?.message"
                v-if="state.error?.message && state.error.message.length > 0" />
            <div class="flex flex-wrap justify-end items-center mb-5 gap-2">
                <!-- Roadmap #510: find a treatment by name or area. -->
                <div class="relative mr-auto w-full sm:w-72">
                    <Icon name="ph:magnifying-glass" class="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                    <input v-model="state.search" type="search" :placeholder="$t('citizens.treatments.searchPlaceholder')"
                        :aria-label="$t('citizens.treatments.searchPlaceholder')"
                        class="w-full rounded-md border border-gray-300 py-1.5 pl-8 pr-3 text-sm focus:border-primary focus:outline-none" />
                </div>
                <FormButton buttonStyle="action" @click="state.modal.isDownloadOpen = true">
                    <Icon name="ph:download" class="h-4 w-4" />
                    {{ $t('citizens.treatments.treatmentOverview') }}
                </FormButton>
                <FormButton v-if="isAtLeast('Admin') || can('create_citizen_health')" buttonStyle="action" @click="state.modal.isAddTreatmentOpen = true">
                    <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                    {{ $t('citizens.treatments.newTreatment') }}
                </FormButton>
            </div>
            <!-- Roadmap #626: see at a glance which treatments are active, overdue or completed. -->
            <div class="flex flex-wrap items-center gap-2" data-testid="treatment-status-tabs">
                <button v-for="tab in statusTabs" :key="tab.value" type="button" @click="setStatus(tab.value)"
                    :data-status="tab.value"
                    :class="[
                        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ring-1 transition-colors',
                        state.status === tab.value ? tab.activeClass : 'bg-white text-gray-600 ring-gray-200 hover:bg-gray-50',
                    ]">
                    <Icon :name="tab.icon" class="size-4" aria-hidden="true" />
                    {{ tab.label }}
                    <span v-if="tab.count !== null" class="rounded-full bg-white/70 px-1.5 text-xs">{{ tab.count }}</span>
                </button>
                <span v-if="state.areaType" data-testid="treatment-area-filter"
                    class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm text-primary">
                    {{ $t('citizens.treatments.filter.area') }}: {{ careAreaLabel(state.areaType, t) }}
                    <button type="button" class="ml-1" :aria-label="$t('citizens.treatments.filter.clearArea')"
                        @click="clearArea">
                        <Icon name="ph:x" class="size-3.5" />
                    </button>
                </span>
            </div>
            <div class="space-y-5">
                <div :class="[
                    'ring-1 ring-gray-200 rounded-md p-5 border-l-4 transition-colors',
                    treatment?.is_completed
                        ? 'bg-gray-50 border-gray-300'
                        : isOverdue(treatment) ? 'bg-white border-red-500' : 'bg-white border-green-500',
                ]" v-for="(treatment, index) in state.treatments?.data" :key="index" :data-treatment-uuid="treatment?.uuid">
                    <div class="flex flex-col md:flex-row gap-3 md:gap-10">
                        <div class="grow">
                            <div class="flex items-center gap-2 mb-1">
                                <ModulesUserCitizenTreatmentStateBadge :treatment="treatment" />
                            </div>
                            <p class="text-sm">
                                <span>{{ formatDateToReadable(treatment?.date) }}</span>
                            </p>
                            <p class="text-sm">
                                {{ $t('citizens.treatments.table.createdBy') }}:
                                {{ treatment?.user?.firstname + ' ' + treatment?.user?.lastname }}
                            </p>
                            <p class="text-sm">
                                {{ $t('citizens.treatments.table.dateCreated') }}: {{
                                    formatDateToReadable(treatment?.created_at) }}
                            </p>
                            <p class="text-sm">
                                {{ $t('citizens.treatments.table.completionDate') }}:
                                <span v-if="treatment?.completion_date">
                                    {{ formatDateToReadable(treatment?.completion_date) }}
                                </span>
                            </p>
                        </div>
                        <div>
                            <div class="flex items-center gap-2 flex-wrap md:flex-nowrap">
                                <FormButton type="button" buttonStyle="action" @click="viewStatuses(treatment)">
                                    <Icon name="ph:eye" class="size-4" />
                                    {{ $t('citizens.treatments.table.actions.statuses') }}
                                </FormButton>
                                <FormButton v-if="isAtLeast('Admin') || can('update_citizen_health')" type="button" buttonStyle="action" @click="editTreatment(treatment)">
                                    <Icon name="ph:pencil-simple" class="size-4" />
                                    {{ $t('citizens.treatments.table.actions.edit') }}
                                </FormButton>
                            </div>
                        </div>
                    </div>
                    <div class="mt-2">
                        <Badge type="primary" class="w-fit" v-if="treatment?.area_type">
                            <p class="text-xxs truncate">
                                <span v-if="treatment?.area_type === 'functional_level'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.functionalLevel')
                                    }}
                                </span>
                                <span v-if="treatment?.area_type === 'musculoskeletal_system'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.musculoskeletalSystem')
                                    }}
                                </span>
                                <span v-if="treatment?.area_type === 'nutrition'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.nutrition')
                                    }}
                                </span>
                                <span v-if="treatment?.area_type === 'skin_and_mucous_membranes'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.skinAndMucousMembranes')
                                    }}
                                </span>
                                <span v-if="treatment?.area_type === 'communication'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.communication')
                                    }}
                                </span>
                                <span v-if="treatment?.area_type === 'psychosocial_conditions'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.psychosocialConditions')
                                    }}
                                </span>
                                <span v-if="treatment?.area_type === 'respiration_and_circulation'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.respirationAndCirculation')
                                    }}
                                </span>
                                <span v-if="treatment?.area_type === 'sexuality'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.sexuality')
                                    }}
                                </span>
                                <span v-if="treatment?.area_type === 'pain_and_sensory_impressions'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.painAndSensoryImpressions')
                                    }}
                                </span>
                                <span v-if="treatment?.area_type === 'sleep_and_rest'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.sleepAndRest')
                                    }}
                                </span>
                                <span v-if="treatment?.area_type === 'knowledge_and_development'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.knowledgeAndDevelopment')
                                    }}
                                </span>
                                <span v-if="treatment?.area_type === 'excretion_of_waste'">
                                    {{
                                        $t('citizens.treatments.table.areaTypes.excretionOfWaste')
                                    }}
                                </span>
                            </p>
                        </Badge>
                        <p class="font-semibold">{{ treatment?.name }}</p>
                        <div class="mt-1">
                            <Badge type="primary" class="w-fit" v-if="treatment.score">
                                <p class="text-xxs" v-if="treatment.score == 1">
                                    {{
                                        $t('citizens.treatments.table.expectedLevels.minorChallenges')
                                    }}
                                </p>
                                <p class="text-xxs" v-if="treatment.score == 2">
                                    {{
                                        $t('citizens.treatments.table.expectedLevels.moderateChallenges')
                                    }}
                                </p>
                                <p class="text-xxs" v-if="treatment.score == 3">
                                    {{
                                        $t('citizens.treatments.table.expectedLevels.significantChallenges')
                                    }}
                                </p>
                                <p class="text-xxs" v-if="treatment.score == 4">
                                    {{
                                        $t('citizens.treatments.table.expectedLevels.severeChallenges')
                                    }}
                                </p>
                                <p class="text-xxs" v-if="treatment.score == 5">
                                    {{
                                        $t('citizens.treatments.table.expectedLevels.verySubstantialChallenges')
                                    }}
                                </p>
                            </Badge>
                        </div>
                        <div v-safe-html="treatment?.description" class="content text-sm" />
                    </div>
                </div>
                <div v-if="state.treatments?.data?.length === 0">
                    <p class="text-center">
                        {{ $t('theresNoDataAvailableToDisplay') }}.
                    </p>
                </div>
                <Pagination :data="state.treatments" @previous="previous" @next="next" />
            </div>
        </div>
        <ModulesUserCitizenTreatmentModalDownload :isModalOpen="state.modal.isDownloadOpen"
            @close="state.modal.isDownloadOpen = false" />
        <ModulesUserCitizenTreatmentModalNew :isModalOpen="state.modal.isAddTreatmentOpen"
            :selectedTreatment="state.selectedTreatment" :initialAreaType="state.newAreaType" @close="closeNewTreatment"
            @refreshTreatments="fetchTreatments" />
        <ModulesUserCitizenTreatmentModalEdit :isModalOpen="state.modal.isEditTreatmentOpen"
            :selectedTreatment="state.selectedTreatment" @close="state.modal.isEditTreatmentOpen = false"
            @refreshTreatments="fetchTreatments" />
        <ModulesUserCitizenTreatmentStatusModalStatuses :isModalOpen="state.modal.isStatusOpen"
            :selectedTreatment="state.selectedTreatment" @close="state.modal.isStatusOpen = false" />
    </LoadingSpinner>
</template>

<script setup lang="ts">
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { treatmentService } from '@/components/api/user/TreatmentService'
import { usePermissions } from '@/composables/usePermissions'
import { careAreaLabel } from '@/composables/careAreaOptions'
import { isTreatmentOverdue } from '@/composables/treatmentStatus'
import { useI18n } from 'vue-i18n'
import type { Error } from '@/types'

const router = useRouter()
const route = useRoute()
const { t } = useI18n()
const { formatDateToReadable } = useDatetimeFormatter()
const { isAtLeast, can } = usePermissions()
const citizenUuid = router?.currentRoute?.value?.params?.uuid as any
// A treatment picked on the front page arrives as ?treatment=<uuid>: its statuses
// open straight away, since documenting it is what the click was for. Before,
// the click only unfolded this list and the treatment had to be found again.
let pendingTreatmentUuid = (router?.currentRoute?.value?.query?.treatment as string) || null
let currentTablePage = 1

const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    treatments: [] as any,
    modal: {
        isAddTreatmentOpen: false,
        isDownloadOpen: false,
        isEditTreatmentOpen: false,
        isStatusOpen: false
    },
    selectedTreatment: {},
    search: '',
    // Roadmap #626: status tab + care-area filter (?area=<key> from the area overview).
    status: 'all' as 'all' | 'active' | 'overdue' | 'completed',
    areaType: (route.query.area as string) || '',
    counts: null as null | { active: number, overdue: number, completed: number },
    newAreaType: '',
    sortData: {
        sortField: 'id',
        sortOrder: 'descend',
    },
})

onMounted(() => {
    fetchTreatments()
    openNewFromQuery()
})

const statusTabs = computed(() => [
    { value: 'all', label: t('citizens.treatments.filter.all'), icon: 'ph:list-bullets', activeClass: 'bg-gray-800 text-white ring-gray-800',
        count: state.counts ? state.counts.active + state.counts.completed : null },
    { value: 'active', label: t('citizens.treatments.status.active'), icon: 'ph:circle-dashed', activeClass: 'bg-green-100 text-green-800 ring-green-300',
        count: state.counts?.active ?? null },
    { value: 'overdue', label: t('citizens.treatments.status.overdue'), icon: 'ph:warning-circle', activeClass: 'bg-red-100 text-red-800 ring-red-300',
        count: state.counts?.overdue ?? null },
    { value: 'completed', label: t('citizens.treatments.status.completed'), icon: 'ph:check-circle-fill', activeClass: 'bg-gray-200 text-gray-800 ring-gray-300',
        count: state.counts?.completed ?? null },
])

function isOverdue(treatment: any) {
    return isTreatmentOverdue(treatment)
}

function setStatus(status: any) {
    state.status = status
    currentTablePage = 1
    fetchTreatments()
}

function clearArea() {
    const query = { ...route.query }
    delete query.area
    router.replace({ query })
}

// The nursing-area overview links here with ?area=, ?treatment= or ?new=1 while
// this list is already on screen, so follow the query, not just the first load.
watch(() => route.query.area, (area) => {
    state.areaType = (area as string) || ''
    currentTablePage = 1
    fetchTreatments()
})

watch(() => route.query.treatment, (uuid) => {
    if (!uuid) return
    pendingTreatmentUuid = uuid as string
    fetchTreatments()
})

watch(() => route.query.new, () => openNewFromQuery())

function openNewFromQuery() {
    if (route.query.new !== '1') return
    if (!(isAtLeast('Admin') || can('create_citizen_health'))) return
    state.newAreaType = (route.query.area as string) || ''
    state.modal.isAddTreatmentOpen = true
    const query = { ...route.query }
    delete query.new
    router.replace({ query })
}

function closeNewTreatment() {
    state.modal.isAddTreatmentOpen = false
    state.newAreaType = ''
}

// Wait for a pause in typing, then search from the first page.
let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(() => state.search, () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
        currentTablePage = 1
        fetchTreatments()
    }, 300)
})

async function fetchTreatments() {
    state.error = {}
    state.isPageLoading = true
    try {
        const params = {
            citizen_uuid: citizenUuid,
            page: currentTablePage,
            sortField: state.sortData.sortField,
            sortOrder: state.sortData.sortOrder,
            // The API takes a JSON list of words and matches name and area.
            ...(state.search.trim() ? { search: JSON.stringify([state.search.trim()]) } : {}),
            ...(state.status !== 'all' ? { status: state.status } : {}),
            ...(state.areaType ? { area_type: state.areaType } : {}),
        }
        const response = await treatmentService.getTreatments(params)
        if (response) {
            state.treatments = response
            state.counts = response.counts ?? null
            openPendingTreatment()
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

function editTreatment(treatment: any) {
    state.selectedTreatment = treatment
    state.modal.isEditTreatmentOpen = true
}

function openPendingTreatment() {
    if (!pendingTreatmentUuid) return
    const treatment = state.treatments?.data?.find((t: any) => t?.uuid === pendingTreatmentUuid)
    pendingTreatmentUuid = null
    if (treatment) viewStatuses(treatment)
}

function viewStatuses(treatment: any) {
    state.selectedTreatment = treatment
    state.modal.isStatusOpen = true
}
</script>