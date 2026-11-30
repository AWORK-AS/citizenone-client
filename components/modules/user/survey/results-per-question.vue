<template>
    <div class="space-y-4" data-testid="survey-results">
        <!-- Period, and on the questionnaire page which citizen -->
        <div class="px-4 py-4 bg-white shadow-sm ring-1 ring-gray-900/5 rounded-lg">
            <div class="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div>
                    <FormLabel :label="$t('surveys.perQuestion.period')" />
                    <FormSelect id="survey_results_period" data-testid="survey-results-period" v-model="state.preset"
                        :options="presetOptions" :canClear="false" />
                </div>
                <template v-if="state.preset === 'custom'">
                    <div>
                        <FormLabel :label="$t('surveys.perQuestion.from')" />
                        <FormDateField id="survey_results_from" v-model="state.customFrom" />
                    </div>
                    <div>
                        <FormLabel :label="$t('surveys.perQuestion.to')" />
                        <FormDateField id="survey_results_to" v-model="state.customTo" />
                    </div>
                </template>
                <div v-if="!citizenUuid && citizenOptions.length > 0">
                    <FormLabel :label="$t('surveys.perQuestion.citizen')" />
                    <FormSelect id="survey_results_citizen" data-testid="survey-results-citizen" v-model="state.citizen"
                        :options="[{ value: '', label: $t('surveys.perQuestion.allCitizens') }, ...citizenOptions]"
                        :searchable="true" :canClear="false" />
                </div>
            </div>
        </div>

        <Alert type="danger" :text="state.error" v-if="state.error" />

        <LoadingSpinner :isActive="state.isLoading">
            <div v-if="state.results" class="space-y-4">
                <p class="text-sm text-gray-600" data-testid="survey-results-respondents">
                    {{ $t('surveys.perQuestion.respondents', { count: state.results.respondents }) }}
                    · {{ formatDay(state.results.from) }} – {{ formatDay(state.results.to) }}
                </p>

                <div v-if="state.results.respondents === 0"
                    class="px-6 py-10 bg-white shadow-sm ring-1 ring-gray-900/5 rounded-lg text-center text-sm text-gray-500">
                    {{ $t('surveys.perQuestion.empty') }}
                </div>

                <div v-else class="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <template v-for="(question, index) in state.results.questions" :key="question.uuid">
                        <div v-if="!question.current && (index === 0 || state.results.questions[index - 1].current)"
                            class="xl:col-span-2 pt-2" data-testid="survey-results-earlier">
                            <h3 class="text-md font-semibold text-gray-900">{{ $t('surveys.perQuestion.earlier') }}</h3>
                            <p class="text-sm text-gray-500">{{ $t('surveys.perQuestion.earlierHelp') }}</p>
                        </div>

                        <div class="px-4 py-4 bg-white shadow-sm ring-1 ring-gray-900/5 rounded-lg space-y-2"
                            data-testid="survey-result-question" :data-type="question.type">
                            <div class="flex items-start justify-between gap-3">
                                <h4 class="text-sm font-semibold text-gray-900">
                                    <span v-if="question.current">{{ numberOf(question) }}. </span>{{ question.label }}
                                </h4>
                                <span v-if="kind(question) === 'rating' && question.average !== null"
                                    class="shrink-0 text-xs bg-primary/10 text-primary rounded-md px-2 py-1"
                                    data-testid="survey-result-average">
                                    {{ $t('surveys.perQuestion.average') }}: <b>{{ formatNumber(question.average) }}</b>
                                    <span v-if="question.levels"> / {{ question.levels }}</span>
                                </span>
                            </div>
                            <p class="text-xs text-gray-500">
                                <template v-if="question.shown < state.results.respondents">
                                    {{ $t('surveys.perQuestion.shownTo', { answered: question.answered, shown: question.shown }) }}
                                </template>
                                <template v-else>{{ $t('surveys.perQuestion.answered', { count: question.answered }) }}</template>
                            </p>

                            <p v-if="question.answered === 0" class="text-sm text-gray-400 py-4">
                                {{ $t('surveys.perQuestion.noAnswers') }}
                            </p>

                            <!-- One citizen: how the answers changed -->
                            <template v-else-if="citizenMode">
                                <VChart v-if="timelineOptionFor(question)" :option="timelineOptionFor(question)"
                                    :style="{ height: question.type === 'choice' ? `${Math.max(160, 40 * (question.options?.length ?? 3))}px` : '200px', width: '100%' }"
                                    data-testid="survey-result-timeline" />
                                <ul v-else-if="question.type !== 'datefield' || question.timeline?.length"
                                    class="divide-y divide-gray-100 text-sm">
                                    <li v-for="(point, i) in [...(question.timeline ?? [])].reverse()" :key="i"
                                        class="py-1.5 flex gap-3">
                                        <span class="text-gray-500 shrink-0 w-24">{{ formatDay(point.date) }}</span>
                                        <span class="whitespace-pre-line">{{ Array.isArray(point.value) ? point.value.join(', ') : point.value }}</span>
                                    </li>
                                </ul>
                            </template>

                            <!-- Everyone: totals -->
                            <template v-else>
                                <VChart v-if="kind(question) === 'options'" :option="optionsChartOption(question)"
                                    :style="{ height: `${Math.max(120, 38 * (question.options?.length ?? 1) + 20)}px`, width: '100%' }"
                                    data-testid="survey-result-chart" />
                                <VChart v-else-if="kind(question) === 'rating'" :option="ratingChartOption(question)"
                                    style="height: 220px; width: 100%;" data-testid="survey-result-chart" />
                                <div v-else-if="kind(question) === 'text'" class="space-y-1">
                                    <ul class="divide-y divide-gray-100 text-sm max-h-72 overflow-y-auto"
                                        data-testid="survey-result-texts">
                                        <li v-for="(text, i) in question.texts" :key="i" class="py-2">
                                            <p class="whitespace-pre-line">{{ text.answer }}</p>
                                            <p class="text-xs text-gray-500">{{ text.citizen }} · {{ formatDay(text.date) }}</p>
                                        </li>
                                    </ul>
                                    <p v-if="(question.texts_total ?? 0) > (question.texts?.length ?? 0)" class="text-xs text-gray-500">
                                        {{ $t('surveys.perQuestion.textShown', { shown: question.texts?.length, total: question.texts_total }) }}
                                    </p>
                                </div>
                                <p v-else class="text-sm text-gray-400">{{ $t('surveys.perQuestion.noGraphDate') }}</p>
                            </template>
                        </div>
                    </template>
                </div>
            </div>
        </LoadingSpinner>
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { useI18n } from 'vue-i18n'
import { surveyService } from '@/components/api/user/SurveyService'
import {
    optionsChartOption, ratingChartOption, resultKind, resultsPeriod, timelineChartOption,
    type QuestionResult, type ResultsPreset,
} from '@/composables/surveyResults'

/**
 * Roadmap #192: a questionnaire's results per question. On the questionnaire's
 * results page for everyone (with a citizen filter), on a citizen's
 * questionnaire tab for that citizen, as their answers over time.
 */
const props = defineProps({
    surveyUuid: { type: String, required: true },
    /** Set on the citizen's tab: only this citizen, shown over time. */
    citizenUuid: { type: String, default: '' },
    /** The citizens to filter by on the questionnaire page: [{ value: uuid, label }]. */
    citizenOptions: { type: Array as () => { value: string, label: string }[], default: () => [] },
})

const { t } = useI18n()

const state = reactive({
    preset: '12m' as ResultsPreset,
    customFrom: '',
    customTo: '',
    citizen: '',
    results: null as null | { respondents: number, from: string, to: string, questions: QuestionResult[] },
    isLoading: false,
    error: '',
})

const presetOptions = computed(() => (['12m', '3m', 'year', 'custom'] as ResultsPreset[])
    .map(value => ({ value, label: t(`surveys.perQuestion.presets.${value}`) })))

const selectedCitizen = computed(() => props.citizenUuid || state.citizen)
const citizenMode = computed(() => !!selectedCitizen.value)

const kind = (question: QuestionResult) => resultKind(question.type)
const timelineOptionFor = (question: QuestionResult) => timelineChartOption(question)

function numberOf(question: QuestionResult) {
    return (state.results?.questions ?? []).filter(q => q.current).findIndex(q => q.uuid === question.uuid) + 1
}

function formatDay(value: any) { return value ? moment(value).format('DD-MM-YYYY') : '' }
function formatNumber(value: number) { return Number(value).toLocaleString('da-DK', { maximumFractionDigits: 2 }) }

let requestId = 0
async function fetchResults() {
    const period = resultsPeriod(state.preset, new Date(), { from: state.customFrom, to: state.customTo })
    // A custom period waits until both ends are chosen.
    if (state.preset === 'custom' && (!period.from || !period.to)) return

    const id = ++requestId
    state.isLoading = true
    state.error = ''
    try {
        const params: Record<string, string> = { from: period.from, to: period.to }
        if (selectedCitizen.value) params.citizen_uuid = selectedCitizen.value
        const response = await surveyService.getResults(props.surveyUuid, params)
        if (id === requestId) state.results = response?.data ?? null
    } catch (error: any) {
        if (id === requestId) state.error = error?.message || t('surveys.perQuestion.loadFailed')
    }
    if (id === requestId) state.isLoading = false
}

watch(() => [props.surveyUuid, props.citizenUuid, state.preset, state.customFrom, state.customTo, state.citizen], fetchResults, { immediate: true })
</script>
