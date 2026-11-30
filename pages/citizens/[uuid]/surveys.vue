<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('citizens.tabs.surveys') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks">
                    <template #custom-link>
                        <ModulesUserCitizenBreadcrumbTrail />
                    </template>
                </Breadcrumb>
            </template>


            <div class="space-y-5">

                <ModulesUserCitizenDetailsHeader />
                <ModulesUserCitizenJournalTabs />

                <Alert type="danger" :text="state?.error?.message"
                    v-if="state.error?.message && state.error.message.length > 0" />

                <div class="flex justify-end items-center gap-x-3">
                    <FormButton buttonStyle="action" @click="openSurveyModal('send')">
                        <Icon name="ph:paper-plane-tilt" class="h-4 w-4" />
                        {{ $t('surveys.sendToCitizen') }}
                    </FormButton>
                    <FormButton buttonStyle="action" @click="openSurveyModal('fill')">
                        <Icon name="ph:pencil-simple" class="h-4 w-4" />
                        {{ $t('surveys.fillInternally') }}
                    </FormButton>
                </div>

                <LoadingSpinner :isActive="state.isPageLoading">
                    <!-- Roadmap #192: answers, the score over time and this citizen's results per question. -->
                    <TabsLocal v-if="state.assignments.length > 0" v-model="state.tab" :tabs="resultTabs" class="mb-5"
                        data-testid="survey-result-tabs" />

                    <div class="px-4 py-6 sm:p-8 bg-white shadow-sm ring-1 ring-gray-900/5 rounded-lg mb-5"
                        v-if="state.tab === 'score' && completedWithScore.length > 0">
                        <h3 class="text-md font-semibold mb-3">{{ $t('surveys.scoreOverTime') }}</h3>
                        <VChart :option="chartOption" style="height: 400px; width: 100%;" />
                    </div>

                    <div v-if="state.tab === 'perQuestion' && state.assignments.length > 0" class="space-y-4 mb-5">
                        <div class="px-4 py-4 bg-white shadow-sm ring-1 ring-gray-900/5 rounded-lg max-w-xl">
                            <FormLabel :label="$t('surveys.table.survey')" />
                            <FormSelect id="survey_results_survey" data-testid="survey-results-survey"
                                v-model="state.resultsSurveyUuid" :options="answeredSurveyOptions" :canClear="false" />
                        </div>
                        <ModulesUserSurveyResultsPerQuestion v-if="state.resultsSurveyUuid"
                            :surveyUuid="state.resultsSurveyUuid" :citizenUuid="citizenUuid" />
                    </div>

                    <div v-if="!state.isTableLoading && state.assignments.length === 0"
                        class="px-6 py-14 bg-white shadow-sm ring-1 ring-gray-900/5 rounded-lg text-center">
                        <div class="mx-auto w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                            <Icon name="ph:clipboard-text" class="h-7 w-7 text-primary" />
                        </div>
                        <h3 class="mt-4 text-lg font-semibold text-gray-900">{{ $t('surveys.empty.title') }}</h3>
                        <p class="mt-1 text-sm text-gray-500 max-w-md mx-auto">{{ $t('surveys.empty.text') }}</p>
                        <div class="mt-5 flex items-center justify-center gap-2">
                            <FormButton type="button" buttonStyle="primary" @click="openSurveyModal('send')">
                                <Icon name="ph:paper-plane-tilt" class="size-4" />{{ $t('surveys.sendToCitizen') }}
                            </FormButton>
                            <FormButton type="button" buttonStyle="action" @click="openSurveyModal('fill')">
                                <Icon name="ph:pencil-simple" class="size-4" />{{ $t('surveys.fillInternally') }}
                            </FormButton>
                        </div>
                    </div>

                    <div class="table-responsive" v-else-if="state.tab === 'answers'">
                        <Table :columnHeaders="state.columnHeaders" :data="{ data: state.assignments }"
                            :isLoading="state.isTableLoading" :sortData="state.sortData">
                            <template #body v-if="!(state.isTableLoading || state.assignments.length === 0)">
                                <tr v-for="(a, index) in state.assignments" :key="index">
                                    <td>
                                        <p class="font-medium">{{ a?.survey?.title }}</p>
                                        <p class="text-xs text-gray-500" v-if="a?.linked_to">
                                            {{ $t('surveys.linkedTo') }}: {{ linkedToLabel(a.linked_to) }} — {{ a.linked_to.name }}
                                        </p>
                                    </td>
                                    <td>
                                        <span class="inline-block text-xs font-medium px-2.5 py-0.5 rounded-full"
                                            :class="a?.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'">
                                            {{ a?.status === 'completed' ? $t('surveys.status.completed') : $t('surveys.status.pending') }}
                                        </span>
                                        <ModulesUserQuestionnaireInboxReviewStatus v-if="a?.review_status" class="mt-1"
                                            :status="a.review_status" :review="a.review" />
                                    </td>
                                    <td><p>{{ sourceLabel(a) }}</p></td>
                                    <td><p>{{ formatDate(a?.created_at) }}</p></td>
                                    <td><p>{{ a?.completed_at ? formatDate(a?.completed_at) : '-' }}</p></td>
                                    <td>
                                        <p class="font-semibold">
                                            {{ a?.score ?? '-' }}
                                            <span class="block text-xs font-normal text-gray-500"
                                                v-if="scoreLabel(a?.score, a?.survey?.score_ranges)">
                                                {{ scoreLabel(a?.score, a?.survey?.score_ranges) }}
                                            </span>
                                        </p>
                                    </td>
                                    <td>
                                        <div class="flex items-center justify-end gap-2">
                                            <FormButton v-if="a?.status === 'completed'" type="button" buttonStyle="action"
                                                @click="openAnswers(a)">
                                                <Icon name="ph:eye" class="size-4" />{{ $t('surveys.viewAnswers') }}
                                            </FormButton>
                                            <FormButton v-if="a?.status === 'completed'" type="button" buttonStyle="action"
                                                @click="openCompletedDate(a)">
                                                <Icon name="ph:calendar-blank" class="size-4" />{{ $t('surveys.table.changeDate') }}
                                            </FormButton>
                                            <FormButton type="button" buttonStyle="action" @click="deleteConfirmation(a)">
                                                <Icon name="ph:trash" class="size-4" />{{ $t('surveys.table.delete') }}
                                            </FormButton>
                                        </div>
                                    </td>
                                </tr>
                            </template>
                        </Table>
                    </div>
                </LoadingSpinner>
            </div>

            <Modal size="md"
                :title="state.surveyModal.mode === 'send' ? $t('surveys.sendToCitizen') : $t('surveys.fillInternally')"
                :show="state.surveyModal.isOpen" @close="state.surveyModal.isOpen = false">
                <template #modal-body>
                    <div class="space-y-5">
                        <div>
                            <FormLabel :label="$t('surveys.selectSurvey')" />
                            <FormSelect id="assignment_survey" v-model="state.surveyModal.surveyUuid"
                                :options="state.surveyOptions" :searchable="true" :canClear="false" />
                        </div>
                        <div class="space-y-1">
                            <FormLabel :label="$t('surveys.linkToPlanGoalSubgoal')" />
                            <p class="text-xs text-gray-500">{{ $t('surveys.linkToPlanGoalSubgoalHint') }}</p>
                            <div class="grid md:grid-cols-3 gap-x-3">
                                <div class="space-y-1">
                                    <FormLabel for="assignment_plan" :label="$t('plansandgoals.plan')" />
                                    <FormSelect id="assignment_plan" :options="state.options.plans"
                                        v-model="state.surveyModal.planUuid"
                                        @change="(planUuid: any) => fetchAllGoalsPerPlan(planUuid)" />
                                </div>
                                <div class="space-y-1">
                                    <FormLabel for="assignment_goal" :label="$t('plansandgoals.goal')" />
                                    <FormSelect id="assignment_goal" :options="state.options.goals"
                                        v-model="state.surveyModal.goalUuid"
                                        @change="(goalUuid: any) => fetchAllSubgoalsPerGoal(goalUuid)" />
                                </div>
                                <div class="space-y-1">
                                    <FormLabel for="assignment_subgoal" :label="$t('plansandgoals.subgoal')" />
                                    <FormSelect id="assignment_subgoal" :options="state.options.subgoals"
                                        v-model="state.surveyModal.subgoalUuid" />
                                </div>
                            </div>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <FormButton type="button" buttonStyle="cancel" @click="state.surveyModal.isOpen = false">
                                {{ $t('cancel') }}
                            </FormButton>
                            <FormButton type="button" buttonStyle="primary" :disabled="!state.surveyModal.surveyUuid"
                                @click="confirmSurveyModal">
                                {{ state.surveyModal.mode === 'send' ? $t('surveys.send') : $t('surveys.startFilling') }}
                            </FormButton>
                        </div>
                    </div>
                </template>
            </Modal>

            <Modal size="lg" :title="$t('surveys.answers')" :show="state.answersModal.isOpen"
                @close="state.answersModal.isOpen = false">
                <template #modal-body>
                    <div class="space-y-4">
                        <div class="flex items-center justify-between">
                            <p class="font-semibold">{{ state.answersModal.assignment?.survey?.title }}</p>
                            <span class="text-sm bg-gray-100 rounded-md px-3 py-1"
                                v-if="state.answersModal.assignment?.score !== null && state.answersModal.assignment?.score !== undefined">
                                {{ $t('surveys.score') }}: <span class="font-bold">{{ state.answersModal.assignment?.score }}</span>
                            </span>
                        </div>
                        <template v-for="(entry, index) in answerEntries" :key="index">
                            <h3 v-if="entry.heading" class="pt-2 text-base font-semibold text-gray-900">{{ entry.question }}</h3>
                            <div v-else class="bg-gray-50 rounded-md p-4 space-y-1">
                                <p class="text-sm text-gray-500">{{ entry.number }}. {{ entry.question }}</p>
                                <p class="font-medium">{{ entry.answer }}</p>
                            </div>
                        </template>
                    </div>
                </template>
            </Modal>

            <ModulesUserSurveyModalCompletedDate :isModalOpen="state.completedDateModal.isOpen"
                :assignment="state.completedDateModal.assignment"
                @close="state.completedDateModal.isOpen = false" @saved="onCompletedDateSaved" />

            <DialogConfirmation :isModalOpen="state.modal.isDeleteOpen"
                :message="$t('surveys.confirmation.deleteAssignment') + '?'"
                @close="state.modal.isDeleteOpen = false" @confirm="deleteAssignment" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { surveyService } from '@/components/api/user/SurveyService'
import { visibleSurveyQuestions } from '@/composables/surveyFollowUps'
import { planService } from '@/components/api/user/PlanService'
import { goalService } from '@/components/api/user/GoalService'
import { subgoalService } from '@/components/api/user/SubgoalService'
import { useCustomPagesStore } from '@/store/custom-pages'
import { useUserStore } from '@/store/user'
import { useI18n } from 'vue-i18n'
import { useAlert } from '@/composables/alert'
import type { Error } from '@/types'

const runtimeConfig = useRuntimeConfig()
const customPagesStore = useCustomPagesStore() as any
const userStore = useUserStore() as any
const { successAlert } = useAlert()
const { t } = useI18n()
const route = useRoute()
const citizenUuid = route?.params?.uuid as string

watch(() => userStore.getUser, (user: any) => {
    if (user?.uuid && user?.is_surveys_active === false) navigateTo('/apps')
}, { immediate: true })

const breadcrumbLinks = [{ name: 'citizens.tabs.surveys', translate: true, href: `/citizens/${citizenUuid}/surveys` }]

const state = reactive({
    error: {} as Error,
    assignments: [] as any[],
    surveyOptions: [] as any[],
    columnHeaders: [
        { name: 'surveys.table.survey', isTranslateName: true },
        { name: 'surveys.table.status', isTranslateName: true },
        { name: 'surveys.table.source', isTranslateName: true },
        { name: 'surveys.table.sent', isTranslateName: true },
        { name: 'surveys.table.completed', isTranslateName: true },
        { name: 'surveys.table.score', isTranslateName: true },
        { name: '' },
    ],
    isPageLoading: false,
    isTableLoading: false,
    surveyModal: {
        isOpen: false,
        mode: 'send' as 'send' | 'fill',
        surveyUuid: null as any,
        planUuid: null as any,
        goalUuid: null as any,
        subgoalUuid: null as any,
    },
    answersModal: { isOpen: false, assignment: null as any },
    completedDateModal: { isOpen: false, assignment: null as any },
    modal: { isDeleteOpen: false },
    selectedAssignment: {} as any,
    sortData: { sortField: 'created_at', sortOrder: 'descend' },
    options: {
        plans: [] as any[],
        goals: [] as any[],
        subgoals: [] as any[],
    },
    tab: 'answers' as 'answers' | 'score' | 'perQuestion',
    resultsSurveyUuid: '' as string,
})

// The questionnaires this citizen has answered, newest answer first.
const answeredSurveyOptions = computed(() => {
    const seen = new Map<string, string>()
    state.assignments
        .filter((a: any) => a?.status === 'completed' && a?.survey?.uuid)
        .sort((a: any, b: any) => String(b.completed_at ?? '').localeCompare(String(a.completed_at ?? '')))
        .forEach((a: any) => { if (!seen.has(a.survey.uuid)) seen.set(a.survey.uuid, a.survey.title ?? '-') })
    return [...seen].map(([value, label]) => ({ value, label }))
})

watch(answeredSurveyOptions, (options) => {
    if (!options.some(o => o.value === state.resultsSurveyUuid)) state.resultsSurveyUuid = options[0]?.value ?? ''
}, { immediate: true })

const resultTabs = computed(() => [
    { key: 'answers', label: t('surveys.resultsTabs.answers'), icon: 'ph:list-bullets' },
    ...(completedWithScore.value.length > 0 ? [{ key: 'score', label: t('surveys.resultsTabs.score'), icon: 'ph:chart-line-up' }] : []),
    ...(answeredSurveyOptions.value.length > 0 ? [{ key: 'perQuestion', label: t('surveys.resultsTabs.perQuestion'), icon: 'ph:chart-bar' }] : []),
])

const completedWithScore = computed(() =>
    state.assignments.filter((a: any) => a.status === 'completed' && a.score !== null && a.completed_at))

const chartOption = computed(() => {
    const bySurvey: Record<string, { label: string, data: any[] }> = {}
    completedWithScore.value.forEach((a: any) => {
        const key = a.survey?.uuid ?? '-'
        if (!bySurvey[key]) bySurvey[key] = { label: a.survey?.title ?? '-', data: [] }
        bySurvey[key].data.push([moment(a.completed_at).format('YYYY-MM-DD HH:mm'), a.score])
    })
    return {
        tooltip: { trigger: 'axis' },
        legend: { bottom: 0, icon: 'roundRect' },
        xAxis: { type: 'time', axisLabel: { fontSize: 11 } },
        yAxis: { name: t('surveys.score'), splitLine: { lineStyle: { type: 'dashed' } } },
        grid: { left: 50, right: 30, top: 30, bottom: 60, containLabel: true },
        series: Object.values(bySurvey).map((s) => ({
            type: 'line', name: s.label,
            data: s.data.sort((x: any, y: any) => x[0].localeCompare(y[0])),
            smooth: true, symbolSize: 8, lineStyle: { width: 3 }, emphasis: { focus: 'series' },
        })),
    }
})

const answerEntries = computed(() => {
    const a = state.answersModal.assignment
    if (!a) return []
    const entries: any[] = []
    // Headings group the questions under a topic; they take no number.
    let number = 0
    // Follow-ups the respondent never saw are left out.
    visibleSurveyQuestions(a.survey?.questions ?? [], a.answers ?? {}).forEach((q: any) => {
        const def = q.question ?? q
        if (def?.type === 'heading') {
            entries.push({ heading: true, question: def?.value })
            return
        }
        entries.push({ number: ++number, question: def?.value, answer: resolveAnswer(def, a.answers?.[q.uuid]) })
    })
    return entries
})

function resolveAnswer(def: any, answer: any) {
    if (answer === undefined || answer === null || answer === '') return '-'
    if (def?.type === 'choice') return def?.options?.[answer] ?? '-'
    if (def?.type === 'checkbox' && Array.isArray(answer)) return answer.map((i: any) => def?.options?.[i]).filter(Boolean).join(', ') || '-'
    return String(answer)
}

// A questionnaire sent to the citizen is only "filled out by" them once they have answered it.
function sourceLabel(a: any) {
    if (a?.source === 'internal') return t('surveys.source.internal')
    return a?.status === 'completed' ? t('surveys.source.citizen') : t('surveys.source.sentToCitizen')
}

function scoreLabel(score: any, ranges: any) {
    if (score === null || score === undefined || !Array.isArray(ranges)) return ''
    const hit = ranges.find((r: any) => Number(score) >= Number(r.from) && Number(score) <= Number(r.to) && r.label)
    return hit?.label ?? ''
}

function formatDate(d: any) { return d ? moment(d).format('DD-MM-YYYY HH:mm') : '-' }

function linkedToLabel(linkedTo: any) {
    if (linkedTo?.type === 'plan') return t('plansandgoals.plan')
    if (linkedTo?.type === 'goal') return t('plansandgoals.goal')
    if (linkedTo?.type === 'subgoal') return t('plansandgoals.subgoal')
    return ''
}

onMounted(() => {
    fetchAssignments()
    fetchSurveys()
    openAssignModalFromQuery()
})

async function openAssignModalFromQuery() {
    const linkType = route?.query?.link_type as string
    const linkUuid = route?.query?.link_uuid as string
    if (!linkType || !linkUuid) return

    state.surveyModal.mode = 'send'
    state.surveyModal.surveyUuid = null
    state.surveyModal.planUuid = null
    state.surveyModal.goalUuid = null
    state.surveyModal.subgoalUuid = null
    await fetchAllPlans()

    if (linkType === 'plan') {
        state.surveyModal.planUuid = linkUuid
    } else if (linkType === 'goal') {
        state.surveyModal.goalUuid = linkUuid
        state.options.goals = [{ value: linkUuid, label: t('plansandgoals.goal') }]
    } else if (linkType === 'subgoal') {
        state.surveyModal.subgoalUuid = linkUuid
        state.options.subgoals = [{ value: linkUuid, label: t('plansandgoals.subgoal') }]
    }

    state.surveyModal.isOpen = true
}

async function fetchAllPlans() {
    try {
        const response = await planService.getAllPlans(citizenUuid)
        if (response?.data) {
            state.options.plans = response.data.map((plan: any) => ({ value: plan?.uuid, label: plan?.name }))
        }
    } catch (error: any) { state.error = error }
}

async function fetchAllGoalsPerPlan(planUuid: any) {
    state.surveyModal.goalUuid = null
    state.surveyModal.subgoalUuid = null
    state.options.goals = []
    state.options.subgoals = []
    if (!planUuid) return
    try {
        const response = await goalService.getAllGoalsPerPlan(planUuid)
        if (response?.data) {
            state.options.goals = response.data.map((goal: any) => ({ value: goal?.uuid, label: goal?.name }))
        }
    } catch (error: any) { state.error = error }
}

async function fetchAllSubgoalsPerGoal(goalUuid: any) {
    state.surveyModal.subgoalUuid = null
    state.options.subgoals = []
    if (!goalUuid) return
    try {
        const response = await subgoalService.getAllSubgoals(goalUuid)
        if (response?.data) {
            state.options.subgoals = response.data.map((subgoal: any) => ({ value: subgoal?.uuid, label: subgoal?.name }))
        }
    } catch (error: any) { state.error = error }
}

async function fetchAssignments() {
    state.isTableLoading = true
    try {
        const response = await surveyService.getCitizenAssignments(citizenUuid)
        if (response?.data) state.assignments = response.data
    } catch (error: any) { state.error = error }
    state.isTableLoading = false
}

async function fetchSurveys() {
    try {
        const response = await surveyService.getAllSurveys()
        if (response?.data) {
            state.surveyOptions = response.data.filter((s: any) => s?.uuid).map((s: any) => ({ value: s?.uuid, label: s?.title }))
        }
    } catch (error: any) { state.error = error }
}

function openSurveyModal(mode: 'send' | 'fill') {
    state.surveyModal.mode = mode
    state.surveyModal.surveyUuid = null
    state.surveyModal.planUuid = null
    state.surveyModal.goalUuid = null
    state.surveyModal.subgoalUuid = null
    state.options.goals = []
    state.options.subgoals = []
    state.surveyModal.isOpen = true
    fetchAllPlans()
}

function planGoalSubgoalUuid() {
    return state.surveyModal.subgoalUuid || state.surveyModal.goalUuid || state.surveyModal.planUuid || null
}

async function confirmSurveyModal() {
    const linkUuid = planGoalSubgoalUuid()

    if (state.surveyModal.mode === 'fill') {
        const linkParam = linkUuid ? `&plan_goal_subgoal_uuid=${linkUuid}` : ''
        navigateTo(`/surveys/${state.surveyModal.surveyUuid}/fill?citizen_uuid=${citizenUuid}&from=citizen${linkParam}`)
        return
    }
    state.isPageLoading = true
    try {
        const response = await surveyService.saveAssignment(state.surveyModal.surveyUuid, {
            citizen_uuid: citizenUuid,
            plan_goal_subgoal_uuid: linkUuid,
        })
        if (response?.data) {
            state.surveyModal.isOpen = false
            successAlert(`${t('alert.success')}!`, `${t('surveys.alert.sent')}.`)
            fetchAssignments()
        }
    } catch (error: any) { state.error = error }
    state.isPageLoading = false
}

function openAnswers(a: any) { state.answersModal.assignment = a; state.answersModal.isOpen = true }
function openCompletedDate(a: any) { state.completedDateModal.assignment = a; state.completedDateModal.isOpen = true }
function onCompletedDateSaved() { state.completedDateModal.isOpen = false; fetchAssignments() }
function deleteConfirmation(a: any) { state.selectedAssignment = a; state.modal.isDeleteOpen = true }

async function deleteAssignment() {
    state.modal.isDeleteOpen = false
    state.isTableLoading = true
    try {
        const response = await surveyService.deleteAssignment(state.selectedAssignment?.survey?.uuid, state.selectedAssignment?.uuid)
        if (response) {
            successAlert(`${t('alert.success')}!`, `${t('surveys.alert.assignmentDeleted')}.`)
            fetchAssignments()
        }
    } catch (error: any) { state.error = error }
    state.isTableLoading = false
}
</script>
