<template>
    <section class="bg-white ring-1 ring-gray-200 rounded-md border-t-3 border-secondary px-5 py-6">
        <div class="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
                <h3 class="font-semibold text-sm">{{ $t('citizens.nursingAreas.areaOverview.title') }}</h3>
                <p class="text-xs text-gray-500 mt-1">{{ $t('citizens.nursingAreas.areaOverview.description') }}</p>
            </div>
            <label class="flex items-center gap-x-2 text-xs text-gray-600 cursor-pointer select-none">
                <input type="checkbox" v-model="state.onlyActive" class="rounded border-gray-300 text-primary" />
                {{ $t('citizens.nursingAreas.areaOverview.onlyWithContent') }}
            </label>
        </div>

        <div v-if="state.isLoading" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div v-for="n in 6" :key="n" class="h-28 rounded-md bg-gray-100 animate-pulse" />
        </div>

        <p v-else-if="state.failed" class="text-sm text-red-600">{{ $t('citizens.nursingAreas.areaOverview.loadFailed') }}</p>

        <p v-else-if="visibleAreas.length === 0" class="text-sm text-gray-500">
            {{ $t('citizens.nursingAreas.areaOverview.nothingYet') }}
        </p>

        <ul v-else class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <li v-for="area in visibleAreas" :key="area.area">
                <!-- A div, not a button: the card holds links to its treatments (Roadmap #626). -->
                <div role="button" tabindex="0" :aria-expanded="isExpanded(area.area)" :data-area="area.area"
                    class="w-full h-full text-left rounded-md ring-1 ring-gray-200 hover:ring-primary px-4 py-3 transition cursor-pointer"
                    :class="hasContent(area) ? 'bg-white' : 'bg-gray-50'"
                    @click="toggle(area.area)" @keydown.enter.self.prevent="toggle(area.area)"
                    @keydown.space.self.prevent="toggle(area.area)">
                    <div class="flex items-start justify-between gap-2">
                        <p class="text-sm font-semibold text-gray-900">{{ careAreaLabel(area.area, t) }}</p>
                        <span v-if="area.status?.problem_status" :class="problemStatusClass(area.status.problem_status)"
                            class="shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-xxs font-medium">
                            {{ problemStatusLabel(area.status.problem_status) }}
                        </span>
                    </div>

                    <template v-if="hasContent(area)">
                        <p v-if="area.assessment" class="text-xs text-gray-700 mt-2 whitespace-pre-line"
                            :class="isExpanded(area.area) ? '' : 'line-clamp-3'">
                            {{ plainText(area.assessment.text) || plainText(area.assessment.note) }}
                        </p>
                        <p v-if="isExpanded(area.area) && area.assessment?.text && area.assessment?.note"
                            class="text-xs text-gray-500 mt-2 whitespace-pre-line">
                            {{ plainText(area.assessment.note) }}
                        </p>
                        <p v-if="area.assessment" class="text-xxs text-gray-400 mt-1">
                            {{ formatDateToReadable(area.assessment.date) }}<span v-if="area.assessment.author"> · {{ area.assessment.author }}</span>
                        </p>

                        <p v-if="isExpanded(area.area) && area.status?.status" class="text-xs text-gray-700 mt-2">
                            <span class="font-medium">{{ $t('citizens.nursingAreas.areaOverview.latestStatus') }}:</span>
                            {{ plainText(area.status.status) }}
                            <span class="text-gray-400">({{ formatDateToReadable(area.status.date) }})</span>
                        </p>

                        <div v-if="area.open_goals?.length" class="mt-2">
                            <p class="text-xs font-medium text-gray-900">
                                {{ $t('citizens.nursingAreas.areaOverview.openGoals') }} ({{ area.open_goals.length }})
                            </p>
                            <ul v-if="isExpanded(area.area)" class="mt-1 space-y-0.5">
                                <li v-for="goal in area.open_goals" :key="goal.uuid" class="text-xs text-gray-700">
                                    {{ goal.title }}<span v-if="goal.completion_date" class="text-gray-400"> · {{ formatDateToReadable(goal.completion_date) }}</span>
                                </li>
                            </ul>
                        </div>

                        <div v-if="area.open_treatments.length" class="mt-2">
                            <p class="text-xs font-medium text-primary">
                                {{ $t('citizens.nursingAreas.areaOverview.openTreatments', { count: area.open_treatments.length }, area.open_treatments.length) }}
                            </p>
                            <ul v-if="isExpanded(area.area)" class="mt-1 space-y-0.5">
                                <li v-for="treatment in area.open_treatments" :key="treatment.uuid" class="text-xs">
                                    <button type="button" data-testid="area-treatment-link"
                                        class="text-left text-primary hover:underline"
                                        @click.stop="openTreatments({ treatment: treatment.uuid })">
                                        {{ treatment.name }}
                                    </button><span v-if="treatment.completion_date" class="text-gray-400"> · {{ formatDateToReadable(treatment.completion_date) }}</span>
                                </li>
                            </ul>
                        </div>

                        <!-- Medical record notes (lægejournal) filed under this area. -->
                        <div v-if="area.medical_journals_count" class="mt-2">
                            <p class="text-xs font-medium text-gray-900">
                                {{ $t('citizens.nursingAreas.areaOverview.medicalJournals', { count: area.medical_journals_count }, area.medical_journals_count) }}
                            </p>
                            <ul v-if="isExpanded(area.area)" class="mt-1 space-y-0.5">
                                <li v-for="journal in area.medical_journals" :key="journal.uuid" class="text-xs text-gray-700">
                                    {{ journal.title }}<span class="text-gray-400"> · {{ formatDateToReadable(journal.date) }}<span v-if="journal.author"> · {{ journal.author }}</span></span>
                                </li>
                                <li v-if="area.medical_journals_count > area.medical_journals.length" class="text-xxs text-gray-400">
                                    {{ $t('citizens.nursingAreas.areaOverview.moreMedicalJournals', { count: area.medical_journals_count - area.medical_journals.length }) }}
                                </li>
                            </ul>
                        </div>
                    </template>
                    <p v-else class="text-xs text-gray-400 mt-2">{{ $t('citizens.nursingAreas.areaOverview.empty') }}</p>

                    <!-- Plain-language guide: most staff are not health professionals. -->
                    <div v-if="isExpanded(area.area)" class="mt-3 rounded-md bg-primary/5 px-3 py-2 text-xs text-gray-700 space-y-1">
                        <p><span class="font-medium">{{ $t('citizens.nursingAreas.areaOverview.covers') }}:</span>
                            {{ $t(`citizens.nursingAreas.areaOverview.guide.${area.area}.covers`) }}</p>
                        <p><span class="font-medium">{{ $t('citizens.nursingAreas.areaOverview.watch') }}:</span>
                            {{ $t(`citizens.nursingAreas.areaOverview.guide.${area.area}.watch`) }}</p>
                        <p class="text-gray-500">{{ $t('citizens.nursingAreas.areaOverview.disclaimer') }}</p>
                    </div>
                    <p v-else class="text-xxs text-primary mt-2">{{ $t('citizens.nursingAreas.areaOverview.showGuide') }}</p>

                    <!-- Roadmap #626: straight from an area to its treatments. -->
                    <div class="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-2">
                        <button type="button" data-testid="area-view-treatments"
                            class="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            @click.stop="openTreatments({ area: area.area })">
                            <Icon name="ph:first-aid-kit" class="size-3.5" aria-hidden="true" />
                            {{ $t('citizens.nursingAreas.areaOverview.viewTreatments') }}
                        </button>
                        <button v-if="canCreateTreatment" type="button" data-testid="area-new-treatment"
                            class="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            @click.stop="openTreatments({ area: area.area, new: '1' })">
                            <Icon name="ph:plus" class="size-3.5" aria-hidden="true" />
                            {{ $t('citizens.nursingAreas.areaOverview.newTreatment') }}
                        </button>
                    </div>
                </div>
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { nursingAreasService } from '@/components/api/user/NursingAreasService'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { careAreaLabel } from '@/composables/careAreaOptions'
import { usePermissions } from '@/composables/usePermissions'

// The twelve health areas side by side, each showing what is going on in it,
// so seeing a citizen's nutrition no longer takes opening every record, its
// statuses and the treatment list in turn.
const props = defineProps<{ citizenUuid: string }>()

const { t } = useI18n()
const { formatDateToReadable } = useDatetimeFormatter()
const { isAtLeast, can } = usePermissions()
const router = useRouter()
const route = useRoute()

const canCreateTreatment = computed(() => isAtLeast('Admin') || can('create_citizen_health'))

// Opens the treatments section below (?open=treatments), filtered to an area,
// on one treatment's statuses, or with "new treatment" for the area; the
// treatment list follows these query params.
async function openTreatments(extra: Record<string, string>) {
    await router.push({ query: { ...route.query, open: 'treatments', area: undefined, treatment: undefined, new: undefined, ...extra } })
    await nextTick()
    const el = document.getElementById('treatments-disclosure')
    if (el) {
        const top = el.getBoundingClientRect().top + window.scrollY - 80
        window.scrollTo({ top, behavior: 'smooth' })
    }
}

const state = reactive({
    isLoading: true,
    failed: false,
    onlyActive: false,
    areas: [] as any[],
    expanded: [] as string[],
})

const visibleAreas = computed(() => state.onlyActive ? state.areas.filter(hasContent) : state.areas)

function hasContent(area: any): boolean {
    return !!(area.assessment || area.status || area.open_treatments?.length || area.open_goals?.length || area.medical_journals_count)
}

function isExpanded(key: string): boolean {
    return state.expanded.includes(key)
}

function toggle(key: string) {
    state.expanded = isExpanded(key) ? state.expanded.filter((k) => k !== key) : [...state.expanded, key]
}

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
    return PROBLEM_STATUS[value]?.class ?? 'bg-gray-100 text-gray-700'
}

onMounted(async () => {
    try {
        const response = await nursingAreasService.getCitizenAreaOverview({ citizen_uuid: props.citizenUuid })
        state.areas = response?.data ?? []
    } catch {
        state.failed = true
    }
    state.isLoading = false
})
</script>
