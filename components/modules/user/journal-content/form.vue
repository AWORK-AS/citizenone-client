<template>
    <form @submit.prevent="submitForm()" class="mt-6 max-w-xl">
        <Alert type="danger" :text="props?.error?.message"
            v-if="props.error?.message && props.error.message.length > 0" />
        <div class="space-y-3">
            <div class="space-y-1">
                <FormLabel for="name" :label="$t('journalContents.form.name')" />
                <FormTextField id="name" name="name" :placeholder="$t('journalContents.form.name')"
                    v-model="state.formJournalContent.name" />
                <FormError :error="v$?.formJournalContent?.name?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.name?.[0]" />
            </div>
            <div v-if="industryHasFeature('journalShortcuts')" class="space-y-1">
                <FormLabel for="shortcut" :label="$t('journalContents.form.shortcut')" />
                <div class="flex items-center gap-2">
                    <span class="text-gray-500" aria-hidden="true">/</span>
                    <FormTextField id="shortcut" name="shortcut" :maxLength="30"
                        :placeholder="$t('journalContents.form.shortcutPlaceholder')"
                        v-model="state.formJournalContent.shortcut" />
                </div>
                <p class="text-xs text-gray-500">{{ $t('journalContents.form.shortcutHelp') }}</p>
                <FormError :error="props?.error?.errors?.shortcut?.[0]" />
            </div>
            <div class="space-y-1">
                <p class="text-sm text-gray-600">
                    {{ $t('journalContents.form.content') }}
                </p>
                <ckeditor :editor="editor" v-model="state.formJournalContent.content" :config="editorConfig"
                    @ready="onEditorReady" />
                <ModulesUserJournalContentChoiceListInserter @insert="insertChoiceList" />
                <FormError :error="v$?.formJournalContent?.content?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.content?.[0]" />
            </div>
            <div v-if="industryHasFeature('toothChart')" class="space-y-1">
                <FormLabel for="tooth_status" :label="$t('journalContents.toothChart.status')" />
                <select id="tooth_status" v-model="state.formJournalContent.tooth_status" data-testid="tooth-status"
                    class="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#174560]">
                    <option value="">{{ $t('journalContents.toothChart.none') }}</option>
                    <option v-for="status in TOOTH_STATUSES" :key="status" :value="status">
                        {{ $t(`citizens.toothChart.statuses.${status}`) }}
                    </option>
                </select>
                <p class="text-xs text-gray-500">{{ $t('journalContents.toothChart.statusHelp') }}</p>
                <FormError :error="props?.error?.errors?.tooth_status?.[0]" />
            </div>
            <ModulesUserJournalContentServiceSelect v-model="state.formJournalContent.service_uuid"
                :error="props?.error?.errors?.service_uuid?.[0]" />
        </div>
        <div class="mt-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormButton type="button" buttonStyle="cancel" @click="navigateTo('/settings/journal-contents')">
                    {{ $t('cancel') }}
                </FormButton>
                <FormButton type="submit" buttonStyle="primary">
                    {{ props.formType === 'create' ? $t('save') :
                        $t('update') }}
                </FormButton>
            </div>
        </div>
    </form>
</template>

<script setup lang="ts">
import ClassicEditor from '@/utils/editor'
import { useVuelidate } from "@vuelidate/core"
import { required, helpers } from '@vuelidate/validators'
import { useI18n } from "vue-i18n"
import { TOOTH_STATUSES } from '@/composables/journalToothFindings'
import type { Error } from '@/types'

const props = defineProps({
    error: {
        type: Object,
        required: false,
    },
    formType: {
        type: String,
        required: true,
    },
    selectedJournalContent: {
        type: Object,
        required: false,
    },
})
const emit = defineEmits(['isPageLoading', 'submitForm'])

const { t } = useI18n()
const { industryHasFeature } = useIndustryFeatures()

const editor = ref(ClassicEditor)
const editorConfig = ref({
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
})

const state = reactive({
    error: {} as Error,
    formJournalContent: {
        name: '',
        shortcut: '',
        tooth_status: '',
        service_uuid: null as string | null,
        content: '',
    },
})

// Kept out of Vue's reactivity: CKEditor must not be proxied.
let contentEditor: any = null

function onEditorReady(editor: any) {
    contentEditor = editor
}

// A choice list goes in where the cursor is, as text the admin can still edit.
function insertChoiceList(token: string) {
    if (!contentEditor) {
        state.formJournalContent.content = `${state.formJournalContent.content ?? ''}${token}`
        return
    }
    contentEditor.model.change((writer: any) => {
        contentEditor.model.insertContent(writer.createText(token))
    })
    contentEditor.editing.view.focus()
}

watch(() => props.selectedJournalContent, (newValue: any) => {
    if (newValue != null) {
        state.formJournalContent = {
            name: newValue.name,
            shortcut: newValue.shortcut ?? '',
            tooth_status: newValue.tooth_status ?? '',
            service_uuid: newValue.service_uuid ?? null,
            content: newValue.content,
        }
    }
})

const rules = computed(() => {
    return {
        formJournalContent: {
            name: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
            content: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
        },
    }
})

const v$ = useVuelidate(rules, state)

function submitForm() {
    state.error = {}
    v$.value.$validate()
    if (!v$.value.$error) {
        emit('submitForm', state.formJournalContent)
    }
}
</script>
