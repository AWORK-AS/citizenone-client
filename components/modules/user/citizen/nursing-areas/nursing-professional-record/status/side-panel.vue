<template>
    <div class="space-y-4 overflow-auto max-h-[70vh]" data-testid="status-side-panel">
        <div v-if="props.selectedRecord?.date" class="text-xs text-gray-500">
            {{ formatDateToReadable(props.selectedRecord.date) }}
            <span v-if="props.selectedRecord?.user">
                &mdash;
                {{ props.selectedRecord.user.firstname }}
                {{ props.selectedRecord.user.lastname ?? '' }}
            </span>
        </div>

        <!-- The area the status is about: what this record says about it, its
             latest status and its open goals and treatments, the way a journal
             note shows plans and goals beside it (Roadmap #625). -->
        <section v-if="selectedArea" data-testid="status-side-panel-selected"
            class="bg-white ring-1 ring-primary rounded-md p-3 border-l-4 border-primary space-y-2">
            <div class="flex items-start justify-between gap-2">
                <div>
                    <p class="text-xxs uppercase tracking-wide text-gray-400">
                        {{ $t('citizens.nursingAreas.statuses.sidePanel.selectedArea') }}
                    </p>
                    <p class="text-sm font-semibold text-gray-900">{{ selectedArea.label }}</p>
                </div>
                <span v-if="overviewArea?.status?.problem_status"
                    :class="problemStatusClass(overviewArea.status.problem_status)"
                    class="shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-xxs font-medium">
                    {{ problemStatusLabel(overviewArea.status.problem_status) }}
                </span>
            </div>

            <div v-if="recordHasArea(selectedArea.field)">
                <p class="text-xs font-medium text-gray-700">
                    {{ $t('citizens.nursingAreas.statuses.sidePanel.inThisRecord') }}
                </p>
                <p v-if="props.selectedRecord?.[selectedArea.field]" class="text-xs text-gray-600 whitespace-pre-line">
                    {{ props.selectedRecord[selectedArea.field] }}
                </p>
                <div v-if="props.selectedRecord?.[selectedArea.field + '_note']"
                    v-html="props.selectedRecord[selectedArea.field + '_note']" class="content text-xs text-gray-600" />
            </div>

            <div v-if="state.isLoading" class="h-12 rounded bg-gray-100 animate-pulse" />
            <p v-else-if="state.failed" class="text-xs text-red-600">
                {{ $t('citizens.nursingAreas.statuses.sidePanel.loadFailed') }}
            </p>
            <template v-else>
                <div>
                    <p class="text-xs font-medium text-gray-700">
                        {{ $t('citizens.nursingAreas.statuses.sidePanel.latestStatus') }}
                    </p>
                    <p v-if="overviewArea?.status" class="text-xs text-gray-600">
                        {{ plainText(overviewArea.status.status) }}
                        <span class="text-gray-400">({{ formatDateToReadable(overviewArea.status.date) }})</span>
                    </p>
                    <p v-else class="text-xs text-gray-400">
                        {{ $t('citizens.nursingAreas.statuses.sidePanel.noStatusYet') }}
                    </p>
                </div>
                <div v-if="overviewArea?.open_goals?.length">
                    <p class="text-xs font-medium text-gray-700">
                        {{ $t('citizens.nursingAreas.statuses.sidePanel.openGoals') }} ({{ overviewArea.open_goals.length }})
                    </p>
                    <ul class="mt-0.5 space-y-0.5">
                        <li v-for="goal in overviewArea.open_goals" :key="goal.uuid" class="text-xs text-gray-600">
                            {{ goal.title }}<span v-if="goal.completion_date" class="text-gray-400"> · {{ formatDateToReadable(goal.completion_date) }}</span>
                        </li>
                    </ul>
                </div>
                <div v-if="overviewArea?.open_treatments?.length">
                    <p class="text-xs font-medium text-gray-700">
                        {{ $t('citizens.nursingAreas.statuses.sidePanel.openTreatments') }} ({{ overviewArea.open_treatments.length }})
                    </p>
                    <ul class="mt-0.5 space-y-0.5">
                        <li v-for="treatment in overviewArea.open_treatments" :key="treatment.uuid" class="text-xs text-gray-600">
                            {{ treatment.name }}<span v-if="treatment.completion_date" class="text-gray-400"> · {{ formatDateToReadable(treatment.completion_date) }}</span>
                        </li>
                    </ul>
                </div>
            </template>
        </section>
        <p v-else class="text-xs text-gray-500 bg-gray-50 rounded-md p-3">
            {{ $t('citizens.nursingAreas.statuses.sidePanel.chooseArea') }}
        </p>

        <div v-if="otherAreas.length" class="space-y-2">
            <p v-if="selectedArea" class="text-xs font-medium text-gray-700">
                {{ $t('citizens.nursingAreas.statuses.sidePanel.otherAreas') }}
            </p>
            <div v-for="area in otherAreas" :key="area.field" :data-area="area.field"
                class="bg-white ring-1 ring-gray-200 rounded-md p-3 border-l-4 border-gray-300">
                <p class="text-xs font-semibold text-gray-700 mb-1">{{ area.label }}</p>
                <p v-if="props.selectedRecord?.[area.field]" class="text-xs text-gray-600 mb-1 whitespace-pre-line">
                    {{ props.selectedRecord[area.field] }}
                </p>
                <div v-if="props.selectedRecord?.[area.field + '_note']"
                    v-html="props.selectedRecord[area.field + '_note']" class="content text-xs text-gray-600" />
            </div>
        </div>
        <div v-else-if="!selectedArea" class="text-center text-sm text-gray-400 py-4">
            {{ $t('theresNoDataAvailableToDisplay') }}.
        </div>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { nursingAreasService } from '@/components/api/user/NursingAreasService'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'

// The right-hand panel of the new/edit status modals. It used to list every
// area of the record; it now puts the area being written about first, with
// its latest status and open goals and treatments across the citizen.
const props = defineProps<{
    selectedRecord: any
    areaType?: string | null
}>()

const { t } = useI18n()
const route = useRoute()
const { formatDateToReadable } = useDatetimeFormatter()

const AREAS: { field: string, key: string }[] = [
    { field: 'functional_level', key: 'functionalLevel' },
    { field: 'musculoskeletal_system', key: 'musculoskeletalSystem' },
    { field: 'nutrition', key: 'nutrition' },
    { field: 'skin_and_mucous_membranes', key: 'skinAndMucousMembranes' },
    { field: 'communication', key: 'communication' },
    { field: 'psychosocial_conditions', key: 'psychosocialConditions' },
    { field: 'respiration_and_circulation', key: 'respirationAndCirculation' },
    { field: 'sexuality', key: 'sexuality' },
    { field: 'pain_and_sensory_impressions', key: 'painAndSensoryImpressions' },
    { field: 'sleep_and_rest', key: 'sleepAndRest' },
    { field: 'knowledge_and_development', key: 'knowledgeAndDevelopment' },
    { field: 'excretion_of_waste', key: 'excretionOfWaste' },
]

const nursingAreas = computed(() => AREAS.map(area => ({
    field: area.field,
    label: t(`citizens.nursingAreas.statuses.areaTypes.${area.key}`),
})))

const state = reactive({
    isLoading: false,
    failed: false,
    overview: [] as any[],
    loadedFor: '' as string,
})

const selectedArea = computed(() => nursingAreas.value.find(area => area.field === props.areaType) ?? null)

const overviewArea = computed(() => state.overview.find((entry: any) => entry.area === props.areaType) ?? null)

const otherAreas = computed(() => nursingAreas.value.filter(area =>
    area.field !== props.areaType && recordHasArea(area.field)
))

const citizenUuid = computed<string>(() =>
    props.selectedRecord?.citizen?.uuid ?? (route.params.child_uuid as string) ?? (route.params.uuid as string) ?? ''
)

function recordHasArea(field: string): boolean {
    return !!(props.selectedRecord?.[field] || props.selectedRecord?.[field + '_note'])
}

// Loaded once per citizen, the first time an area is picked.
async function fetchOverview() {
    if (!citizenUuid.value || state.loadedFor === citizenUuid.value || state.isLoading) return
    state.isLoading = true
    state.failed = false
    try {
        const response = await nursingAreasService.getCitizenAreaOverview({ citizen_uuid: citizenUuid.value })
        state.overview = response?.data ?? []
        state.loadedFor = citizenUuid.value
    } catch {
        state.failed = true
    }
    state.isLoading = false
}

watch(() => [props.areaType, citizenUuid.value], () => {
    if (props.areaType) fetchOverview()
}, { immediate: true })

function plainText(html: string | null | undefined): string {
    if (!html) return ''
    return new DOMParser().parseFromString(html, 'text/html').body.textContent?.trim() ?? ''
}

const PROBLEM_STATUS: Record<string, { label: string, class: string }> = {
    not_an_active_problem: { label: 'notAnActiveProblem', class: 'bg-green-100 text-green-700' },
    potential_problem: { label: 'potentialProblem', class: 'bg-amber-100 text-amber-700' },
    active_problem: { label: 'activeProblem', class: 'bg-red-100 text-red-700' },
}

function problemStatusLabel(value: string): string {
    const entry = PROBLEM_STATUS[value]
    return entry ? t(`citizens.nursingAreas.statuses.problemStatuses.${entry.label}`) : ''
}

function problemStatusClass(value: string): string {
    return PROBLEM_STATUS[value]?.class ?? 'bg-gray-100 text-gray-600'
}
</script>
