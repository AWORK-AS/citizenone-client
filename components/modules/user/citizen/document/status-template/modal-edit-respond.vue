<template>
    <div>
        <!-- Roadmap #187: the citizen's recent notes beside the report. -->
        <ModalSideBySide sizeLeft="xl" sizeRight="xs"
            :titleLeft="$t('citizens.documents.createTemplate.createReport')" :titleRight="$t('recentNotes.title')"
            :show="props.isModalOpen" :showRightModal="showRecentNotes" @close="closeModal"
            @closeRightModal="recentNotes.hidden = true">
            <template #modal-left>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <div class="space-y-5" @focusin="rememberField">
                        <button v-if="scaleCitizenUuid && recentNotes.hidden" type="button" data-testid="recent-notes-show"
                            class="text-sm text-tertiary hover:text-tertiary-800" @click="recentNotes.hidden = false">
                            {{ $t('recentNotes.show') }}
                        </button>
                        <div class="space-y-3 px-4 py-6 sm:p-8 bg-white shadow-sm ring-1 ring-gray-900/5 rounded-lg">
                            <Alert type="danger" :text="state?.error?.message"
                                v-if="state.error?.message && state.error.message.length > 0" />
                            <h3 class="text-lg font-semibold">
                                {{ state.form?.data?.title }}
                            </h3>
                            <p class="text-sm">
                                {{ state.form?.data?.description }}
                            </p>

                            <div class="space-y-3">
                                <div>
                                    <div class="space-y-8 mt-5" v-if="state.form?.data?.form_fields?.length > 0">
                                        <div v-for="(formField, fieldIndex) in state.form?.data?.form_fields"
                                            :key="fieldIndex" class="space-y-3">
                                            <div class="bg-gray-100 rounded-md border-t-2 border-primary">
                                                <div>
                                                    <ModulesUserFormTableField
                                                        v-if="JSON.parse(formField?.field)?.type === 'table'"
                                                        :field="JSON.parse(formField?.field)"
                                                        :number="fieldIndex + 1" v-model="formField.responses" />
                                                    <ModulesUserFormScaleField
                                                        v-if="JSON.parse(formField?.field)?.type === 'scale'"
                                                        :field="JSON.parse(formField?.field)" :fieldIndex="fieldIndex"
                                                        :number="fieldIndex + 1"
                                                        :citizenUuid="scaleCitizenUuid"
                                                        :goalUuid="formField._goalUuid ?? ''"
                                                        v-model="formField.responses" />
                                                    <div v-if="JSON.parse(formField?.field)?.type === 'group_title'"
                                                        class="px-5 py-3 font-semibold text-primary border-l-4 border-primary bg-primary/5">
                                                        {{ JSON.parse(formField?.field)?.value }}
                                                    </div>
                                                    <p v-else-if="JSON.parse(formField?.field)?.type === 'group_empty'"
                                                        class="px-5 py-3 text-sm text-gray-500">
                                                        {{ $t('forms.group.noIterations') }}
                                                    </p>
                                                    <ModulesUserFormBlockStatic
                                                        v-if="['heading', 'subheading', 'paragraph', 'guidance', 'pagebreak'].includes(JSON.parse(formField?.field)?.type)"
                                                        :field="JSON.parse(formField?.field)" />
                                                    <div v-if="JSON.parse(formField?.field)?.type === 'textfield'"
                                                        class="grow">
                                                        <div class="p-5 space-y-3">
                                                            <div class="flex gap-x-3">
                                                                <div>{{ fieldIndex + 1 }}.</div>
                                                                <div class="grow space-y-3">
                                                                    <h3>
                                                                        {{ JSON.parse(formField?.field)?.value }}
                                                                        <span
                                                                            v-if="JSON.parse(formField?.field)?.required"
                                                                            class="text-red-600">
                                                                            *
                                                                        </span>
                                                                    </h3>
                                                                    <FormTextField :name="'text_field_' + fieldIndex"
                                                                        :placeholder="$t('forms.fields.enterYourAnswer')"
                                                                        v-model="formField.responses" />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div v-if="JSON.parse(formField?.field)?.type === 'textarea'"
                                                        class="grow">
                                                        <div class="p-5 space-y-3">
                                                            <div class="flex gap-x-3">
                                                                <div>{{ fieldIndex + 1 }}.</div>
                                                                <div class="grow space-y-3">
                                                                    <h3>
                                                                        {{ JSON.parse(formField?.field)?.value }}
                                                                        <span
                                                                            v-if="JSON.parse(formField?.field)?.required"
                                                                            class="text-red-600">
                                                                            *
                                                                        </span>
                                                                    </h3>
                                                                    <FormTextArea :name="'textarea_' + fieldIndex"
                                                                        :placeholder="$t('forms.fields.enterYourAnswer')"
                                                                        v-model="formField.responses" />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div v-if="JSON.parse(formField?.field)?.type === 'datefield'"
                                                        class="grow">
                                                        <div class="p-5 space-y-3">
                                                            <div class="flex gap-x-3">
                                                                <div>{{ fieldIndex + 1 }}.</div>
                                                                <div class="grow space-y-3">
                                                                    <h3>
                                                                        {{ JSON.parse(formField?.field)?.value }}
                                                                        <span
                                                                            v-if="JSON.parse(formField?.field)?.required"
                                                                            class="text-red-600">
                                                                            *
                                                                        </span>
                                                                    </h3>
                                                                    <div class="relative">
                                                                        <FormDateField
                                                                            :name="'date_field_' + fieldIndex"
                                                                            :placeholder="$t('forms.fields.enterYourAnswer')"
                                                                            v-model="formField.responses" />
                                                                        <Icon name="ph:calendar"
                                                                            class="h-5 w-5 absolute right-4 top-2.5 text-gray-500"
                                                                            aria-hidden="true" />
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div v-if="JSON.parse(formField?.field)?.type === 'choice'"
                                                        class="grow">
                                                        <div class="p-5 space-y-3">
                                                            <div class="flex gap-x-3">
                                                                <div>{{ fieldIndex + 1 }}.</div>
                                                                <div class="grow space-y-3">
                                                                    <h3>
                                                                        {{ JSON.parse(formField?.field)?.value }}
                                                                        <span
                                                                            v-if="JSON.parse(formField?.field)?.required"
                                                                            class="text-red-600">
                                                                            *
                                                                        </span>
                                                                    </h3>
                                                                    <div class="space-y-3">
                                                                        <div v-for="(radio, radioIndex) in JSON.parse(formField?.field)?.options"
                                                                            :key="radioIndex"
                                                                            class="flex items-center gap-x-2">
                                                                            <label
                                                                                class="flex items-center gap-x-2 cursor-pointer">
                                                                                <FormRadioButton
                                                                                    :name="`choice_${fieldIndex}`"
                                                                                    :value="radio"
                                                                                    :checked="formField.responses === radio"
                                                                                    @change="changeRadioButton(fieldIndex, $event)" />
                                                                                <h3>{{ radio }}</h3>
                                                                            </label>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div v-if="JSON.parse(formField?.field)?.type === 'checkbox'"
                                                        class="grow">
                                                        <div class="p-5 space-y-3">
                                                            <div class="flex gap-x-3">
                                                                <div>{{ fieldIndex + 1 }}.</div>
                                                                <div class="grow space-y-3">
                                                                    <h3>{{ JSON.parse(formField?.field)?.value }}
                                                                        <span
                                                                            v-if="JSON.parse(formField?.field)?.required"
                                                                            class="text-red-600">
                                                                            *
                                                                        </span>
                                                                    </h3>
                                                                    <div class="space-y-3">
                                                                        <div v-for="(checkbox, checkboxIndex) in JSON.parse(formField?.field)?.options"
                                                                            :key="checkboxIndex"
                                                                            class="flex items-center gap-x-2">
                                                                            <label
                                                                                class="flex items-center gap-x-2 cursor-pointer">
                                                                                <FormCheckbox
                                                                                    :name="`choice_${fieldIndex}_${checkboxIndex}`"
                                                                                    :value="Array.isArray(formField.responses) && formField.responses.includes(checkbox)"
                                                                                    @change="changeCheckbox(fieldIndex, checkbox)" />
                                                                                <h3>{{ checkbox }}</h3>
                                                                            </label>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div v-if="JSON.parse(formField?.field)?.type === 'rating'"
                                                        class="grow">
                                                        <div class="p-5 space-y-3">
                                                            <div class="flex gap-x-3">
                                                                <div>{{ fieldIndex + 1 }}.</div>
                                                                <div class="grow space-y-3">
                                                                    <h3>
                                                                        {{ JSON.parse(formField?.field)?.value }}
                                                                        <span
                                                                            v-if="JSON.parse(formField?.field)?.required"
                                                                            class="text-red-600">*</span>
                                                                    </h3>
                                                                    <div
                                                                        class="flex items-center justify-between gap-x-2">
                                                                        <button
                                                                            v-for="(rating, ratingIndex) in JSON.parse(formField?.field)?.levels"
                                                                            :key="ratingIndex"
                                                                            class="w-full h-10 flex items-center justify-center border border-gray-300 rounded-sm"
                                                                            :class="Number(formField.responses) === Number(rating) && 'bg-primary text-white'"
                                                                            @click="changeRating(fieldIndex, rating)">
                                                                            {{ rating }}
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div v-if="JSON.parse(formField?.field)?.type === 'uploadfile'"
                                                        class="grow">
                                                        <div class="p-5 space-y-3">
                                                            <div class="flex gap-x-3">
                                                                <div>{{ fieldIndex + 1 }}.</div>
                                                                <div class="grow space-y-4">
                                                                    <h3>
                                                                        {{ JSON.parse(formField?.field)?.value }}
                                                                        <span
                                                                            v-if="JSON.parse(formField?.field)?.required"
                                                                            class="text-red-600">*</span>
                                                                    </h3>

                                                                    <!-- Show current file if response exists -->
                                                                    <div v-if="formField.responses">
                                                                        <a :href="formField.responses" target="_blank"
                                                                            class="text-blue-600 underline">
                                                                            Current file
                                                                        </a>
                                                                    </div>

                                                                    <!-- File input for replacing -->
                                                                    <input type="file"
                                                                        @change="onFileChange(fieldIndex, $event)">
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div v-if="state.form?.data?.is_follow_up_enabled" class="space-y-3">
                            <div class="w-fit flex items-center cursor-pointer"
                                @click="state.useFollowUpReminder = !state.useFollowUpReminder">
                                <FormCheckbox id="use_follow_up_reminder" :value="state.useFollowUpReminder" />
                                {{ $t('plansandgoals.createStatusTemplate.form.useFollowUpReminder') }}
                            </div>
                            <p v-if="state.useFollowUpReminder && followUpDate" class="ml-6 text-sm text-gray-500">
                                {{ $t('plansandgoals.createStatusTemplate.form.setFollowUpDate') }}:
                                <span class="font-medium text-gray-700">{{ followUpDate }}</span>
                                <span class="ml-1">({{ state.form?.data?.follow_up_duration }})</span>
                            </p>
                        </div>

                        <!-- Roadmap #408: the form asks whoever fills it in to sign. -->
                        <FormSignatureBlock v-if="signatureEnabled" :key="state.signatureKey" v-model="state.signature"
                            :prefill="signatureFromUser(userStore.getUser)" :existing="existingSignature"
                            :showError="state.signatureError" />
                        <div class="space-y-1">
                            <div class="w-fit flex items-center cursor-pointer" @click="state.isDraft = !state.isDraft">
                                <FormCheckbox id="is_draft" :value="state.isDraft" />
                                {{ $t('plansandgoals.createStatusTemplate.form.saveAsDraft') }}
                            </div>
                        </div>

                        <div class="mt-6">
                            <div class="grid grid-cols-1 gap-3" :class="[canSaveAndDownload && 'md:grid-cols-2']">
                                <FormButton type="button" buttonStyle="primary" @click="submitResponse">
                                    {{ $t('save') }}
                                </FormButton>
                                <FormButton type="button" buttonStyle="primary" @click="submitResponseAndDownloadPDF"
                                    v-if="canSaveAndDownload">
                                    {{ $t('citizens.documents.createTemplate.form.saveAndDownload') }}
                                </FormButton>
                            </div>
                            <div class="mt-2 flex justify-center">
                                <FormButton type="button" buttonStyle="link" @click="closeModal()">
                                    {{ $t('cancel') }}
                                </FormButton>
                            </div>
                        </div>
                    </div>
                </LoadingSpinner>
            </template>
            <template #modal-right>
                <ModulesUserCitizenJournalRecentNotesPanel v-if="props.isModalOpen && scaleCitizenUuid"
                    :citizenUuid="scaleCitizenUuid" :sinceQuery="recentNotesSince" @insert="insertNote" />
            </template>
        </ModalSideBySide>
    </div>

</template>


<script setup lang="ts">
import { formService } from '@/components/api/user/FormService'
import { citizenDocumentTemplateService } from '@/components/api/user/CitizenDocumentTemplateService'
import { citizenDocumentStatusService } from '@/components/api/user/CitizenDocumentStatusService'
import { useI18n } from "vue-i18n"
import { useAlert } from '@/composables/alert'
import { scaleAnswerPayload } from '@/composables/scaleAnswer'
import { tableAnswerPayload } from '@/composables/tableAnswer'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { usePermissions } from '@/composables/usePermissions'
import type { Error } from '@/types'
import { useUserStore } from '@/store/user'
import { appendSignature, emptySignature, signatureFromUser, signatureMissing } from '~/utils/formSignature'
import { useRecentNotesInsert } from '@/composables/recentNotesInsert'
import { sinceQueryForStatusReport } from '@/utils/recentNotes'
import { saveAs } from 'file-saver'
import { useCitizenStore } from '@/store/citizen'

const { expandGroups, responseKey, restoreResponses } = useFormGroups()

// The scale loads the citizen's earlier measurements. The citizen comes from the
// route on a citizen page and from the store when a modal was opened without
// one; on Drive there is no citizen at all, and an empty uuid simply means no
// history is fetched.
const scaleRoute = useRoute()
const scaleCitizenStore = useCitizenStore() as any
const scaleCitizenUuid = computed(() => {
    const fromRoute = scaleRoute?.params?.uuid
    if (typeof fromRoute === 'string' && fromRoute.length > 0) return fromRoute

    return scaleCitizenStore?.getSelectedCitizen?.uuid ?? ''
})



interface FieldResponse {
    id: number
    uuid: string
    user_id: number
    attachment_id: number
    form_field_id: number
    response: any
}

const props = defineProps<{
    isModalOpen: boolean
    selectedFormStatusTemplate: Record<string, any>
    savedResponses?: FieldResponse[]
}>()

const emit = defineEmits(['close', 'closeModalNew', 'refreshDocuments'])
const { t } = useI18n()
const { successAlert } = useAlert()
const { isAtLeast, can } = usePermissions()
const canSaveAndDownload = computed(() => isAtLeast('Admin') || can('save_and_download_citizen_document'))

const state = reactive({
    error: {} as Error,
    form: [] as any,
    isPageLoading: false,
    isDraft: false,
    // Roadmap #408
    signature: emptySignature(),
    signatureError: false,
    signatureKey: 0,
    useFollowUpReminder: false,
})

const { recentNotes, rememberField, insertNote, resetRecentNotes } = useRecentNotesInsert(() => state.form?.data?.form_fields ?? [])
const recentNotesSince = computed(() => sinceQueryForStatusReport(props.selectedFormStatusTemplate, props.selectedFormStatusTemplate?.attachment_uuid))
const showRecentNotes = computed(() => !!scaleCitizenUuid.value && !recentNotes.hidden)

const { formatDateToReadable } = useDatetimeFormatter()

const followUpDate = computed(() => {
    const duration = state.form?.data?.follow_up_duration
    if (!duration) return null
    const parts = duration.split(' ')
    if (parts.length !== 2) return null
    const n = Number(parts[0])
    const unit = parts[1]?.toLowerCase()
    if (!n || !unit) return null
    const date = new Date()
    if (unit === 'days') date.setDate(date.getDate() + n)
    else if (unit === 'weeks') date.setDate(date.getDate() + n * 7)
    else if (unit === 'months') date.setMonth(date.getMonth() + n)
    else if (unit === 'years') date.setFullYear(date.getFullYear() + n)
    const yyyy = date.getFullYear()
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const dd = String(date.getDate()).padStart(2, '0')
    return formatDateToReadable(`${yyyy}-${mm}-${dd}`)
})

function closeModal() {
    emit('close')
}

function closeModalNew() {
    emit('closeModalNew')
}

function refreshDocuments() {
    emit('refreshDocuments')
}

watch(() => props.isModalOpen, (isModalOpen: any) => {
    if (isModalOpen) {
        resetRecentNotes()
        fetchForm()
    }
})

async function fetchForm() {
    state.error = {}
    state.isPageLoading = true
    try {
        state.isDraft = props.selectedFormStatusTemplate?.is_draft
        const formUuid = props.selectedFormStatusTemplate?.form_uuid
        const response = await formService.getForm(formUuid)
        if (response) {
            if (response.data?.form_fields) {
                response.data.form_fields = response.data.form_fields.map((field: any) => ({
                    ...field,
                    responses: JSON.parse(field?.field)?.type === 'checkbox' ? [] : ""
                }))
            }
            if (response.data?.form_fields) {
                response.data.form_fields = await expandGroups(response.data.form_fields, scaleCitizenUuid.value, props.selectedFormStatusTemplate?.form_uuid ?? '')
            }

            state.form = response
            // Roadmap #408: each report starts unsigned, the signer's details filled in again.
            state.signature = emptySignature()
            state.signatureError = false
            state.signatureKey++

            if (state.form?.data?.form_fields && props.savedResponses) {
                restoreResponses(state.form.data.form_fields, props.savedResponses)
            }
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

function changeRadioButton(fieldIndex: number, event: Event) {
    const target = event.target as HTMLInputElement
    state.form.data.form_fields[fieldIndex].responses = target.value
}

function changeCheckbox(fieldIndex: number, checkbox: string) {
    const responses = state.form.data.form_fields[fieldIndex].responses
    const index = responses.indexOf(checkbox)
    if (index === -1) {
        responses.push(checkbox)
    } else {
        responses.splice(index, 1)
    }
}

function changeRating(fieldIndex: number, rating: number) {
    state.form.data.form_fields[fieldIndex].responses = rating
}

function onFileChange(fieldIndex: number, event: any) {
    const file = event.target.files[0]
    state.form.data.form_fields[fieldIndex].responses = file
}

// Roadmap #408: signing, when the form asks for it.
const userStore = useUserStore() as any
const signatureEnabled = computed(() => !!state.form?.data?.signature_enabled)
const existingSignature = computed(() => null)

/** Stops a save that still needs a signature, and shows why. */
function signatureBlocked(): boolean {
    state.signatureError = signatureMissing(signatureEnabled.value, state.signature, {
        isDraft: state.isDraft,
        alreadySigned: !!existingSignature.value,
    })
    return state.signatureError
}

async function submitResponse() {
    if (signatureBlocked()) {
        return
    }
    state.error = {}
    state.isPageLoading = true
    try {
        const attachment_uuid = props.selectedFormStatusTemplate.attachment_uuid
        const current_file_uuid = props.selectedFormStatusTemplate.current_file_uuid

        let params = new FormData()
        appendSignature(params, signatureEnabled.value, state.signature)
        params.append('folder_uuid', props.selectedFormStatusTemplate?.folder_uuid?.toString())
        params.append('form_uuid', props.selectedFormStatusTemplate?.form_uuid?.toString())
        if (props.selectedFormStatusTemplate.subgoal_uuid) {
            params.append('plan_goal_subgoal_uuid', props.selectedFormStatusTemplate.subgoal_uuid?.toString())
        } else if (props.selectedFormStatusTemplate.goal_uuid) {
            params.append('plan_goal_subgoal_uuid', props.selectedFormStatusTemplate.goal_uuid?.toString())
        } else if (props.selectedFormStatusTemplate.plan_uuid) {
            params.append('plan_goal_subgoal_uuid', props.selectedFormStatusTemplate.plan_uuid?.toString())
        }
        params.append('is_draft', state.isDraft ? '1' : '0')

        if (state.useFollowUpReminder) {
            params.append('use_follow_up_date', state.useFollowUpReminder ? '1' : '0')
        }

        state.form.data.form_fields.forEach((formField: any) => {
            const fieldType = JSON.parse(formField.field)?.type
            const responseFieldKey = responseKey(formField)
            if (!responseFieldKey) return
            const fieldUuid = responseFieldKey
            // Layout blocks carry no answer, but they do carry the text that
            // ends up in the document. Without a row of their own the headings
            // never reach the generated PDF at all. The server resolves any
            // merge fields in that text before storing it.
            if (['heading', 'subheading', 'paragraph', 'guidance', 'pagebreak'].includes(fieldType)) {
                params.append(`responses[${fieldUuid}]`, JSON.parse(formField.field)?.value ?? '')

                return
            }

            if (fieldType === 'table') {
                params.append(`responses[${fieldUuid}]`, tableAnswerPayload(formField.responses))

                return
            }

            if (fieldType === 'scale') {
                params.append(`responses[${fieldUuid}]`, scaleAnswerPayload(formField.responses))

                return
            }


            if (fieldType === 'uploadfile' && formField.responses instanceof File) {
                // Handle file uploads separately
                params.append(`responses[${fieldUuid}]`, formField.responses, formField.responses.name)
            } else if (Array.isArray(formField.responses)) {
                // Handle checkboxes, which are arrays
                params.append(`responses[${fieldUuid}]`, JSON.stringify(formField.responses))
            } else {
                // Handle other field types (text, date, rating, etc.)
                params.append(`responses[${fieldUuid}]`, formField.responses)
            }
        })
        const response = await citizenDocumentTemplateService.updateDocumentResponses(params, attachment_uuid, current_file_uuid)
        if (response.data) {
            successAlert(`${t('alert.success')}!`, `${t('citizens.documents.createTemplate.alert.templateSuccessfullyAdded')}.`)
            closeModal()
            closeModalNew()
            refreshDocuments()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function submitResponseAndDownloadPDF() {
    if (signatureBlocked()) {
        return
    }
    state.error = {}
    state.isPageLoading = true
    try {
        const attachment_uuid = props.selectedFormStatusTemplate.attachment_uuid
        const current_file_uuid = props.selectedFormStatusTemplate.current_file_uuid

        let params = new FormData()
        appendSignature(params, signatureEnabled.value, state.signature)
        params.append('folder_uuid', props.selectedFormStatusTemplate?.folder_uuid?.toString())
        params.append('form_uuid', props.selectedFormStatusTemplate?.form_uuid?.toString())
        if (props.selectedFormStatusTemplate.subgoal_uuid) {
            params.append('plan_goal_subgoal_uuid', props.selectedFormStatusTemplate.subgoal_uuid?.toString())
        } else if (props.selectedFormStatusTemplate.goal_uuid) {
            params.append('plan_goal_subgoal_uuid', props.selectedFormStatusTemplate.goal_uuid?.toString())
        } else if (props.selectedFormStatusTemplate.plan_uuid) {
            params.append('plan_goal_subgoal_uuid', props.selectedFormStatusTemplate.plan_uuid?.toString())
        }
        params.append('is_draft', state.isDraft ? '1' : '0')

        if (state.useFollowUpReminder) {
            params.append('use_follow_up_date', state.useFollowUpReminder ? '1' : '0')
        }

        state.form.data.form_fields.forEach((formField: any) => {
            const fieldType = JSON.parse(formField.field)?.type
            const responseFieldKey = responseKey(formField)
            if (!responseFieldKey) return
            const fieldUuid = responseFieldKey
            // Layout blocks carry no answer, but they do carry the text that
            // ends up in the document. Without a row of their own the headings
            // never reach the generated PDF at all. The server resolves any
            // merge fields in that text before storing it.
            if (['heading', 'subheading', 'paragraph', 'guidance', 'pagebreak'].includes(fieldType)) {
                params.append(`responses[${fieldUuid}]`, JSON.parse(formField.field)?.value ?? '')

                return
            }

            if (fieldType === 'table') {
                params.append(`responses[${fieldUuid}]`, tableAnswerPayload(formField.responses))

                return
            }

            if (fieldType === 'scale') {
                params.append(`responses[${fieldUuid}]`, scaleAnswerPayload(formField.responses))

                return
            }


            if (fieldType === 'uploadfile' && formField.responses instanceof File) {
                // Handle file uploads separately
                params.append(`responses[${fieldUuid}]`, formField.responses, formField.responses.name)
            } else if (Array.isArray(formField.responses)) {
                // Handle checkboxes, which are arrays
                params.append(`responses[${fieldUuid}]`, JSON.stringify(formField.responses))
            } else {
                // Handle other field types (text, date, rating, etc.)
                params.append(`responses[${fieldUuid}]`, formField.responses)
            }
        })
        const response = await citizenDocumentTemplateService.updateDocumentResponsesAndDownloadPDF(params, attachment_uuid, current_file_uuid)
        if (response) {
            successAlert(`${t('alert.success')}!`, `${t('citizens.documents.createTemplate.alert.templateSuccessfullyAdded')}.`)
            closeModal()
            closeModalNew()
            refreshDocuments()
            saveAs(response)
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}
</script>