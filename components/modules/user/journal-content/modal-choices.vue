<template>
    <!--
        Choosing the options of a predefined text before it goes into the note:
        "Patienten starter på {tablet | serum}" becomes the case at hand, so one
        saved text covers every medication form (see composables/journalChoiceLists).
    -->
    <Modal size="lg" :title="$t('journalContents.choices.title')" titleIcon="ph:list-checks" titleIconColor="174560"
        :show="props.isModalOpen" @close="emit('close')">
        <template #modal-body>
            <!-- Enter inserts from any field, so a text can be written without the mouse. -->
            <div ref="body" class="space-y-5" data-testid="journal-choices" @keydown.enter="onEnter">
                <p class="text-sm text-gray-600" v-if="lists.length > 0">{{ $t('journalContents.choices.hint') }}</p>

                <div v-if="fields.tooth" class="space-y-1">
                    <FormLabelWithHelp for="journal_choice_tooth" :label="$t('journalContents.toothFields.tooth')"
                        :help="$t('journalContents.toothFields.toothHelp')" :helpLabel="$t('journalContents.showHelp')" isSkippedByTab />
                    <input id="journal_choice_tooth" v-model="state.tooth" type="text" inputmode="numeric" autocomplete="off"
                        data-testid="journal-choice-tooth" :placeholder="$t('journalContents.toothFields.toothPlaceholder')"
                        class="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#174560]">
                    <p class="text-xs text-gray-500" v-if="chosenTeeth.length > 0">{{ chosenTeeth.map((tooth) => tooth.label).join(', ') }}</p>
                    <FormError :error="toothError" />
                </div>

                <div v-if="fields.surface" class="space-y-1.5">
                    <FormLabelWithHelp for="journal_choice_surface" :label="$t('journalContents.toothFields.surface')"
                        :help="$t('journalContents.toothFields.surfaceHelp')" :helpLabel="$t('journalContents.showHelp')" isSkippedByTab />
                    <div class="flex flex-wrap items-center gap-2">
                        <input id="journal_choice_surface" v-model="state.surface" type="text" autocomplete="off"
                            data-testid="journal-choice-surface" :placeholder="$t('journalContents.toothFields.surfacePlaceholder')"
                            class="w-28 rounded-lg border border-gray-300 px-3 py-2.5 text-sm uppercase outline-none placeholder:normal-case focus:border-[#174560]">
                        <button v-for="option in surfaceOptions" :key="option.letter" type="button"
                            :data-testid="`journal-choice-surface-${option.letter}`" :aria-pressed="surface.includes(option.letter)"
                            :class="['rounded-lg px-2.5 py-2 text-xs font-medium ring-1 ring-inset transition', surface.includes(option.letter)
                                ? 'bg-[#174560] text-white ring-[#174560]' : 'bg-white text-gray-600 ring-gray-200 hover:bg-gray-50']"
                            @click="toggleSurface(option.letter)">
                            {{ option.letter }} · {{ $t(`citizens.toothChart.surfaces.${option.surface}`) }}
                        </button>
                    </div>
                    <FormError :error="surfaceError" />
                </div>

                <div v-for="list in lists" :key="list.index" class="space-y-1">
                    <FormLabel :for="`journal_choice_${list.index}`"
                        :label="list.context ? `${list.index + 1}. …${list.context}` : `${list.index + 1}.`" />
                    <select :id="`journal_choice_${list.index}`" v-model.number="state.choices[list.index]"
                        :data-testid="`journal-choice-${list.index}`"
                        class="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#174560]">
                        <option v-for="(option, optionIndex) in list.options" :key="optionIndex" :value="optionIndex">
                            {{ choiceOptionLabel(option) }}
                        </option>
                    </select>
                </div>

                <div v-if="updatesChart" class="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-gray-700">
                    <label class="flex flex-1 cursor-pointer items-start gap-2">
                        <input v-model="state.isOnChart" type="checkbox" data-testid="journal-choice-chart"
                            class="mt-0.5 size-4 rounded border-gray-300 text-[#174560] focus:ring-[#174560]">
                        <span>
                            {{ $t('journalContents.toothChart.update') }}:
                            <strong>{{ $t(`citizens.toothChart.statuses.${props.toothStatus}`) }}</strong>
                            <span v-if="state.isOnChart && replaced.length > 0" class="block text-xs text-amber-700" data-testid="journal-choice-replaced">
                                {{ $t('journalContents.toothChart.replaces') }}: {{ replaced.join(', ') }}
                            </span>
                        </span>
                    </label>
                    <FormLabelWithHelp label="" :help="$t('journalContents.toothChart.updateHelp')"
                        :helpLabel="$t('journalContents.showHelp')" isSkippedByTab />
                </div>

                <!-- Agreed with the patient already: the work is marked done there instead of quoted again. -->
                <div v-if="agreed.length > 0" class="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-gray-700">
                    <label class="flex flex-1 cursor-pointer items-start gap-2">
                        <input v-model="state.isDone" type="checkbox" data-testid="journal-choice-done"
                            class="mt-0.5 size-4 rounded border-gray-300 text-[#174560] focus:ring-[#174560]">
                        <span>
                            {{ $t('journalContents.priceEstimate.markDone', { number: [...new Set(agreed.map((line) => line.estimate_number))].join(', ') }) }}:
                            <strong>{{ agreed.map((line) => line.fdi_number ? `${line.fdi_number} ${line.name}` : line.name).join(', ') }}</strong>
                        </span>
                    </label>
                    <FormLabelWithHelp label="" :help="$t('journalContents.priceEstimate.markDoneHelp')"
                        :helpLabel="$t('journalContents.showHelp')" isSkippedByTab />
                </div>

                <div v-if="props.service && !(workLines.length > 0 && estimateLines.length === 0)" class="flex items-start gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-gray-700">
                    <label class="flex flex-1 cursor-pointer items-start gap-2">
                        <input v-model="isOnEstimate" type="checkbox" data-testid="journal-choice-estimate"
                            class="mt-0.5 size-4 rounded border-gray-300 text-[#174560] focus:ring-[#174560]">
                        <span>
                            {{ draft ? $t('journalContents.priceEstimate.addTo', { number: draft.estimate_number }) : $t('journalContents.priceEstimate.addToNew') }}:
                            <strong>{{ props.service.name }}{{ price }}</strong>
                            <span v-if="already.length > 0" class="block text-xs text-amber-700" data-testid="journal-choice-already">
                                {{ $t('journalContents.priceEstimate.already', { number: already.join(', ') }) }}
                            </span>
                        </span>
                    </label>
                    <FormLabelWithHelp label="" :help="$t('journalContents.priceEstimate.addHelp')"
                        :helpLabel="$t('journalContents.showHelp')" isSkippedByTab />
                </div>

                <div class="space-y-1">
                    <p class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ $t('journalContents.choices.preview') }}</p>
                    <div class="prose prose-sm max-w-none rounded-lg border border-gray-200 bg-gray-50 px-4 py-3"
                        data-testid="journal-choices-preview" v-html="result" />
                </div>

                <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <FormButton type="button" buttonStyle="cancel" @click="emit('close')">
                        {{ $t('cancel') }}
                    </FormButton>
                    <FormButton type="button" buttonStyle="primary" data-testid="journal-choices-insert" @click="insert">
                        <Icon name="ph:text-indent" class="size-4" />
                        {{ $t('journalContents.choices.insert') }}
                    </FormButton>
                </div>
            </div>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import { choiceOptionLabel, parseChoiceLists, resolveChoiceLists } from '@/composables/journalChoiceLists'
import {
    hasChewingSurface, resolveToothFields, SURFACE_LETTERS, surfaceCode, toothFieldsIn, typedTeeth, unknownSurfaces,
} from '@/composables/journalToothFields'
import { agreedLines, alreadyOnEstimate, estimateLinesFor, openDraft, type TextService } from '@/composables/journalEstimateLines'
import { findingsFor, replacedOnChart, TOOTH_TREATMENTS } from '@/composables/journalToothFindings'
import moment from 'moment'
import { useI18n } from 'vue-i18n'

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    content: {
        type: String,
        default: '',
    },
    // A dental clinic's teeth. Without them "{tand}" is ordinary text.
    teeth: {
        type: Array as () => any[],
        default: () => [],
    },
    // What the text puts on the tooth chart, and what stands there now.
    toothStatus: {
        type: String as () => string | null,
        default: null,
    },
    recorded: {
        type: Array as () => any[],
        default: () => [],
    },
    // What the text puts on the price estimate, and the estimates the patient has.
    service: {
        type: Object as () => TextService | null,
        default: null,
    },
    estimates: {
        type: Array as () => any[],
        default: () => [],
    },
    // Agreed lines the note marks as done already.
    takenLines: {
        type: Array as () => string[],
        default: () => [],
    },
})

const emit = defineEmits(['close', 'insert'])
const { t, locale } = useI18n()
const body = ref<HTMLElement | null>(null)

const state = reactive({
    choices: [] as number[],
    // Never carried over from the last text: a tooth nobody typed must not end up in a note.
    tooth: '',
    surface: '',
    isOnChart: true,
    // Null until the person decides: then it follows whether the work is there already.
    isOnEstimate: null as boolean | null,
    isDone: true,
    isChecked: false,
})

watch(() => props.isModalOpen, (isOpen) => {
    if (!isOpen) return
    state.choices = lists.value.map(() => 0)
    state.tooth = ''
    state.surface = ''
    state.isOnChart = true
    state.isOnEstimate = null
    state.isDone = true
    state.isChecked = false
    // After the dialog has put focus on its own close button.
    if (isDental.value) setTimeout(() => body.value?.querySelector<HTMLElement>('input, select')?.focus(), 50)
})

// Writing without the mouse is for dental clinics; for others the dialog is as it was.
const isDental = computed(() => props.teeth.length > 0)
const fields = computed(() => isDental.value ? toothFieldsIn(props.content) : { tooth: false, surface: false })
const toothNumbers = computed(() => typedTeeth(state.tooth))
const chosenTeeth = computed(() => toothNumbers.value
    .map((number) => props.teeth.find((tooth) => String(tooth.fdi_number) === number))
    .filter(Boolean))
const surface = computed(() => surfaceCode(state.surface))
const surfaceOptions = computed(() => SURFACE_LETTERS.filter(({ letter }) => letter !== 'O' || !hasFrontTooth.value))
const hasFrontTooth = computed(() => chosenTeeth.value.some((tooth) => !hasChewingSurface(tooth.fdi_number)))

const toothProblem = computed(() => {
    if (!fields.value.tooth) return ''
    if (toothNumbers.value.length === 0) return t('journalContents.toothFields.needTooth')
    const unknown = toothNumbers.value.find((number) => !props.teeth.some((tooth) => String(tooth.fdi_number) === number))
    return unknown ? t('journalContents.toothFields.unknownTooth', { tooth: unknown }) : ''
})
const surfaceProblem = computed(() => {
    if (!fields.value.surface) return ''
    if (!surface.value) return t('journalContents.toothFields.needSurface')
    const unknown = unknownSurfaces(surface.value)
    if (unknown.length > 0) return t('journalContents.toothFields.unknownSurface', { surface: unknown.join(', ') })
    return surface.value.includes('O') && hasFrontTooth.value ? t('journalContents.toothFields.frontTooth') : ''
})
const toothError = computed(() => state.isChecked ? toothProblem.value : '')
const surfaceError = computed(() => state.isChecked ? surfaceProblem.value : '')

const updatesChart = computed(() => !!props.toothStatus && fields.value.tooth)
const findings = computed(() => updatesChart.value && state.isOnChart && !toothProblem.value && !surfaceProblem.value
    ? findingsFor(chosenTeeth.value, fields.value.surface ? surface.value : '', props.toothStatus as string)
    : [])
const replaced = computed(() => replacedOnChart(props.recorded, findings.value).map((row) =>
    `${row.fdi_number} ${t(`citizens.toothChart.statuses.${row.status}`)} (${t(`citizens.toothChart.surfaces.${row.surface}`)})`))

const workLines = computed(() => props.service && !toothProblem.value ? estimateLinesFor(props.service, chosenTeeth.value) : [])
// A text about something seen or planned says nothing about work being carried out.
const agreed = computed(() => !props.toothStatus || TOOTH_TREATMENTS.includes(props.toothStatus)
    ? agreedLines(props.estimates, workLines.value, props.takenLines) : [])
const doneLines = computed(() => state.isDone ? agreed.value : [])
// What is left to quote.
const estimateLines = computed(() => workLines.value.filter((line) => !doneLines.value.some((done) => done.tooth_uuid === line.tooth_uuid)))
const draft = computed(() => openDraft(props.estimates, moment().format('YYYY-MM-DD')))
const already = computed(() => alreadyOnEstimate(props.estimates, estimateLines.value))
const isOnEstimate = computed({
    get: () => state.isOnEstimate ?? already.value.length === 0,
    set: (value: boolean) => { state.isOnEstimate = value },
})
const price = computed(() => props.service?.unit_price == null ? '' : `, ${new Intl.NumberFormat(locale.value === 'en' ? 'en-GB' : 'da-DK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
}).format(props.service.unit_price)}`)

function toggleSurface(letter: string) {
    state.surface = surface.value.includes(letter)
        ? surface.value.replace(letter, '')
        : surfaceCode(surface.value + letter)
}

function onEnter(event: KeyboardEvent) {
    // On a button, Enter presses that button.
    if (!isDental.value || (event.target as HTMLElement)?.tagName === 'BUTTON') return
    event.preventDefault()
    insert()
}

// Each list with the few words before it, so "1. …starter på" says which
// choice it is without the person having to count braces.
const lists = computed(() => {
    const segments = parseChoiceLists(props.content)
    return segments.flatMap((segment, position) => {
        if (segment.type !== 'choice') return []
        const before = segments[position - 1]
        const html = before?.type === 'text' ? before.html : ''
        const text = choiceOptionLabel(props.teeth.length > 0 ? resolveToothFields(html, { tooth: '…', surface: '…' }) : html)
        const context = text.split(/\s+/).filter(Boolean).slice(-4).join(' ')
        return [{ index: segment.index, options: segment.options, context }]
    })
})

const result = computed(() => {
    const text = resolveChoiceLists(props.content, state.choices)
    if (!fields.value.tooth && !fields.value.surface) return text
    // Only what passed the check reaches the note, so nothing typed here is ever markup.
    return resolveToothFields(text, {
        tooth: toothProblem.value ? '' : toothNumbers.value.join(', '),
        surface: surfaceProblem.value ? '' : surface.value,
    })
})

function insert() {
    state.isChecked = true
    if (toothProblem.value || surfaceProblem.value) return
    emit('insert', result.value, chosenTeeth.value.map((tooth) => tooth.uuid), findings.value,
        isOnEstimate.value ? estimateLines.value : [], doneLines.value)
}
</script>
