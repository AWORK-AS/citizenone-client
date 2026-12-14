<template>
    <form @submit.prevent="submitForm()">
        <Alert type="danger" :text="props?.error?.message"
            v-if="props.error?.message && props.error.message.length > 0" />
        <div v-if="props.formType === 'create'" class="mb-3">
            <FormButton type="button" buttonStyle="secondary" buttonSize="xs" @click="emit('fetchPreviousStatus')">
                {{ $t('citizens.nursingAreas.statuses.form.getFromPreviousStatus') }}
            </FormButton>
        </div>
        <div class="space-y-3">
            <div class="space-y-1">
                <FormLabel :label="$t('citizens.nursingAreas.statuses.form.problemStatus')" />
                <RadioGroup v-model="state.formStatus.problem_status" class="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <RadioGroupOption as="template" v-for="option in state.options.problem_statuses" :key="option.value"
                        :value="option.value" v-slot="{ active, checked }">
                        <div :class="[
                            active ? 'ring-1 ring-offset-2' : '',
                            option.value === 'not_an_active_problem' && 'ring-green-600',
                            option.value === 'potential_problem' && 'ring-amber-500',
                            option.value === 'active_problem' && 'ring-red-600',
                            checked && option.value === 'not_an_active_problem' && 'bg-green-600 text-white ring-0',
                            checked && option.value === 'potential_problem' && 'bg-amber-500 text-white ring-0',
                            checked && option.value === 'active_problem' && 'bg-red-600 text-white ring-0',
                            !checked && option.value === 'not_an_active_problem' && 'border border-green-600 text-green-700',
                            !checked && option.value === 'potential_problem' && 'border border-amber-500 text-amber-700',
                            !checked && option.value === 'active_problem' && 'border border-red-600 text-red-700',
                            'cursor-pointer flex items-center justify-center rounded-full px-3 py-2 text-xs font-medium transition-colors'
                        ]">
                            {{ option.label }}
                        </div>
                    </RadioGroupOption>
                </RadioGroup>
                <FormError :error="props?.error?.errors?.problem_status?.[0]" />
            </div>
            <div class="space-y-1">
                <FormLabel for="date" :label="$t('citizens.nursingAreas.statuses.form.date')" />
                <FormDateField id="date" name="date" :placeholder="$t('citizens.nursingAreas.statuses.form.date')"
                    v-model="state.formStatus.date" />
                <FormError :error="v$?.formStatus?.date?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.date?.[0]" />
            </div>
            <div class="space-y-1">
                <FormLabel for="area_type" :label="$t('citizens.nursingAreas.statuses.areaTypes.areaType')" />
                <FormSelect id="area_type" :options="state.options.area_types" v-model="state.formStatus.area_type" />
                <FormError :error="v$?.formStatus?.area_type?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.area_type?.[0]" />
            </div>
            <div class="space-y-1">
                <FormLabel for="score" :label="$t('citizens.nursingAreas.statuses.form.currentLevels.currentLevel')" />
                <FormSelect id="score" :options="state.options.scores" v-model="state.formStatus.score" />
                <FormError :error="v$?.formStatus?.score?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.score?.[0]" />
            </div>
            <div class="space-y-1">
                <p class="text-sm text-gray-600">
                    {{ $t('citizens.nursingAreas.statuses.form.status') }}
                </p>
                <ckeditor :editor="editor" v-model="state.formStatus.status" :config="editorStatusConfig"></ckeditor>
                <FormError :error="v$?.formStatus?.status?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.status?.[0]" />
            </div>
        </div>
        <div class="mt-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormButton type="button" buttonStyle="cancel" @click="emit('closeModal')">
                    {{ $t('cancel') }}
                </FormButton>
                <FormButton type="submit" buttonStyle="primary" class="w-full">
                    {{ props.formType === 'create' ? $t('save') :
                        $t('update') }}
                </FormButton>
            </div>
        </div>
    </form>
</template>

<script setup lang="ts">
import ClassicEditor from '@/utils/editor'
import { RadioGroup, RadioGroupOption } from '@headlessui/vue'
import { useVuelidate } from "@vuelidate/core"
import { required, helpers } from '@vuelidate/validators'
import { useI18n } from "vue-i18n"

const props = defineProps({
    error: {
        type: Object,
        required: false,
    },
    formType: {
        type: String,
        required: true,
    },
    selectedStatus: {
        type: Object,
        required: true,
    },
})
const emit = defineEmits(['closeModal', 'submitForm', 'fetchPreviousStatus', 'areaTypeChange'])
const { t } = useI18n()
const editor = ref(ClassicEditor)
const editorStatusConfig = ref({
    // Add your custom configuration here
    toolbar: ['undo', 'redo', 'heading', '|', 'bold', 'italic', 'link', 'bulletedList', 'numberedList', 'blockQuote'],
    heading: {
        options: [
            { model: 'paragraph', title: 'Paragraph', class: 'ck-heading_paragraph' },
            { model: 'heading1', view: 'h1', title: 'Heading 1', class: 'ck-heading_heading1' },
            { model: 'heading2', view: 'h2', title: 'Heading 2', class: 'ck-heading_heading2' },
            { model: 'heading3', view: 'h3', title: 'Heading 3', class: 'ck-heading_heading3' },
            { model: 'heading4', view: 'h4', title: 'Heading 4', class: 'ck-heading_heading4' },
            { model: 'heading5', view: 'h5', title: 'Heading 5', class: 'ck-heading_heading5' },
            { model: 'heading6', view: 'h6', title: 'Heading 6', class: 'ck-heading_heading6' },
        ]
    },
    height: 500  // Set the editor height here
}) as any

const state = reactive({
    formStatus: {
        date: '',
        area_type: '',
        score: '',
        status: '',
        problem_status: '',
    },
    options: {
        problem_statuses: [
            { value: 'not_an_active_problem', label: t('citizens.nursingAreas.statuses.problemStatuses.notAnActiveProblem') },
            { value: 'potential_problem', label: t('citizens.nursingAreas.statuses.problemStatuses.potentialProblem') },
            { value: 'active_problem', label: t('citizens.nursingAreas.statuses.problemStatuses.activeProblem') },
        ],
        area_types: [
            { value: 'functional_level', label: `${t('citizens.treatments.form.areaTypes.functionalLevel')}` },
            { value: 'musculoskeletal_system', label: `${t('citizens.treatments.form.areaTypes.musculoskeletalSystem')}` },
            { value: 'nutrition', label: `${t('citizens.treatments.form.areaTypes.nutrition')}` },
            { value: 'skin_and_mucous_membranes', label: `${t('citizens.treatments.form.areaTypes.skinAndMucousMembranes')}` },
            { value: 'communication', label: `${t('citizens.treatments.form.areaTypes.communication')}` },
            { value: 'psychosocial_conditions', label: `${t('citizens.treatments.form.areaTypes.psychosocialConditions')}` },
            { value: 'respiration_and_circulation', label: `${t('citizens.treatments.form.areaTypes.respirationAndCirculation')}` },
            { value: 'sexuality', label: `${t('citizens.treatments.form.areaTypes.sexuality')}` },
            { value: 'pain_and_sensory_impressions', label: `${t('citizens.treatments.form.areaTypes.painAndSensoryImpressions')}` },
            { value: 'sleep_and_rest', label: `${t('citizens.treatments.form.areaTypes.sleepAndRest')}` },
            { value: 'knowledge_and_development', label: `${t('citizens.treatments.form.areaTypes.knowledgeAndDevelopment')}` },
            { value: 'excretion_of_waste', label: `${t('citizens.treatments.form.areaTypes.excretionOfWaste')}` },
        ],
        scores: [
            { value: 1, label: `1. ${t('citizens.nursingAreas.statuses.form.currentLevels.minorChallenges')}` },
            { value: 2, label: `2. ${t('citizens.nursingAreas.statuses.form.currentLevels.moderateChallenges')}` },
            { value: 3, label: `3. ${t('citizens.nursingAreas.statuses.form.currentLevels.significantChallenges')}` },
            { value: 4, label: `4. ${t('citizens.nursingAreas.statuses.form.currentLevels.severeChallenges')}` },
            { value: 5, label: `5. ${t('citizens.nursingAreas.statuses.form.currentLevels.verySubstantialChallenges')}` },
        ]
    },
})

onMounted(() => {
    state.formStatus = {
        date: props.selectedStatus.date,
        area_type: props.selectedStatus.area_type,
        score: props.selectedStatus.score,
        status: props.selectedStatus.status,
        problem_status: props.selectedStatus.problem_status ?? '',
    }
})

watch(() => props.selectedStatus, (newValue: any) => {
    if (newValue != null) {
        state.formStatus = {
            date: newValue.date,
            area_type: newValue.area_type,
            score: newValue.score,
            status: newValue.status,
            problem_status: newValue.problem_status ?? '',
        }
    }
})

// Lets the modal's side panel follow the area being written about.
watch(() => state.formStatus.area_type, (value) => emit('areaTypeChange', value || null), { immediate: true })

const rules = computed(() => {
    return {
        formStatus: {
            date: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
            status: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
        },
    }
})

const v$ = useVuelidate(rules, state)

function submitForm() {
    v$.value.$validate()
    if (!v$.value.$error) {
        emit('submitForm', state.formStatus)
    }
}
</script>