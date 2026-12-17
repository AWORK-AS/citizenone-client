<template>
    <form @submit.prevent="state.isAutoSaving = false; state.hasChanges = true; submitForm()">
        <Alert type="danger" :text="props?.error?.message"
            v-if="props.error?.message && props.error.message.length > 0" />
        <Alert type="danger" :text="state?.error?.message"
            v-if="state.error?.message && state.error.message.length > 0" />
        <!-- An unsaved note from earlier in this tab (closed by accident, or the session ran out). -->
        <div v-if="state.draftOffer" role="status"
            class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <span>{{ $t('journalDraft.offer', { time: draftTime(state.draftOffer.savedAt) }) }}</span>
            <span class="flex gap-3">
                <button type="button" class="font-semibold underline" @click="restoreDraft">{{ $t('journalDraft.restore') }}</button>
                <button type="button" class="underline" @click="discardDraft">{{ $t('journalDraft.discard') }}</button>
            </span>
        </div>
        <div class="space-y-3" :class="{ 'pointer-events-none select-text opacity-90': props.readonly }">
            <div v-if="state.saveFailed" class="flex items-center gap-x-1 text-red-600">
                <Icon name="ph:warning-circle" class="w-5 h-5" />
                <span class="text-base">{{ $t('citizens.citizenJournals.form.autosaveFailed') }}</span>
            </div>
            <div v-else-if="state.isAutoSaving" class="flex items-center gap-x-1">
                <Icon name="ph:spinner" class="w-5 h-5 spin" />
                <div>
                    <span class="text-base">
                        {{ $t('saving') }}
                    </span>
                    <span class="dot1">.</span>
                    <span class="dot2">.</span>
                    <span class="dot3">.</span>
                    <span class="dot4">.</span>
                    <span class="dot5">.</span>
                </div>
            </div>
            <div class="grid md:grid-cols-2 gap-x-3">
                <!-- One title field: the saved titles are offered the moment it
                     is focused, and anything else can still be typed. -->
                <div class="space-y-1">
                    <div class="flex items-center py-0.5">
                        <FormLabel for="title" :label="$t('citizens.citizenJournals.form.title')" />
                        <!-- Where the saved titles are edited. An admin's job, so only
                             they see it, and short enough to stay on one line. -->
                        <button v-if="isAtLeast('Admin')" type="button"
                            class="ml-auto text-xs text-primary hover:text-primary-700"
                            @click="navigateTo('/settings/journal-titles')">
                            {{ $t('citizens.citizenJournals.form.manageJournalTitles') }}
                        </button>
                    </div>
                    <FormComboField id="title" name="title"
                        :placeholder="$t('citizens.citizenJournals.form.titlePlaceholder')"
                        :toggleLabel="$t('citizens.citizenJournals.form.showJournalTitles')"
                        :quickPicks="6" :quickPicksLabel="$t('citizens.citizenJournals.form.quickJournalTitles')"
                        :quickPicksMoreText="(count: number) => $t('citizens.citizenJournals.form.moreJournalTitles', { count })"
                        :options="state.options.journal_titles" v-model="state.formJournal.title" />
                    <FormError :error="v$?.formJournal?.title?.$errors[0]?.$message.toString()" />
                    <FormError :error="props?.error?.errors?.title?.[0]" />
                </div>
                <div class="space-y-1">
                    <FormLabel for="date" :label="$t('citizens.citizenJournals.form.date')" />
                    <FormDateField id="date" name="date" :placeholder="$t('forms.fields.date')" v-model="state.formJournal.date" />
                    <FormError :error="v$?.formJournal?.date?.$errors[0]?.$message.toString()" />
                    <FormError :error="props?.error?.errors?.date?.[0]" />
                </div>
                <!-- A medical record note can be filed under one of the twelve health
                     areas, so it shows under that area in the health overview. -->
                <div class="space-y-1" v-if="isMedicalRecordNote">
                    <FormLabel for="area_type" :label="$t('citizens.citizenJournals.form.healthArea')" />
                    <FormSelect id="area_type" :options="healthAreaOptions" v-model="state.formJournal.area_type"
                        :placeholder="$t('citizens.citizenJournals.form.healthAreaPlaceholder')"
                        :disabled="props.readonly" />
                    <p class="text-xs text-gray-500">{{ $t('citizens.citizenJournals.form.healthAreaHelp') }}</p>
                    <FormError :error="props?.error?.errors?.area_type?.[0]" />
                </div>
            </div>
            <div v-if="state.selectedJournalTitleFields.length > 0" class="space-y-3">
                <div v-for="(field, i) in state.selectedJournalTitleFields" :key="field.uuid" class="space-y-1">
                    <FormLabel :for="`dyn_field_${field.uuid}`" :label="field.label" />
                    <FormTextArea v-if="field.field_type === 'textarea'" :name="`dyn_field_${field.uuid}`"
                        placeholder="" :rows="3" auto-capitalize
                        v-model="state.formJournal.field_answers[i].response" />
                    <FormDateField v-else-if="field.field_type === 'date'" :id="`dyn_field_${field.uuid}`"
                        :name="`dyn_field_${field.uuid}`" placeholder=""
                        v-model="state.formJournal.field_answers[i].response" />
                    <div v-else-if="field.field_type === 'radio'" class="flex flex-col gap-y-2">
                        <div v-for="option in field.options" :key="option"
                            class="flex items-center gap-x-2 cursor-pointer w-fit"
                            @click="state.formJournal.field_answers[i].response = option">
                            <FormRadioButton :name="`dyn_field_${field.uuid}`" :modelValue="option"
                                :checked="state.formJournal.field_answers[i].response === option" />
                            <span class="text-sm text-gray-600">{{ option }}</span>
                        </div>
                    </div>
                    <div v-else-if="field.field_type === 'checkbox'" class="flex flex-col gap-y-2">
                        <div v-for="option in field.options" :key="option"
                            class="flex items-center gap-x-2 cursor-pointer w-fit"
                            @click="toggleCheckboxAnswer(i, option)">
                            <FormCheckbox
                                :value="(state.formJournal.field_answers[i].response || []).includes(option)" />
                            <span class="text-sm text-gray-600">{{ option }}</span>
                        </div>
                    </div>
                    <FormTextField v-else :id="`dyn_field_${field.uuid}`" :name="`dyn_field_${field.uuid}`"
                        placeholder="" v-model="state.formJournal.field_answers[i].response" />
                </div>
            </div>
            <div class="space-y-3" v-if="linkedCompletedSurveys.length > 0">
                <p class="text-sm font-medium text-gray-700">
                    {{ $t('citizens.citizenJournals.form.linkedSurveys') }}
                </p>
                <div v-for="assignment in linkedCompletedSurveys" :key="assignment.uuid"
                    class="bg-gray-50 rounded-md p-4 space-y-2">
                    <h3 class="text-sm font-semibold">{{ assignment?.survey?.title }}</h3>
                    <div v-for="entry in linkedSurveyAnswerEntries(assignment)" :key="entry.question"
                        class="text-sm">
                        <p class="text-gray-500">{{ entry.question }}</p>
                        <p class="font-medium">{{ entry.answer }}</p>
                    </div>
                </div>
            </div>
            <!-- The level feeds the development graph, which is a care-plan measure. -->
            <div class="space-y-1" v-if="hasCarePlans && isFieldVisible('score')">
                <FormLabel for="score" :label="$t('citizens.citizenJournals.form.currentLevels.currentLevel')" />
                <FormSelect id="score" :options="state.options.scores" v-model="state.formJournal.score" />
                <FormError :error="v$?.formJournal?.score?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.score?.[0]" />
            </div>
            <!-- The wellbeing ruler, when the company has switched it on for journal
                 notes. Optional: an untouched row records nothing. -->
            <ModulesUserCitizenJournalWellbeingRuler v-if="isWellbeingRulerEnabled"
                :rows="wellbeingRows" :modelValue="state.wellbeingScores"
                @update:modelValue="onWellbeingChange" />
            <!-- The citizen's active treatments, shown in the note so staff are
                 reminded of them while they write. Picking one attaches the note
                 to it, and the note lands among the treatment's statuses. -->
            <div v-if="state.options.journal_note_treatments.length > 0"
                class="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 space-y-2">
                <p class="text-sm font-medium text-gray-700">
                    {{ $t('citizens.citizenJournals.form.activeTreatments') }}
                </p>
                <div class="flex flex-wrap gap-2">
                    <button type="button" v-for="treatment in state.options.journal_note_treatments"
                        :key="treatment.value"
                        :aria-pressed="state.formJournal.journal_note_treatment === treatment.value"
                        :class="['inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                            state.formJournal.journal_note_treatment === treatment.value
                                ? 'bg-primary text-white'
                                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-100']"
                        @click="toggleTreatment(treatment.value)">
                        <Icon :name="state.formJournal.journal_note_treatment === treatment.value ? 'ph:check' : 'ph:first-aid-kit'"
                            class="size-4" aria-hidden="true" />
                        {{ treatment.label }}
                    </button>
                </div>
                <p class="text-xs text-gray-500">
                    {{ $t('citizens.citizenJournals.form.activeTreatmentsHint') }}
                </p>
            </div>
            <div>
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formJournal.copy_journal_note_to_plan_or_goal_or_subgoal = !state.formJournal.copy_journal_note_to_plan_or_goal_or_subgoal">
                    <FormCheckbox id="copy_journal_note_to_plan_or_goal_or_subgoal"
                        :value="state.formJournal.copy_journal_note_to_plan_or_goal_or_subgoal" />
                    {{ $t('citizens.citizenJournals.form.copyJournalNoteToPlanOrGoalOrSubgoal') }}
                </div>
                <p v-if="props.formType === 'update' && state.linkedToPlan" class="mt-1 text-xs text-gray-500">
                    {{ $t('citizens.citizenJournals.form.attachmentRemovalHint') }}
                </p>
            </div>
            <!-- A direct jump to a sub-goal, so logging against one doesn't require
                 walking the Plan -> Goal -> Sub-goal cascade below every time. The
                 three fields it fills are the same ones the cascade uses, so nothing
                 downstream (validation, save) needs to know this shortcut exists. -->
            <div class="space-y-1">
                <FormLabel for="journal_note_subgoal_shortcut"
                    :label="$t('citizens.citizenJournals.form.jumpToSubgoal')" />
                <FormComboField id="journal_note_subgoal_shortcut" name="journal_note_subgoal_shortcut"
                    :placeholder="$t('citizens.citizenJournals.form.jumpToSubgoalPlaceholder')"
                    :toggleLabel="$t('citizens.citizenJournals.form.jumpToSubgoalPlaceholder')"
                    :options="state.options.journal_note_subgoal_shortcuts" v-model="state.subgoalShortcut" />
            </div>
            <!-- Plan > Goal > Sub-goal, or a single goal (enkeltmål) > Sub-goal. A single
                 goal belongs to no plan, so picking one clears the plan and goal (and the
                 other way round); the sub-goal list follows whichever of the two is picked. -->
            <div class="grid md:grid-cols-2 gap-x-3 gap-y-2"
                v-if="state.formJournal.copy_journal_note_to_plan_or_goal_or_subgoal">
                <div class="space-y-1">
                    <FormLabel for="journal_note_plan" :label="$t('citizens.citizenJournals.form.plan')" />
                    <FormSelect id="journal_note_plan" :options="state.options.journal_note_plans"
                        v-model="state.formJournal.journal_note_plan"
                        @change="(journalNotePlanUuid: any) => onJournalNotePlanChange(journalNotePlanUuid)" />
                    <FormError :error="v$?.formJournal?.journal_note_plan?.$errors[0]?.$message.toString()" />
                    <FormError :error="props?.error?.errors?.journal_note_plan?.[0]" />
                </div>
                <div class="space-y-1">
                    <FormLabel for="journal_note_goal" :label="$t('citizens.citizenJournals.form.goal')" />
                    <FormSelect id="journal_note_goal" :options="state.options.journal_note_goals"
                        v-model="state.formJournal.journal_note_goal"
                        @change="(journalNoteGoalUuid: any) => onJournalNoteGoalChange(journalNoteGoalUuid)" />
                    <FormError :error="v$?.formJournal?.journal_note_goal?.$errors[0]?.$message.toString()" />
                    <FormError :error="props?.error?.errors?.journal_note_goal?.[0]" />
                </div>
                <div class="space-y-1">
                    <FormLabel for="journal_note_single_goal" :label="$t('citizens.citizenJournals.form.singleGoal')" />
                    <FormSelect id="journal_note_single_goal" :options="state.options.journal_note_single_goals"
                        v-model="state.formJournal.journal_note_single_goal"
                        @change="(singleGoalUuid: any) => onJournalNoteSingleGoalChange(singleGoalUuid)" />
                </div>
                <div class="space-y-1">
                    <FormLabel for="journal_note_subgoals" :label="$t('citizens.citizenJournals.form.subgoal')" />
                    <FormSelect id="journal_note_subgoals" :options="state.options.journal_note_subgoals"
                        v-model="state.formJournal.journal_note_subgoal" />
                    <FormError :error="v$?.formJournal?.journal_note_subgoals?.$errors[0]?.$message.toString()" />
                    <FormError :error="props?.error?.errors?.journal_note_subgoals?.[0]" />
                </div>
                <div class="space-y-1" v-if="state.options.journal_note_treatments.length > 0">
                    <FormLabel for="journal_note_treatment" :label="$t('citizens.citizenJournals.form.treatment')" />
                    <FormSelect id="journal_note_treatment" :options="state.options.journal_note_treatments"
                        v-model="state.formJournal.journal_note_treatment"
                        @change="(treatmentUuid: any) => onJournalNoteTreatmentChange(treatmentUuid)" />
                </div>
            </div>
            <div class="space-y-1">
                <!-- task 523-->
                <div class="flex flex-wrap items-center gap-2">
                    <p class="text-sm font-medium text-gray-700">
                        {{ $t('citizens.citizenJournals.form.content') }}
                    </p>
                    <div class="flex-1 flex flex-wrap items-center gap-2 justify-end">
                        <button type="button"
                            v-if="hasPredefinedContent"
                            class="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-200 transition-colors"
                            @click="state.modal.isSelectJournalContent = true">
                            <Icon name="ph:list-bullets" class="size-4" aria-hidden="true" />
                            {{ $t('citizens.citizenJournals.form.usePredefinedcontent') }}
                        </button>
                        <input ref="contentFileInput" type="file" @change="handleContentFileChange" class="hidden" />
                        <ModulesUserCitizenDocumentsAttachFileMenu :citizenUuid="citizenUuid ? String(citizenUuid) : null" multiple
                            @computer="triggerContentFileInput" @documents="(documents) => attachDocuments(documents, 'content')">
                            <button type="button" data-testid="journal-content-attach"
                                class="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-200 transition-colors">
                                <Icon name="ph:paperclip" class="size-4" aria-hidden="true" />
                                {{ $t('citizens.citizenJournals.form.attachFile') }}
                            </button>
                        </ModulesUserCitizenDocumentsAttachFileMenu>
                        <FormButton buttonStyle="AI" buttonSize="xs" class="px-4"
                            v-if="userStore.getUser?.has_ai_access" :disabled="isTranscribing"
                            @click="toggleDictation">
                            <div class="flex items-center">
                                <Icon
                                    :name="isRecording ? 'ph:stop-circle-fill' : (isTranscribing ? 'ph:spinner' : 'ph:microphone')"
                                    :class="['h-4 w-4', isRecording && 'text-red-600 animate-pulse', isTranscribing && 'spin']"
                                    aria-hidden="true" />
                            </div>
                            {{ isRecording ? $t('citizens.citizenJournals.form.stopDictation')
                                : (isTranscribing ? $t('citizens.citizenJournals.form.transcribing')
                                    : $t('citizens.citizenJournals.form.dictate')) }}
                        </FormButton>
                        <FormButton buttonStyle="AI" buttonSize="xs" class="px-4"
                            v-if="userStore.getUser?.has_ai_access" @click="openAiGeneratePreview('content')">
                            <div class="flex items-center">
                                <Icon name="ph:sparkle" class="h-4 w-4" aria-hidden="true" />
                            </div>
                            {{ $t('citizens.citizenJournals.form.prepareWithAI') }}
                        </FormButton>
                        <!-- No seat: the same place shows what Cody would do and how to ask for it. -->
                        <FormButton buttonStyle="AI" buttonSize="xs" class="px-4"
                            v-else-if="codyPreviewOffered" @click="openCodyPreview()">
                            <div class="flex items-center">
                                <Icon name="ph:sparkle" class="h-4 w-4" aria-hidden="true" />
                            </div>
                            {{ $t('citizens.citizenJournals.form.prepareWithAI') }}
                        </FormButton>
                    </div>
                </div>
                <div class="co-editor">
                    <ckeditor :editor="editor" v-model="state.formJournal.content" :config="editorContentConfig"
                        @ready="onContentEditorReady" @focus="contentEditorUsed = true"></ckeditor>
                    <!-- The audit's "always review AI output" reminder belongs where the
                    text was generated, not only in the assistant. -->
                    <p v-if="state.formJournal.is_ai_used"
                        class="mt-1.5 flex items-start gap-1.5 text-xs text-gray-400">
                        <Icon name="ph:sparkle" class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        {{ $t('assistants.reviewNotice') }}
                    </p>
                </div>
                <p class="text-xs text-gray-400">
                    {{ $t('citizens.citizenJournals.mentions.hint') }}
                    <span v-if="hasShortcuts">&middot; {{ $t('journalContents.slashHint') }}</span>
                </p>
                <ModulesUserCitizenJournalPendingChips data-testid="journal-tooth-findings" icon="ph:tooth"
                    :items="state.toothFindings.map((finding) => `${finding.fdi_number} ${surfaceLetters(finding.surfaces)} · ${$t(`citizens.toothChart.statuses.${finding.status}`)}`)"
                    :text="$t(`journalContents.toothChart.${pendingText}`)" :isWarning="state.formJournal.is_draft"
                    :removeLabel="$t('journalContents.toothChart.remove')" @remove="(index: number) => state.toothFindings.splice(index, 1)" />
                <ModulesUserCitizenJournalPendingChips data-testid="journal-estimate-lines" icon="ph:receipt"
                    :items="state.estimateLines.map((line) => line.fdi_number ? `${line.fdi_number} · ${line.name}` : line.name)"
                    :text="$t(`journalContents.priceEstimate.${pendingText}`)" :isWarning="state.formJournal.is_draft"
                    :removeLabel="$t('journalContents.priceEstimate.remove')" @remove="(index: number) => state.estimateLines.splice(index, 1)" />
                <ModulesUserCitizenJournalPendingChips data-testid="journal-done-lines" icon="ph:check-circle"
                    :items="state.doneLines.map((line) => `${line.fdi_number ? `${line.fdi_number} · ` : ''}${line.name} (${line.estimate_number})`)"
                    :text="$t(`journalContents.priceEstimate.done.${pendingText}`)" :isWarning="state.formJournal.is_draft"
                    :removeLabel="$t('journalContents.priceEstimate.done.remove')" @remove="(index: number) => state.doneLines.splice(index, 1)" />
                <FormError :error="v$?.formJournal?.content?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.content?.[0]" />
            </div>
            <!-- A questionnaire the patient has not answered yet. It used to sit open above the note, so
                 writing a note meant scrolling past every question first (Trium). The journal page now warns
                 about it; here it stays folded under the note, for staff who fill it in with the patient. -->
            <div class="rounded-lg border border-amber-200 bg-amber-50" v-if="state.pendingSurveys.length > 0"
                data-testid="journal-pending-surveys">
                <button type="button" class="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-sm text-amber-900"
                    :aria-expanded="state.isPendingSurveysOpen" @click="state.isPendingSurveysOpen = !state.isPendingSurveysOpen">
                    <span class="flex items-center gap-2">
                        <Icon name="ph:clipboard-text" class="size-4 shrink-0" aria-hidden="true" />
                        {{ $t('citizens.citizenJournals.form.fillPendingSurveys', { count: state.pendingSurveys.length }) }}
                    </span>
                    <Icon :name="state.isPendingSurveysOpen ? 'ph:caret-up' : 'ph:caret-down'" class="size-4 shrink-0" aria-hidden="true" />
                </button>
                <div v-if="state.isPendingSurveysOpen" class="space-y-3 border-t border-amber-200 bg-white p-3 rounded-b-lg">
                    <div v-for="assignment in state.pendingSurveys" :key="assignment.uuid"
                        class="bg-gray-50 rounded-md p-4 space-y-3">
                        <h3 class="text-sm font-semibold">{{ assignment?.survey?.title }}</h3>
                        <ModulesSharedSurveyFill :ref="(el: any) => setSurveyFillRef(assignment.uuid, el)"
                            :questions="assignment?.survey?.questions ?? []"
                            :answers="state.surveyAnswers[assignment.uuid]" withLayout />
                    </div>
                </div>
            </div>
            <div class="space-y-1">
                <div class="flex justify-between items-center py-0.5">
                    <FormLabel for="journal_note_tags"
                        :label="term('journalNoteTag', $t('citizens.citizenJournals.form.journalNoteTags'))" />
                    <span class="text-xs cursor-pointer text-tertiary hover:text-tertiary-800"
                        @click="state.modal.isAddJournalNoteTagsOpen = true"
                        v-if="isAtLeast('Admin')">
                        {{ $t('journalNoteTags.addNewTag') }}
                    </span>
                </div>
                <FormSelectMultiple id="journal_note_tags" :options="state.options.journal_note_tags"
                    v-model="state.formJournal.journal_note_tags" />
                <FormError :error="v$?.formJournal?.journal_note_tags?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.journal_note_tags_uuid?.[0]" />
            </div>
            <div class="space-y-1" v-if="isFieldVisible('notify_colleagues')">
                <FormLabel :label="$t('citizens.citizenJournals.form.notifyColleagues')" />
                <FormSelectMultiple id="mentioned_colleagues" :options="state.options.colleagues"
                    :placeholder="$t('citizens.citizenJournals.form.notifyColleaguesPlaceholder')"
                    v-model="state.formJournal.mentioned_user_uuids" />
                <p class="text-xs text-gray-400">{{ $t('citizens.citizenJournals.form.notifyColleaguesHint') }}</p>
                <!-- Who was already notified about the note, through this field or
                     an @-mention. Not kept in formJournal: it is not edited here. -->
                <div v-if="props.formType === 'update' && state.notifiedUsers.length > 0"
                    class="flex flex-wrap items-center gap-1.5 pt-1" data-test="journal-notified-users">
                    <span class="text-xs font-medium text-gray-600">{{ $t('citizens.citizenJournals.form.notifiedColleagues') }}:</span>
                    <span v-for="notified in state.notifiedUsers" :key="notified.uuid"
                        class="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                        <Icon name="ph:bell-simple" class="size-3" aria-hidden="true" />
                        {{ notified.name }}
                    </span>
                </div>
            </div>
            <div v-if="isFieldVisible('risk_assessment')">
            <div class="space-y-2">
                <p class="text-sm font-medium text-gray-700">
                    {{ customPagesStore.getCustomPagesName?.riskAssessment }}
                </p>
                <div>
                    <RadioGroup v-model="state.formJournal.assessment"
                        class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                        <RadioGroupOption as="template" v-for="(assessment, index) in state.options.assessments"
                            :key="index" :value="assessment.value" v-slot="{ active, checked }">
                            <div :class="[
                                active ? 'ring-1 ring-offset-2' : '',
                                assessment.title === 'None' && 'ring-primary',
                                assessment.title === 'No risk' && 'ring-green-700',
                                assessment.title === 'Increased risk' && 'ring-yellow-500',
                                assessment.title === 'Acute increased risk' && 'ring-red-600',
                                checked && assessment.title === 'None' && 'bg-primary text-white ring-0 hover:bg-primary',
                                checked && assessment.title === 'No risk' && 'bg-green-700 text-white ring-0 hover:bg-green-700',
                                checked && assessment.title === 'Increased risk' && 'bg-yellow-500 text-white ring-0 hover:bg-yellow-500',
                                checked && assessment.title === 'Acute increased risk' && 'bg-red-600 text-white ring-0 hover:bg-red-600',
                                !active && !checked && assessment.title === 'None' && 'border border-primary ring-inset',
                                !active && !checked && assessment.title === 'No risk' && 'border border-green-700 ring-inset',
                                !active && !checked && assessment.title === 'Increased risk' && 'border border-yellow-500 ring-inset',
                                !active && !checked && assessment.title === 'Acute increased risk' && 'border border-red-600 ring-inset',
                                active && checked ? 'text-white ring-1' : '',
                                'cursor-pointer select-none flex items-center justify-center gap-1.5 rounded-full px-3 py-2.5 text-xs font-medium transition-all']">
                                <span v-if="assessment.title === 'None'">
                                    {{ $t('citizens.citizenJournals.form.risk.none') }}
                                </span>
                                <span v-if="assessment.title === 'No risk'">
                                    {{ $t('citizens.citizenJournals.form.risk.noRisk') }}
                                </span>
                                <span v-if="assessment.title === 'Increased risk'">
                                    {{ $t('citizens.citizenJournals.form.risk.increasedRisk') }}
                                </span>
                                <span v-if="assessment.title === 'Acute increased risk'">
                                    {{ $t('citizens.citizenJournals.form.risk.acuteIncreasedRisk') }}
                                </span>
                            </div>
                        </RadioGroupOption>
                    </RadioGroup>
                </div>
            </div>
            <div class="space-y-1 text-xs">
                <div v-if="state.formJournal.assessment === 'no risk' && citizenStore.getSelectedCitizen?.green"
                    class="bg-green-700 text-white px-4 py-3 rounded-md">
                    {{ citizenStore.getSelectedCitizen?.firstname }}
                    {{ citizenStore.getSelectedCitizen?.lastname }}
                    <span class="lowercase">
                        {{ citizenStore.getSelectedCitizen?.green }}.
                    </span>
                </div>
                <div v-if="state.formJournal.assessment === 'increased risk' && citizenStore.getSelectedCitizen?.yellow"
                    class="bg-yellow-500 text-white px-4 py-3 rounded-md">
                    {{ citizenStore.getSelectedCitizen?.firstname }}
                    {{ citizenStore.getSelectedCitizen?.lastname }}
                    <span class="lowercase">
                        {{ citizenStore.getSelectedCitizen?.yellow }}.
                    </span>
                </div>
                <div v-if="state.formJournal.assessment === 'acute increased risk' && citizenStore.getSelectedCitizen?.red"
                    class="bg-red-600 text-white px-4 py-3 rounded-md">
                    {{ citizenStore.getSelectedCitizen?.firstname }}
                    {{ citizenStore.getSelectedCitizen?.lastname }}
                    <span class="lowercase">
                        {{ citizenStore.getSelectedCitizen?.red }}.
                    </span>
                </div>
            </div>
            <div class="space-y-1" v-if="state.formJournal.assessment !== null">
                <div class="flex flex-wrap items-center gap-2">
                    <p class="text-sm font-medium text-gray-700">
                        {{ $t('citizens.citizenJournals.form.note') }}
                    </p>
                    <div class="flex-1 flex flex-wrap items-center gap-2 justify-end">
                        <input ref="riskAssessmentFileInput" type="file" @change="handleRiskAssessmentFileChange"
                            class="hidden" />
                        <ModulesUserCitizenDocumentsAttachFileMenu :citizenUuid="citizenUuid ? String(citizenUuid) : null" multiple
                            @computer="triggerRiskAssessmentFileInput" @documents="(documents) => attachDocuments(documents, 'note')">
                            <button type="button" data-testid="journal-note-attach"
                                class="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-200 transition-colors">
                                <Icon name="ph:paperclip" class="size-4" aria-hidden="true" />
                                {{ $t('citizens.citizenJournals.form.attachFile') }}
                            </button>
                        </ModulesUserCitizenDocumentsAttachFileMenu>
                        <FormButton buttonStyle="AI" buttonSize="xs" class="px-4"
                            v-if="userStore.getUser?.has_ai_access" @click="openAiGeneratePreview('note')">
                            <div class="flex items-center">
                                <Icon name="ph:sparkle" class="h-4 w-4" aria-hidden="true" />
                            </div>
                            {{ $t('citizens.citizenJournals.form.prepareWithAI') }}
                        </FormButton>
                        <!-- No seat: the same place shows what Cody would do and how to ask for it. -->
                        <FormButton buttonStyle="AI" buttonSize="xs" class="px-4"
                            v-else-if="codyPreviewOffered" @click="openCodyPreview()">
                            <div class="flex items-center">
                                <Icon name="ph:sparkle" class="h-4 w-4" aria-hidden="true" />
                            </div>
                            {{ $t('citizens.citizenJournals.form.prepareWithAI') }}
                        </FormButton>
                    </div>
                </div>
                <div class="co-editor">
                    <ckeditor :editor="editor" v-model="state.formJournal.note" :config="editorNoteConfig"></ckeditor>
                    <!-- The audit's "always review AI output" reminder belongs where the
                    text was generated, not only in the assistant. -->
                    <p v-if="state.formJournal.is_ai_used"
                        class="mt-1.5 flex items-start gap-1.5 text-xs text-gray-400">
                        <Icon name="ph:sparkle" class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        {{ $t('assistants.reviewNotice') }}
                    </p>
                </div>
                <FormError :error="v$?.formJournal?.note?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.note?.[0]" />
            </div>
            <div class="space-y-1">
                <div class="flex justify-between items-center py-0.5">
                    <FormLabel for="risk_assessment_tags"
                        :label="customPagesStore.getCustomPagesName?.riskAssessment + ' ' + $t('citizens.citizenJournals.form.tags')" />
                    <span class="text-xs cursor-pointer text-tertiary hover:text-tertiary-800"
                        @click="state.modal.isAddJournalNoteTagsOpen = true"
                        v-if="isAtLeast('Admin')">
                        {{ $t('journalNoteTags.addNewTag') }}
                    </span>
                </div>
                <FormSelectMultiple id="risk_assessment_tags" :options="state.options.risk_assessment_tags"
                    v-model="state.formJournal.risk_assessment_tags" />
                <FormError :error="v$?.formJournal?.risk_assessment_tags?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.risk_assessment_tags_uuid?.[0]" />
            </div>
            <div class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formJournal.copy_risk_assessment_to_plan_or_goal_or_subgoal = !state.formJournal.copy_risk_assessment_to_plan_or_goal_or_subgoal"
                    v-if="props.formType === 'create' && state.formJournal.assessment !== null">
                    <FormCheckbox id="copy_risk_assessment_to_plan_or_goal_or_subgoal"
                        :value="state.formJournal.copy_risk_assessment_to_plan_or_goal_or_subgoal" />
                    {{ $t('citizens.citizenJournals.form.copyRiskAssessmentToPlanOrGoalOrSubgoal') }}
                </div>
            </div>
            <div class="grid md:grid-cols-3 gap-x-3"
                v-if="state.formJournal.copy_risk_assessment_to_plan_or_goal_or_subgoal">
                <div class="space-y-1">
                    <FormLabel for="risk_assessment_plan" :label="$t('citizens.citizenJournals.form.plan')" />
                    <FormSelect id="risk_assessment_plan" :options="state.options.risk_assessment_plans"
                        v-model="state.formJournal.risk_assessment_plan"
                        @change="(RiskAssessmentPlanUuid: any) => fetchAllGoalsForRiskAssessment(RiskAssessmentPlanUuid)" />
                    <FormError :error="v$?.formJournal?.risk_assessment_plan?.$errors[0]?.$message.toString()" />
                    <FormError :error="props?.error?.errors?.risk_assessment_plan?.[0]" />
                </div>
                <div class="space-y-1">
                    <FormLabel for="risk_assessment_goal" :label="$t('citizens.citizenJournals.form.goal')" />
                    <FormSelect id="risk_assessment_goal" :options="state.options.risk_assessment_goals"
                        v-model="state.formJournal.risk_assessment_goal"
                        @change="(RiskAssessmentGoalUuid: any) => fetchAllSubgoalsForRiskAssessment(RiskAssessmentGoalUuid)" />
                    <FormError :error="v$?.formJournal?.risk_assessment_goal?.$errors[0]?.$message.toString()" />
                    <FormError :error="props?.error?.errors?.risk_assessment_goal?.[0]" />
                </div>
                <div class="space-y-1">
                    <FormLabel for="risk_assessment_subgoals" :label="$t('citizens.citizenJournals.form.subgoal')" />
                    <FormSelect id="risk_assessment_subgoals" :options="state.options.risk_assessment_subgoals"
                        v-model="state.formJournal.risk_assessment_subgoal" />
                    <FormError :error="v$?.formJournal?.risk_assessment_subgoals?.$errors[0]?.$message.toString()" />
                    <FormError :error="props?.error?.errors?.risk_assessment_subgoals?.[0]" />
                </div>
            </div>
            </div>
            <!-- The visit the note is about: put in the citizen's and the author's
                 calendar. A note written from a booking is about that booking. -->
            <!-- On an existing note, changing the visit is its own right
                 (update_citizen_journal_visit_date); without it the visit is shown. -->
            <!-- A company can hide the visit (journal form config, visit_date). The
                 payload then leaves the visit out, so a saved one is kept. -->
            <p class="text-sm" v-if="isVisitVisible && !props.bookingLinked && !canEditVisitDate && state.formJournal.visit_date">
                <span class="font-medium">{{ $t('citizens.citizenJournals.form.visit.date') }}:</span>
                {{ state.formJournal.visit_date }}<template v-if="state.formJournal.visit_time_start">,
                    {{ state.formJournal.visit_time_start }}<template v-if="state.formJournal.visit_time_end">-{{ state.formJournal.visit_time_end }}</template></template>
            </p>
            <div class="space-y-1" v-if="isVisitVisible && !props.bookingLinked && canEditVisitDate">
                <div class="grid md:grid-cols-3 gap-x-3 gap-y-2">
                    <div class="space-y-1">
                        <FormLabel for="visit_date" :label="term('visitDate', $t('citizens.citizenJournals.form.visit.date'))" />
                        <FormDateField id="visit_date" name="visit_date" :placeholder="$t('forms.fields.date')"
                            v-model="state.formJournal.visit_date" />
                        <FormError :error="props?.error?.errors?.visit_date?.[0]" />
                    </div>
                    <template v-if="state.formJournal.visit_date">
                        <div class="space-y-1">
                            <FormLabel for="visit_time_start" :label="$t('citizens.citizenJournals.form.visit.timeStart')" />
                            <FormTimeField id="visit_time_start" name="visit_time_start"
                                v-model:value="state.formJournal.visit_time_start" />
                            <FormError :error="props?.error?.errors?.visit_time_start?.[0]" />
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="visit_time_end" :label="$t('citizens.citizenJournals.form.visit.timeEnd')" />
                            <FormTimeField id="visit_time_end" name="visit_time_end"
                                v-model:value="state.formJournal.visit_time_end" />
                            <FormError :error="props?.error?.errors?.visit_time_end?.[0]" />
                        </div>
                    </template>
                </div>
                <p class="text-xs text-gray-500">{{ $t('citizens.citizenJournals.form.visit.help') }}</p>
            </div>
            <!-- Intervention hours registered with a new note, on the visit date or
                 else the note's date. One line per hour type: the visit, and the
                 admin around it. Hidden without the right, so a note is never
                 refused for hours its author may not register. -->
            <div class="space-y-2" v-if="props.formType === 'create' && canRegisterCareHours && isCareHoursVisible">
                <div class="w-fit flex items-center cursor-pointer" @click="toggleCareHours">
                    <FormCheckbox id="register_care_hours" :value="state.formJournal.register_care_hours" />
                    {{ $t('citizens.citizenJournals.form.careHours.register') }}
                </div>
                <template v-if="state.formJournal.register_care_hours">
                    <div v-for="(line, i) in state.formJournal.care_hours" :key="line.key"
                        class="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.25rem] gap-x-3 gap-y-2 items-start">
                        <div class="space-y-1">
                            <FormLabel :for="`care_hours_start_${i}`" :label="$t('citizens.citizenJournals.form.careHours.timeStart')" />
                            <FormTimeField :id="`care_hours_start_${i}`" :name="`care_hours_start_${i}`"
                                v-model:value="line.start" />
                            <FormError :error="careHoursError(line, 'date_time_start')" />
                        </div>
                        <div class="space-y-1">
                            <FormLabel :for="`care_hours_end_${i}`" :label="$t('citizens.citizenJournals.form.careHours.timeEnd')" />
                            <FormTimeField :id="`care_hours_end_${i}`" :name="`care_hours_end_${i}`"
                                v-model:value="line.end" />
                            <FormError :error="careHoursError(line, 'date_time_end')" />
                        </div>
                        <div class="space-y-1">
                            <template v-if="careHourTypeOptions.length > 0">
                                <FormLabel :for="`care_hours_type_${i}`" :label="$t('citizens.interventionHours.form.hourType')" />
                                <FormSelect :id="`care_hours_type_${i}`" :options="careHourTypeOptions" :searchable="false"
                                    :canClear="false" :canDeselect="false"
                                    v-model="line.type" />
                                <FormError :error="careHoursError(line, 'contract_hour_type_uuid')" />
                            </template>
                        </div>
                        <div class="md:pt-6">
                            <button v-if="state.formJournal.care_hours.length > 1" type="button"
                                class="flex size-9 items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-red-600"
                                :aria-label="$t('citizens.citizenJournals.form.careHours.removeLine')"
                                :title="$t('citizens.citizenJournals.form.careHours.removeLine')"
                                @click="removeCareHoursLine(i)">
                                <Icon name="ph:trash" class="h-4 w-4" aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                    <button v-if="state.formJournal.care_hours.length < MAX_CARE_HOURS_LINES" type="button"
                        class="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                        @click="addCareHoursLine">
                        <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('citizens.citizenJournals.form.careHours.addLine') }}
                    </button>
                    <p class="text-xs text-gray-500">
                        <template v-if="firstLineFollowsVisit">{{ $t('citizens.citizenJournals.form.careHours.fromVisit') }}</template>
                        {{ $t('citizens.citizenJournals.form.careHours.help', { date: careHoursDate || '-' }) }}
                    </p>
                </template>
            </div>
            <!-- The hours of a note that already exists, with their own right
                 (update_citizen_journal_care_hours) and their own save. -->
            <ModulesUserCitizenJournalEditCareHours
                v-if="props.formType === 'update' && !props.readonly && canEditCareHours && isCareHoursVisible && state.formJournal.uuid"
                :journalUuid="state.formJournal.uuid" :defaultDate="careHoursDate" />
            <div class="space-y-1" v-if="!props.hideDraft">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formJournal.is_draft = !state.formJournal.is_draft">
                    <FormCheckbox id="is_draft" :value="state.formJournal.is_draft" />
                    {{ $t('citizens.citizenJournals.form.draft') }}
                </div>
            </div>
            <!-- Internal notes are hidden from the roles an Admin has marked "cannot see
                 internal notes". Only the author or an Admin may change it. -->
            <div class="space-y-1">
                <div class="w-fit flex items-center"
                    :class="canChangeInternal ? 'cursor-pointer' : 'cursor-not-allowed opacity-60'"
                    @click="canChangeInternal && (state.formJournal.is_internal = !state.formJournal.is_internal)">
                    <FormCheckbox id="is_internal" :value="state.formJournal.is_internal" />
                    {{ $t('citizens.citizenJournals.form.internal') }}
                </div>
                <p class="text-xs text-gray-500">{{ $t('citizens.citizenJournals.form.internalHelp') }}</p>
                <FormError :error="props?.error?.errors?.is_internal?.[0]" />
            </div>
            <div class="space-y-1" v-if="isDentalClinic">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formJournal.is_visible_to_patient = !state.formJournal.is_visible_to_patient">
                    <FormCheckbox id="is_visible_to_patient" :value="state.formJournal.is_visible_to_patient" />
                    {{ $t('patient.staff.noteVisibleToPatient') }}
                </div>
                <p class="text-xs text-gray-500">{{ $t('patient.staff.noteVisibleToPatientHelp') }}</p>
            </div>
            <div class="space-y-3" v-if="userStore?.getUser?.industry === 'Dentists and dental hygienists'">
                <div class="space-y-1">
                    <div class="w-fit flex items-center cursor-pointer"
                        @click="state.formJournal.is_for_teeth = !state.formJournal.is_for_teeth">
                        <FormCheckbox id="is_for_teeth" :value="state.formJournal.is_for_teeth" />
                        {{ $t('citizens.citizenJournals.form.forTeeth') }}
                    </div>
                </div>
                <div class="space-y-1" v-if="state.formJournal.is_for_teeth">
                    <FormLabel for="teeth" :label="$t('citizens.citizenJournals.form.teeth')" />
                    <FormSelectMultiple id="teeth" :options="state.options.teeth" v-model="state.formJournal.teeth" />
                    <FormError :error="v$?.formJournal?.teeth?.$errors[0]?.$message.toString()" />
                    <FormError :error="state?.error?.errors?.teeth_uuid?.[0]" />
                </div>
                <div class="flex items-center justify-center" v-if="state.formJournal.is_for_teeth">
                    <img src="/img/journal/tooth-chart.png" alt="Tooth chart">
                </div>
            </div>
        </div>
        <div class="mt-6 border-t border-gray-100 pt-5">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormButton type="button" buttonStyle="cancel" @click="emit('closeModal')">
                    {{ $t('cancel') }}
                </FormButton>
                <FormButton v-if="!props.readonly" type="submit" buttonStyle="primary" class="w-full">
                    {{ props.formType === 'create' ? $t('save') : $t('update') }}
                </FormButton>
            </div>
        </div>
        <ModulesUserJournalNoteTagModalNew :isModalOpen="state.modal.isAddJournalNoteTagsOpen"
            @close="state.modal.isAddJournalNoteTagsOpen = false" @refreshJournalNoteTags="fetchAllJournalNoteTags" />

        <ModulesUserJournalContentModalSelect :isModalOpen="state.modal.isSelectJournalContent"
            @close="state.modal.isSelectJournalContent = false" @select="onSelectJournalContent" />
        <ModulesUserJournalContentModalChoices :isModalOpen="state.modal.isChoosingJournalContent"
            :content="state.choicesContent" :teeth="isDentalClinic ? state.options.teeth : []"
            :toothStatus="state.choicesToothStatus" :recorded="state.recordedTeeth"
            :service="state.choicesService" :estimates="state.estimates"
            :takenLines="state.doneLines.map((line) => line.line_uuid)"
            @close="closeChoices"
            @insert="onChoicesInsert" />

        <DialogConfirmation :isModalOpen="state.modal.isUpgradeStorageOpen && !isDesktopApp"
            :title="$t('citizens.documents.upgradeStorage')"
            :message="state.error?.message + ' ' + $t('citizens.documents.confirmation.upgradeStorageConfirmation') + '?'"
            @close="closeUpgradeStorageModal" @confirm="navigateTo(`/storage/upgrade`)" />

        <!-- Audit P2.1/P2.2/P2.3/P2.4: before generating with AI, show what will be
        included, let the user deselect specific journals/plans, and remind them to
        always review the result. -->
        <DialogConfirmation :isModalOpen="state.modal.isAiGeneratePreviewOpen"
            :title="$t('citizens.citizenJournals.form.aiGenerate.title')"
            :message="$t('citizens.citizenJournals.form.aiGenerate.description')"
            @close="state.modal.isAiGeneratePreviewOpen = false" @confirm="confirmAiGenerate">
            <template #extra>
                <div v-if="state.aiGenerate.isLoading" class="text-sm text-gray-400 py-3">
                    {{ $t('citizens.citizenJournals.form.aiGenerate.loading') }}
                </div>
                <div v-else class="mt-3 space-y-3 max-h-56 overflow-y-auto">
                    <div v-if="state.aiGenerate.journals.length > 0">
                        <p class="text-xs font-medium text-gray-500 mb-1">
                            {{ $t('citizens.citizenJournals.form.aiGenerate.journals') }}
                        </p>
                        <label v-for="journal in state.aiGenerate.journals" :key="journal.uuid"
                            class="flex items-center gap-2 py-1 text-sm text-gray-700">
                            <input type="checkbox" :value="journal.uuid" v-model="state.aiGenerate.includedJournalUuids" />
                            <span class="truncate">{{ journal.title }} — {{ journal.date }}</span>
                        </label>
                    </div>
                    <div v-if="state.aiGenerate.plans.length > 0">
                        <p class="text-xs font-medium text-gray-500 mb-1">
                            {{ $t('citizens.citizenJournals.form.aiGenerate.plans') }}
                        </p>
                        <label v-for="plan in state.aiGenerate.plans" :key="plan.uuid"
                            class="flex items-center gap-2 py-1 text-sm text-gray-700">
                            <input type="checkbox" :value="plan.uuid" v-model="state.aiGenerate.includedPlanUuids" />
                            <span class="truncate">{{ plan.name }}</span>
                        </label>
                    </div>
                    <p class="text-xs text-gray-400">
                        {{ $t('citizens.citizenJournals.form.aiGenerate.redactionNotice') }}
                    </p>
                    <p class="text-xs text-gray-400 flex items-start gap-1.5">
                        <Icon name="ph:warning-circle" class="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span>{{ $t('assistants.reviewNotice') }}</span>
                    </p>
                </div>
            </template>
        </DialogConfirmation>
    </form>
</template>

<script setup lang="ts">
import { usePermissions } from '@/composables/usePermissions'
import { aIAssistantService } from '@/components/api/user/AIAssistantService'
import { formFieldConfigService } from '@/components/api/user/FormFieldConfigService'
import { journalService } from '@/components/api/user/JournalService'
import { journalNoteTagService } from '@/components/api/user/JournalNoteTagService'
import { journalTitleService } from '@/components/api/user/JournalTitleService'
import { toothChartService } from '@/components/api/user/ToothChartService'
import { priceEstimateService } from '@/components/api/user/PriceEstimateService'
import type { AgreedLine, EstimateLine, TextService } from '@/composables/journalEstimateLines'
import { surfaceLetters, type ToothFinding } from '@/composables/journalToothFindings'
import { teethService } from '@/components/api/user/TeethService'
import { planService } from '@/components/api/user/PlanService'
import { goalService } from '@/components/api/user/GoalService'
import { subgoalService } from '@/components/api/user/SubgoalService'
import { treatmentService } from '@/components/api/user/TreatmentService'
import { userService } from '@/components/api/user/UserService'
import { surveyService } from '@/components/api/user/SurveyService'
import { citizenChildService } from '@/components/api/user/CitizenChildService'
import { RadioGroup, RadioGroupOption } from '@headlessui/vue'
import ClassicEditor from '@/utils/editor'
import { Mention } from 'ckeditor5'
import { MentionCustomization, mentionConfig } from '@/utils/journal-mentions'
import { onShortcutPicked, renderShortcutItem, useShortcutFeed, type ShortcutFeedItem } from '@/utils/journal-shortcuts'
import { useDentalTextTooltip } from '@/composables/useDentalTextTooltip'
import { toothFieldsIn, toothLabel } from '@/composables/journalToothFields'
import { AutoCapitalize } from '@/utils/editor-auto-capitalize'
import { useVuelidate } from "@vuelidate/core"
import { required, helpers } from '@vuelidate/validators'
import { useAssistantStore } from '@/store/assistant'
import { useDictation } from '@/composables/useDictation'
import { useCitizenStore } from '@/store/citizen'
import { useUserStore } from '@/store/user'
import { companyHasModule } from '@/composables/pageAccess'
import { useI18n } from "vue-i18n"
import { attachEach, attachFailure, attachFormData, attachmentLinkHtml, type PickedDocument } from '@/utils/attachFromDocuments'
import { useCustomPagesStore } from '@/store/custom-pages'
import { useDepartmentStore } from '@/store/department'
import { useTerminology } from '@/composables/useTerminology'
import type { Error } from '@/types'
import type { PropType } from 'vue'
import { useCareHourTypes } from '@/composables/careHourTypeList'
import { careAreaOptions } from '@/composables/careAreaOptions'
import {
    defaultHourTypeUuid, extraLineHourTypeUuid, firstLineTakesVisit, hourTypeChoices, journalCareHoursRequest, nextLineStart,
    type CareHoursLine,
} from '@/composables/careHourTypes'
import { countChoiceLists } from '@/composables/journalChoiceLists'
import { draftKey, hasWriting, loadDraft, saveDraft, clearDraft, type JournalNoteDraft } from '@/composables/journalNoteDraft'

const isDesktopApp = useIsDesktopApp()

const { isAtLeast, can } = usePermissions()

const props = defineProps({
    error: {
        type: Object,
        required: false,
    },
    formType: {
        type: String,
        required: true,
    },
    selectedJournal: {
        type: Object,
        required: true,
    },
    readonly: {
        type: Boolean,
        default: false,
    },
    /** The citizen a new note is for. Turns on the tab-local draft (composables/journalNoteDraft.ts). */
    draftCitizenUuid: {
        type: String,
        default: null,
    },
    /** The citizen the note is about, where the page is not a citizen's (the calendar). */
    citizenUuid: {
        type: String,
        default: null,
    },
    /** Opened from the Health tab's medical records (lægejournal) section. */
    isMedicalRecord: {
        type: Boolean,
        default: false,
    },
    /** Written from a booking: the booking is the visit, so no visit date is asked for. */
    bookingLinked: {
        type: Boolean,
        default: false,
    },
    /** A note that also completes a booking cannot be a draft. */
    hideDraft: {
        type: Boolean,
        default: false,
    },
    /** Times to start the intervention hours from ('HH:mm'), e.g. the booking's. */
    presetCareHours: {
        type: Object as PropType<{ start: string, end: string } | null>,
        default: null,
    },
})
const emit = defineEmits(['closeModal', 'isPageLoading', 'submitForm', 'planGoalSubgoalSelected', 'dirtyChange'])
const citizenStore = useCitizenStore() as any
const departmentStore = useDepartmentStore() as any
const userStore = useUserStore() as any

// Same rule as the follow-up bell on the citizen header.
const hasCarePlans = computed(() => userStore?.getUser?.company?.onboarding_preferences?.modules?.carePlans !== false)

// The patient portal only exists for dental clinics, so the sharing switch is
// only offered there. Same rule as the other dental features: the industry's
// system name, with the English industry name still counting until every
// install is migrated.
const isDentalClinic = computed(() => {
    const industry = userStore?.getUser?.company?.industry

    return industry?.system_name === 'dental'
        || industry?.en_name === 'Dentists and dental hygienists'
        || userStore?.getUser?.industry === 'Dentists and dental hygienists'
})
const hasPredefinedContent = computed(() =>
    userStore.getUser?.company?.onboarding_preferences?.modules?.predefinedContent !== false)
// Dental too: price estimates are theirs alone.
const usesPriceEstimates = usePriceEstimates()
// Dental clinics only: for everyone else "/" is just a character.
const hasShortcuts = computed(() => isDentalClinic.value && hasPredefinedContent.value)
const shortcuts = useShortcutFeed()
const { tooltip: textTooltip } = useDentalTextTooltip()
const language = useI18n()

const { t } = useI18n()

// Only a medical record note is filed under a health area.
const isMedicalRecordNote = computed(() => props.isMedicalRecord || !!props.selectedJournal?.is_medical_record)
const healthAreaOptions = computed(() => careAreaOptions(t))
const { term } = useTerminology()
const customPagesStore = useCustomPagesStore() as any
const router = useRouter()
const citizenUuid = props.citizenUuid || router?.currentRoute?.value?.params?.uuid
const contentFileInput = ref(null) as any
const riskAssessmentFileInput = ref(null) as any
let autoSaveInterval = null as any
// Bumped on every edit, so a save that was in flight while the person kept
// typing does not clear the changes it did not contain.
let changeVersion = 0
let isInitialized = true
let suppressChangeTracking = true
// Tracks the template text last auto-inserted from a selected title, so
// switching titles swaps templates but never clobbers text the user typed.
let lastAppliedTitleTemplate = ''

const editor = ref(ClassicEditor)
const editorContentConfig = ref({
    // Add your custom configuration here
    toolbar: ['undo', 'redo', 'heading', '|', 'bold', 'italic', 'link', 'bulletedList', 'numberedList', 'blockQuote', 'imageUpload'],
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
    extraPlugins: [ContentUploadAdapterPlugin, Mention, MentionCustomization, AutoCapitalize],
    // Roadmap 357: @ tags a colleague (notified) or a citizen (initials only).
    // "/" inserts a predefined text, by its shortcut or name.
    mention: mentionConfig([{
        marker: '/',
        feed: (term: string) => hasShortcuts.value ? shortcuts.feed(term) : [],
        itemRenderer: (item: ShortcutFeedItem) => renderShortcutItem(item, textTooltip(item)),
        minimumCharacters: 0,
    }]),
    height: 500  // Set the editor height here
}) as any
const editorNoteConfig = ref({
    // Add your custom configuration here
    toolbar: ['undo', 'redo', 'heading', '|', 'bold', 'italic', 'link', 'bulletedList', 'numberedList', 'blockQuote', 'imageUpload'],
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
    extraPlugins: [NoteUploadAdapterPlugin, Mention, MentionCustomization, AutoCapitalize],
    mention: mentionConfig(),
    height: 500  // Set the editor height here
}) as any

const state = reactive({
    // Colleagues already notified about the note (edit only), read-only.
    notifiedUsers: [] as { uuid: string, name: string }[],
    isAutoSaving: false,
    saveFailed: false,
    isSaveInFlight: false,
    error: {} as Error,
    formJournal: {
        id: '',
        uuid: '',
        content: '',
        journal_note_tags: [],
        date: '',
        copy_journal_note_to_plan_or_goal_or_subgoal: false,
        journal_note_plan: '',
        journal_note_goal: '',
        journal_note_single_goal: '',
        journal_note_subgoal: '',
        journal_note_treatment: '',
        copy_risk_assessment_to_plan_or_goal_or_subgoal: false,
        risk_assessment_plan: '',
        risk_assessment_goal: '',
        risk_assessment_subgoal: '',
        title: '',
        is_draft: false,
        is_internal: false,
        is_visible_to_patient: false,
        is_ai_used: false,
        area_type: null,
        assessment: null,
        note: '',
        risk_assessment_tags: [],
        score: '',
        teeth: [],
        is_for_teeth: false,
        mentioned_user_uuids: [],
        field_answers: [] as Array<{ journal_title_field_uuid: string, response: string | string[] }>,
        ...emptyVisitAndHours(),
    } as any,
    selectedJournalTitleFields: [] as Array<{ uuid: string, label: string, field_type: string, options: string[] }>,
    // The "jump to a sub-goal" shortcut's own selection - kept separate from
    // formJournal.journal_note_subgoal since picking here also has to drive
    // the plan/goal cascade below it, not just the final field.
    subgoalShortcut: '',
    // The note was already attached to something when the edit form opened -
    // only used to explain what unticking the box does.
    linkedToPlan: false,
    pendingSurveys: [] as any[],
    isPendingSurveysOpen: false,
    surveyAnswers: {} as Record<string, Record<string, any>>,
    hasChanges: false,
    draftOffer: null as JournalNoteDraft | null,
    modal: {
        isAddJournalNoteTagsOpen: false,
        isUpgradeStorageOpen: false,
        isSelectJournalContent: false,
        isChoosingJournalContent: false,
        isAiGeneratePreviewOpen: false,
    },
    // A predefined text with choice lists, while its options are being chosen.
    choicesContent: '',
    choicesToothStatus: null as string | null,
    // The patient's tooth chart as it stands, and what this note adds to it.
    recordedTeeth: [] as any[],
    toothFindings: [] as ToothFinding[],
    // The same for the patient's price estimates.
    choicesService: null as TextService | null,
    estimates: [] as any[],
    estimateLines: [] as EstimateLine[],
    doneLines: [] as AgreedLine[],
    // Audit P2.1/P2.2: lets the user see and deselect specific journals/plans
    // before AI generation, rather than the AI silently having access to
    // everything with no visibility or control.
    aiGenerate: {
        target: null as 'content' | 'note' | null,
        isLoading: false,
        journals: [] as Array<{ uuid: string, title: string, date: string }>,
        plans: [] as Array<{ uuid: string, name: string }>,
        includedJournalUuids: [] as string[],
        includedPlanUuids: [] as string[],
    },
    options: {
        assessments: [
            { value: null, title: 'None' },
            { value: 'no risk', title: 'No risk' },
            { value: 'increased risk', title: 'Increased risk' },
            { value: 'acute increased risk', title: 'Acute increased risk' },
        ] as any,
        scores: [
            { value: 1, label: `1. ${t('citizens.citizenJournals.form.currentLevels.minorChallenges')}` },
            { value: 2, label: `2. ${t('citizens.citizenJournals.form.currentLevels.moderateChallenges')}` },
            { value: 3, label: `3. ${t('citizens.citizenJournals.form.currentLevels.significantChallenges')}` },
            { value: 4, label: `4. ${t('citizens.citizenJournals.form.currentLevels.severeChallenges')}` },
            { value: 5, label: `5. ${t('citizens.citizenJournals.form.currentLevels.verySubstantialChallenges')}` },
        ],
        journal_note_plans: [],
        journal_note_goals: [],
        journal_note_single_goals: [],
        journal_note_subgoals: [],
        journal_note_subgoal_shortcuts: [] as any[],
        journal_note_subgoal_shortcuts_raw: [] as any[],
        journal_note_treatments: [] as any[],
        journal_titles: [],
        journal_titles_raw: [] as any[],
        risk_assessment_plans: [],
        risk_assessment_goals: [],
        risk_assessment_subgoals: [],
        journal_note_tags: [],
        risk_assessment_tags: [],
        colleagues: [],
        score: [
            { value: 1, label: 1 },
            { value: 2, label: 2 },
            { value: 3, label: 3 },
            { value: 4, label: 4 },
            { value: 5, label: 5 },
        ],
        teeth: [],
    },
    userPredefinedContents: false,
    formFieldConfig: {
        create: { risk_assessment: true, score: true, wellbeing_ruler: false, notify_colleagues: true, visit_date: true, care_hours: true } as Record<string, boolean>,
        edit: { risk_assessment: true, score: true, wellbeing_ruler: false, notify_colleagues: true, visit_date: true, care_hours: true } as Record<string, boolean>,
    },
    // One score per child in the case, keyed by the child's uuid, or under
    // CASE_KEY when the case has no children.
    wellbeingScores: {} as Record<string, number | null>,
    wellbeingChildren: [] as Array<{ uuid: string, firstname: string, lastname: string }>,
})

const WELLBEING_CASE_KEY = 'case'

// Visit date and intervention hours (backend: JournalVisitService).
function emptyVisitAndHours() {
    return {
        visit_date: '',
        visit_time_start: '',
        visit_time_end: '',
        register_care_hours: false,
        care_hours: [] as CareHoursLine[],
    }
}

// Same cap as the backend (CitizenJournalStoreRequest).
const MAX_CARE_HOURS_LINES = 10
let careHoursLineKey = 0

function careHoursLine(start = '', end = '', type = ''): CareHoursLine {
    return { key: ++careHoursLineKey, start, end, type }
}

const { types: careHourTypes, loadHourTypes: loadCareHourTypes } = useCareHourTypes()
const careHourTypeOptions = computed(() => hourTypeChoices(careHourTypes.value))

// Registering hours has its own right; the general "create" still covers it
// (backend: CitizenCareHourService::createCitizenCareHour).
const canRegisterCareHours = computed(() => isAtLeast('Admin') || can('create_citizen_care_hours') || can('create'))

// On a note that already exists, the visit date and the hours each have their
// own right, given per role. A new note takes a visit date as before.
// (backend: CitizenJournalService::visitDateChangeError, JournalCareHourEditService)
const canEditVisitDate = computed(() => props.formType === 'create'
    || isAtLeast('Admin') || can('update_citizen_journal_visit_date'))
const canEditCareHours = computed(() => isAtLeast('Admin') || can('update_citizen_journal_care_hours'))

// The hours are registered on the visit date, or else on the note's date.
const careHoursDate = computed(() => state.formJournal.visit_date || state.formJournal.date || '')

// The first line starts as the visit's time and keeps following it until
// someone changes it, so the time is not typed twice when they are the same.
const visitTimes = computed(() => state.formJournal.visit_date && state.formJournal.visit_time_start && state.formJournal.visit_time_end
    ? { start: state.formJournal.visit_time_start, end: state.formJournal.visit_time_end }
    : null)
const firstLineFollowsVisit = computed(() => {
    const first = state.formJournal.care_hours[0]
    return !props.bookingLinked && !!visitTimes.value && !!first
        && first.start === visitTimes.value.start && first.end === visitTimes.value.end
})

watch(visitTimes, (now, before) => {
    const first = state.formJournal.care_hours[0]
    if (!now || props.bookingLinked) return
    if (first && firstLineTakesVisit(first, before ?? null)) {
        first.start = now.start
        first.end = now.end
    }
})

function toggleCareHours() {
    const form = state.formJournal
    form.register_care_hours = !form.register_care_hours
    if (form.register_care_hours && form.care_hours.length === 0) {
        form.care_hours.push(careHoursLine(visitTimes.value?.start ?? '', visitTimes.value?.end ?? '', defaultHourTypeUuid(careHourTypes.value)))
    }
}

// A further line starts where the one before it ended, as administration.
function addCareHoursLine() {
    const lines = state.formJournal.care_hours
    if (lines.length >= MAX_CARE_HOURS_LINES) return
    lines.push(careHoursLine(nextLineStart(lines), '', extraLineHourTypeUuid(careHourTypes.value)))
}

// The keys of the lines in the order they were sent, so the server's
// care_hours.{n}.* errors land on the line they are about.
let sentCareHoursKeys: number[] = []

function careHoursError(line: CareHoursLine, field: string): string | undefined {
    const index = sentCareHoursKeys.indexOf(line.key)
    return index === -1 ? undefined : props?.error?.errors?.[`care_hours.${index}.${field}`]?.[0]
}

function removeCareHoursLine(index: number) {
    state.formJournal.care_hours.splice(index, 1)
}

function applyPresetCareHours() {
    if (!props.presetCareHours || !canRegisterCareHours.value || !isCareHoursVisible.value) return
    state.formJournal.register_care_hours = true
    state.formJournal.care_hours = [careHoursLine(props.presetCareHours.start, props.presetCareHours.end, defaultHourTypeUuid(careHourTypes.value))]
}

function visitAndHoursPayload() {
    const form = state.formJournal
    const payload: Record<string, any> = {}
    if (isVisitVisible.value && !props.bookingLinked && canEditVisitDate.value) {
        payload.visit_date = form.visit_date || null
        payload.visit_time_start = form.visit_date && form.visit_time_start ? form.visit_time_start : null
        payload.visit_time_end = form.visit_date && form.visit_time_end ? form.visit_time_end : null
    }
    if (props.formType === 'create' && form.register_care_hours && canRegisterCareHours.value && isCareHoursVisible.value) {
        const request = journalCareHoursRequest(form.care_hours, careHoursDate.value, careHourTypeOptions.value.length > 0)
        sentCareHoursKeys = request.keys
        if (request.lines.length > 0) payload.care_hours = request.lines
    }
    return payload
}

// Opt-in per company, and only where the note is about one known citizen.
const isWellbeingRulerEnabled = computed(() => {
    const formTypeKey = props.formType === 'create' ? 'create' : 'edit'
    return !!citizenUuid && state.formFieldConfig[formTypeKey]?.wellbeing_ruler === true
})

const wellbeingRows = computed(() => {
    if (state.wellbeingChildren.length === 0) {
        return [{ key: WELLBEING_CASE_KEY, label: t('wellbeing.ruler.wholeCase') }]
    }

    return state.wellbeingChildren.map((child) => ({
        key: child.uuid,
        label: `${child.firstname ?? ''} ${child.lastname ?? ''}`.trim(),
    }))
})

function onWellbeingChange(value: Record<string, number | null>) {
    state.wellbeingScores = value
    // The ruler lives outside formJournal, so an edit has to say it changed
    // for the autosave to pick it up.
    if (props.formType === 'update' && !suppressChangeTracking) {
        state.hasChanges = true
        state.isAutoSaving = true
    }
}

function wellbeingPayload() {
    return wellbeingRows.value
        .filter((row) => state.wellbeingScores[row.key] !== null && state.wellbeingScores[row.key] !== undefined)
        .map((row) => ({
            child_uuid: row.key === WELLBEING_CASE_KEY ? null : row.key,
            score: Number(state.wellbeingScores[row.key]),
        }))
}

async function fetchWellbeingChildren() {
    if (!citizenUuid) return
    try {
        const response = await citizenChildService.getCitizenChildren({ citizen_uuid: citizenUuid, page_length: 100 })
        state.wellbeingChildren = response?.data ?? []
    } catch {
        // Without the children the ruler still works for the case as a whole.
        state.wellbeingChildren = []
    }
}

function setWellbeingFromJournal(journal: any) {
    const scores: Record<string, number | null> = {}
    ;(journal?.wellbeing_scores ?? []).forEach((entry: any) => {
        scores[entry.child_uuid ?? WELLBEING_CASE_KEY] = Number(entry.score)
    })
    state.wellbeingScores = scores
}

function isFieldVisible(fieldKey: string): boolean {
    const formTypeKey = props.formType === 'create' ? 'create' : 'edit'
    return state.formFieldConfig[formTypeKey]?.[fieldKey] !== false
}

// Shown unless the company hid them in the journal form config. Hidden, they
// are left out of the payload too, so a visit or hours already saved are kept.
const isVisitVisible = computed(() => isFieldVisible('visit_date'))
const isCareHoursVisible = computed(() => isFieldVisible('care_hours'))

async function fetchFormFieldConfig() {
    try {
        const response = await formFieldConfigService.getFormConfigs({ entity_type: 'citizen_journal' })
        if (response?.data) {
            response.data.forEach((config: any) => {
                if (config.form_type === 'create' || config.form_type === 'edit') {
                    state.formFieldConfig[config.form_type as 'create' | 'edit'] = {
                        risk_assessment: config.form_fields?.risk_assessment !== false,
                        score: config.form_fields?.score !== false,
                        wellbeing_ruler: config.form_fields?.wellbeing_ruler === true,
                        notify_colleagues: config.form_fields?.notify_colleagues !== false,
                        visit_date: config.form_fields?.visit_date !== false,
                        care_hours: config.form_fields?.care_hours !== false,
                    }
                }
            })
        }
    } catch (error: any) {
        // silently ignore — default to visible when config can't be loaded
    }

    // Only asked for when the ruler is on, so a company without it pays nothing.
    if (isWellbeingRulerEnabled.value) {
        fetchWellbeingChildren()
    }
}

const linkedCompletedSurveys = computed(() => {
    return (props.selectedJournal as any)?.survey_assignments?.filter((a: any) => a?.status === 'completed') ?? []
})

function linkedSurveyAnswerEntries(assignment: any) {
    const entries: any[] = []
    ;(assignment?.survey?.questions ?? []).forEach((q: any) => {
        const def = q.question ?? q
        entries.push({ question: def?.value, answer: resolveSurveyAnswer(def, assignment.answers?.[q.uuid]) })
    })
    return entries
}

function resolveSurveyAnswer(def: any, answer: any) {
    if (answer === undefined || answer === null || answer === '') return '-'
    if (def?.type === 'choice') return def?.options?.[answer] ?? '-'
    if (def?.type === 'checkbox' && Array.isArray(answer)) return answer.map((i: any) => def?.options?.[i]).filter(Boolean).join(', ') || '-'
    return String(answer)
}

const surveyFillRefs: Record<string, any> = {}

function setSurveyFillRef(assignmentUuid: string, el: any) {
    if (el) {
        surveyFillRefs[assignmentUuid] = el
    }
}

async function fetchPendingSurveys() {
    if (!citizenUuid) return
    try {
        const response = await surveyService.getCitizenAssignments(citizenUuid)
        const assignments = response?.data ?? []
        state.pendingSurveys = assignments.filter((a: any) => a?.status === 'pending' && !a?.linked_to)
        state.pendingSurveys.forEach((a: any) => {
            if (!state.surveyAnswers[a.uuid]) {
                state.surveyAnswers[a.uuid] = {}
            }
        })
    } catch (error: any) {
        // silently ignore - surveys are optional, must not block journal note creation
    }
}

function missingRequiredSurveyQuestions() {
    return state.pendingSurveys.filter((a: any) => {
        const answered = Object.keys(state.surveyAnswers[a.uuid] ?? {}).length > 0
        if (!answered) return false
        const missing = surveyFillRefs[a.uuid]?.missingRequiredQuestions?.() ?? []
        return missing.length > 0
    })
}

function collectAnsweredSurveyPayloads() {
    return state.pendingSurveys
        .filter((a: any) => Object.keys(state.surveyAnswers[a.uuid] ?? {}).length > 0)
        .map((a: any) => ({ assignment_uuid: a.uuid, answers: state.surveyAnswers[a.uuid] }))
}

// Flattens the citizen's active sub-goals (already active-only per the
// backend) into a searchable "Plan / Goal / Sub-goal" picker, so writing a
// note against a sub-goal doesn't require walking the cascade below level by
// level first.
async function fetchSubgoalShortcutOptions() {
    if (!citizenUuid) return
    try {
        const response = await subgoalService.getAllSubgoalsForCitizen(citizenUuid)
        const subgoals = response?.data ?? []
        state.options.journal_note_subgoal_shortcuts_raw = subgoals
        state.options.journal_note_subgoal_shortcuts = subgoals.map((subgoal: any) => {
            const goal = subgoal?.citizen_goal
            const plan = goal?.citizen_plan
            const label = [plan?.name, goal?.name, subgoal?.name].filter(Boolean).join(' / ')
            return { value: subgoal?.uuid, label }
        })
    } catch (error: any) {
        // The shortcut is a convenience on top of the existing cascade below,
        // so it failing silently must not block writing the note.
    }
}

// The citizen's active treatments. A treatment stands outside the plan tree,
// so it is offered on its own and replaces whatever plan item was picked.
async function fetchActiveTreatments() {
    if (!citizenUuid) return
    try {
        const response = await treatmentService.getTreatments({ citizen_uuid: citizenUuid })
        state.options.journal_note_treatments = (response?.data ?? [])
            .filter((treatment: any) => !treatment?.is_completed)
            .map((treatment: any) => ({ value: treatment?.uuid, label: treatment?.name }))
        keepAttachedItemsListed()
    } catch (error: any) {
        // Like the sub-goal shortcut: a convenience that must not block the note.
    }
}

function clearPlanLevels() {
    syncSeenLevels({})
    state.formJournal.journal_note_plan = ''
    state.formJournal.journal_note_goal = ''
    state.formJournal.journal_note_single_goal = ''
    state.options.journal_note_goals = []
    clearSubgoals()
}

function onJournalNoteTreatmentChange(treatmentUuid: any) {
    if (treatmentUuid) clearPlanLevels()
}

function toggleTreatment(treatmentUuid: string) {
    if (state.formJournal.journal_note_treatment === treatmentUuid) {
        state.formJournal.journal_note_treatment = ''
        return
    }
    state.formJournal.copy_journal_note_to_plan_or_goal_or_subgoal = true
    state.formJournal.journal_note_treatment = treatmentUuid
    clearPlanLevels()
}

watch(() => state.subgoalShortcut, async (subgoalUuid: any) => {
    if (!subgoalUuid) return
    const picked = state.options.journal_note_subgoal_shortcuts_raw.find((s: any) => s.uuid === subgoalUuid)
    if (!picked) return

    const goal = picked.citizen_goal
    const plan = goal?.citizen_plan
    const item = (model: any) => model?.uuid ? { uuid: model.uuid, name: model.name } : null
    const link = {
        plan: item(plan),
        goal: plan?.uuid ? item(goal) : null,
        single_goal: plan?.uuid ? null : item(goal),
        subgoal: { uuid: subgoalUuid, name: picked.name },
    }

    state.formJournal.copy_journal_note_to_plan_or_goal_or_subgoal = true
    const values = planGoalSubgoalValues(link)
    // planGoalSubgoalValues has no treatment for this link, so the assign
    // below clears a treatment picked before.
    syncSeenLevels(values)
    Object.assign(state.formJournal, values)
    await loadAttachedItemOptions(link)
})

onMounted(() => {
    suppressChangeTracking = true

    // Create only: setting it on an edit would read as a change and autosave.
    // Lines made before the types arrived (a booking's preset) get theirs now.
    if (props.formType === 'create') loadCareHourTypes().then(() => {
        state.formJournal.care_hours.forEach((line, i) => {
            if (!line.type) {
                line.type = i === 0 ? defaultHourTypeUuid(careHourTypes.value) : extraLineHourTypeUuid(careHourTypes.value)
            }
        })
    })
    fetchFormFieldConfig()
    fetchAllPlans()
    fetchSingleGoalsForJournalNote()
    fetchAllGoalsForRiskAssessment()
    fetchSubgoalShortcutOptions()
    fetchActiveTreatments()
    fetchAllJournalNoteTags()
    fetchAllJournalTitles()
    fetchAllTeeth()
    fetchColleagues()
    fetchPendingSurveys()
    // setFormJournalFromSelected(props.selectedJournal)
    // state.formJournal = {
    //     id: props.selectedJournal.id,
    //     uuid: props.selectedJournal.uuid,
    //     content: props.selectedJournal.content ?? '',
    //     journal_note_tags: [],
    //     date: props.selectedJournal.date,
    //     copy_journal_note_to_plan_or_goal_or_subgoal: props.selectedJournal.copy_journal_note_to_plan_or_goal_or_subgoal,
    //     journal_note_plan: '',
    //     journal_note_goal: '',
    //     journal_note_subgoal: '',
    //     copy_risk_assessment_to_plan_or_goal_or_subgoal: props.selectedJournal.copy_risk_assessment_to_plan_or_goal_or_subgoal,
    //     risk_assessment_plan: '',
    //     risk_assessment_goal: '',
    //     risk_assessment_subgoal: '',
    //     title: props.selectedJournal.title,
    //     is_draft: props.selectedJournal.is_draft,
    //     assessment: props.selectedJournal.assessment,
    //     note: props.selectedJournal.note === null ? '' : props.selectedJournal.note,
    //     risk_assessment_tags: [],
    //     score: props.selectedJournal.score,
    //     is_for_teeth: props.selectedJournal.teeth ? true : false,
    //     teeth: [],
    // }
    // props.selectedJournal.journal_tags?.forEach((journalTag: any) => {
    //     state.formJournal.journal_note_tags.push(journalTag?.uuid)
    // })
    // props.selectedJournal.risk_tags?.forEach((riskAssessmentTag: any) => {
    //     state.formJournal.risk_assessment_tags.push(riskAssessmentTag?.uuid)
    // })
    // props.selectedJournal.teeth?.forEach((tooth: any) => {
    //     state.formJournal.teeth.push(tooth?.uuid)
    // })

    runSilently(async () => {
        await setFormJournalFromSelected(props.selectedJournal)
        state.hasChanges = false
        state.isAutoSaving = false
    })
})

async function runSilently(fn: () => void | Promise<void>) {
    suppressChangeTracking = true
    try {
        await fn()
    } finally {
        // release on next tick so all nested reactive updates settle
        nextTick(() => {
            suppressChangeTracking = false
        })
    }
}

watch(() => language.locale.value, (newValue: any) => {
    if (newValue != null) {
        fetchAllTeeth()
    }
})

watch(() => props.selectedJournal, (newValue: any) => {
    if (newValue != null) {
        if (!newValue) return
        // switching journals is also programmatic; do it silently
        runSilently(async () => {
            await setFormJournalFromSelected(newValue)
            state.hasChanges = false
            state.isAutoSaving = false
        })
    }
})

// A title that matches a saved one brings its fields and its content template
// with it; a title typed freely brings neither.
watch(() => state.formJournal.title, () => {
    if (suppressChangeTracking) return
    const match = state.options.journal_titles_raw.find((o: any) => o.value === state.formJournal.title)
    const fields = match?.fields ?? []
    state.selectedJournalTitleFields = fields.map((f: any) => ({
        uuid: f.uuid,
        label: f.label,
        field_type: f.field_type ?? 'text',
        options: f.options ?? [],
    }))
    state.formJournal.field_answers = state.selectedJournalTitleFields.map((f: any) => ({
        journal_title_field_uuid: f.uuid,
        response: f.field_type === 'checkbox' ? [] : '',
    }))

    // Auto-populate the content field from the title's template. Only when the
    // content is empty or still holds a previously auto-inserted template, so a
    // user's own edits are never overwritten when they switch titles.
    const template = match?.content ?? ''
    const currentContent = state.formJournal.content ?? ''
    if (template && (currentContent.trim() === '' || currentContent === lastAppliedTitleTemplate)) {
        state.formJournal.content = template
        lastAppliedTitleTemplate = template
    } else if (!template && currentContent === lastAppliedTitleTemplate) {
        // Switched to a title with no template: clear the prior auto-insert
        state.formJournal.content = ''
        lastAppliedTitleTemplate = ''
    }
})

// The "current plans and goals" pop-up lives one level up, outside this
// form, and has no other way to know which Plan/Goal/Sub-goal the admin has
// picked here - it needs this to narrow its own listing down instead of
// always showing the citizen's entire plan history.
// A single goal is listed in that pop-up as a card of its own, next to the
// plans, so it narrows the listing the way a plan does.
watch(() => [
    state.formJournal.journal_note_plan,
    state.formJournal.journal_note_single_goal,
    state.formJournal.journal_note_goal,
    state.formJournal.journal_note_subgoal,
], ([plan, singleGoal, goal, subgoal]) => {
    emit('planGoalSubgoalSelected', { plan: plan || singleGoal, goal, subgoal })
})

function toggleCheckboxAnswer(fieldIndex: number, option: string) {
    const current = state.formJournal.field_answers[fieldIndex].response || []
    const idx = current.indexOf(option)
    if (idx === -1) {
        current.push(option)
    } else {
        current.splice(idx, 1)
    }
    state.formJournal.field_answers[fieldIndex].response = current
}

watch(() => state.formJournal, () => {
    if (!isInitialized) return

    // Guard 2: ignore programmatic + initial editor sync changes
    if (suppressChangeTracking) return

    if (props.readonly) return

    // Only mark changes for update form
    if (props.formType === 'update') {
        changeVersion++
        state.hasChanges = true
        state.isAutoSaving = true
    }
}, { deep: true })

watch(() => state.hasChanges, (hasChanges) => {
    if (!isInitialized) return
    if (suppressChangeTracking) return
    if (props.readonly) return

    if (hasChanges && props.formType === 'update') {
        state.isAutoSaving = true
        clearInterval(autoSaveInterval)

        autoSaveInterval = setInterval(() => {
            submitForm()
        }, 3000)
    } else {
        clearInterval(autoSaveInterval)
        state.isAutoSaving = false
    }
}, { immediate: true })

async function setFormJournalFromSelected(journal: any) {
    setWellbeingFromJournal(journal)
    state.notifiedUsers = Array.isArray(journal.notified_users) ? journal.notified_users : []
    if (journal.uuid !== state.formJournal.uuid) clearDentalWork()
    state.formJournal = {
        id: journal.id,
        uuid: journal.uuid,
        content: journal.content ?? '',
        journal_note_tags: [],
        date: journal.date,
        // Ticked and filled in when the note is already attached to a plan,
        // goal, sub-goal or single goal, so editing it shows where it is.
        copy_journal_note_to_plan_or_goal_or_subgoal: !!journal.plan_goal_subgoal,
        ...planGoalSubgoalValues(journal.plan_goal_subgoal),
        copy_risk_assessment_to_plan_or_goal_or_subgoal: journal.copy_risk_assessment_to_plan_or_goal_or_subgoal,
        risk_assessment_plan: '',
        risk_assessment_goal: '',
        risk_assessment_subgoal: '',
        title: journal.title,
        is_draft: journal.is_draft,
        is_internal: journal.is_internal ?? false,
        is_visible_to_patient: journal.is_visible_to_patient ?? false,
        is_ai_used: journal.is_ai_used ?? false,
        area_type: journal.area_type ?? null,
        assessment: journal.assessment,
        note: journal.note === null ? '' : journal.note,
        risk_assessment_tags: [],
        score: journal.score,
        is_for_teeth: journal.is_for_teeth,
        teeth: [],
        mentioned_user_uuids: [],
        ...emptyVisitAndHours(),
        visit_date: journal.visit_date ?? '',
        visit_time_start: journal.visit_time_start ?? '',
        visit_time_end: journal.visit_time_end ?? '',
    }
    if (props.formType === 'create') applyPresetCareHours()
    journal.journal_tags?.forEach((journalTag: any) => {
        state.formJournal.journal_note_tags.push(journalTag?.uuid)
    })
    journal.risk_tags?.forEach((riskAssessmentTag: any) => {
        state.formJournal.risk_assessment_tags.push(riskAssessmentTag?.uuid)
    })
    journal.teeth?.forEach((tooth: any) => {
        state.formJournal.teeth.push(tooth?.uuid)
    })

    state.linkedToPlan = !!journal.plan_goal_subgoal
    syncSeenLevels(planGoalSubgoalValues(journal.plan_goal_subgoal))
    loadAttachedItemOptions(journal.plan_goal_subgoal ?? null)

    const savedAnswers = journal.journal_field_answers ?? []
    if (savedAnswers.length > 0) {
        state.selectedJournalTitleFields = savedAnswers.map((a: any) => ({
            uuid: a.journal_title_field_uuid,
            label: a.label ?? '',
            field_type: a.field_type ?? 'text',
            options: a.options ?? [],
        }))
        state.formJournal.field_answers = savedAnswers.map((a: any) => ({
            journal_title_field_uuid: a.journal_title_field_uuid,
            response: a.field_type === 'checkbox' ? (a.response ?? []) : (a.response ?? ''),
        }))
    } else {
        state.selectedJournalTitleFields = []
        state.formJournal.field_answers = []
    }
}

const rules = computed(() => {
    if (state.formJournal.copy_journal_note_to_plan_or_goal_or_subgoal) {
        return {
            formJournal: {
                title: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                date: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                content: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                // A goal or sub-goal can only be reached through its plan or
                // single goal, so one of those has to be chosen.
                journal_note_plan: {
                    planOrSingleGoal: helpers.withMessage(
                        () => t('citizens.citizenJournals.form.selectPlanOrSingleGoal'),
                        (_value: any, siblings: any) => !!(siblings?.journal_note_plan || siblings?.journal_note_single_goal || siblings?.journal_note_treatment),
                    ),
                },
            },
        }
    } else if (state.formJournal.copy_risk_assessment_to_plan_or_goal_or_subgoal) {
        return {
            formJournal: {
                title: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                date: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                note: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
            },
        }
    } else {
        return {
            formJournal: {
                title: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
                date: {
                    required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
                },
            },
        }
    }
})

const v$ = useVuelidate(rules, state)

function submitForm() {
    // An autosave tick must not start a second request while one is in flight;
    // an explicit Save always goes through.
    if (state.isSaveInFlight && state.isAutoSaving) return
    v$.value.$validate()
    if (missingRequiredSurveyQuestions().length > 0) {
        state.error = { message: `${t('validation.thisFieldIsRequired')}.` } as any
        return
    }
    if (!v$.value.$error && state.hasChanges) {
        const versionAtSend = changeVersion
        // Only the autosaving edit form tracks the result; create forms close
        // on success and keep their data on failure, as before.
        const tracked = props.formType === 'update'
        if (tracked) state.isSaveInFlight = true
        else state.hasChanges = false
        // hasChanges stays true until the parent reports success, so the form
        // never shows "saved" for a request that failed or is still running.
        const done = (ok: boolean) => {
            state.isSaveInFlight = false
            if (ok) {
                state.saveFailed = false
                if (changeVersion === versionAtSend) state.hasChanges = false
            } else {
                state.saveFailed = true
                state.hasChanges = true
            }
        }
        emit('submitForm', {
            isAutoSaving: state.isAutoSaving,
            formJournal: state.formJournal,
            // Spread into the save request by the modals (create and edit).
            visitAndHours: { ...visitAndHoursPayload(), ...dentalWorkPayload() },
            pending_survey_answers: collectAnsweredSurveyPayloads(),
            // Only sent when the ruler is shown, so saving from a form without
            // it leaves the note's scores alone.
            ...(isWellbeingRulerEnabled.value ? { wellbeing_scores: wellbeingPayload() } : {}),
            ...(tracked ? { done } : {}),
        })
    }
}

function closeUpgradeStorageModal() {
    state.modal.isUpgradeStorageOpen = false
    state.error = {}
}

// The content editor itself, kept out of Vue's reactivity: CKEditor must not
// be proxied. Used to insert a predefined text where the cursor is.
let contentEditor: any = null
const contentEditorUsed = ref(false)

function onContentEditorReady(editor: any) {
    contentEditor = editor
    onShortcutPicked(editor, onSelectJournalContent)
}

// A text may have been added or changed while the picker was open.
watch(() => state.modal.isSelectJournalContent, (isOpen) => {
    if (!isOpen) shortcuts.refresh()
})

// A predefined text with choice lists ("{tablet | serum}"), or a dental text
// with a tooth or surface in it, asks first; one without goes straight in.
function onSelectJournalContent(selected: any) {
    state.modal.isSelectJournalContent = false
    const fields = toothFieldsIn(selected?.content)
    const service = usesPriceEstimates.value && selected?.service?.is_active ? selected.service : null
    if (countChoiceLists(selected?.content) > 0 || service || (isDentalClinic.value && (fields.tooth || fields.surface))) {
        state.choicesContent = selected.content
        state.choicesToothStatus = isDentalClinic.value ? selected.tooth_status ?? null : null
        if (state.choicesToothStatus) fetchRecordedTeeth()
        state.choicesService = service
        if (service) fetchEstimates()
        state.modal.isChoosingJournalContent = true
        return
    }
    insertJournalContent(selected?.content ?? '')
}

// What was meant for one patient never follows the form to another.
watch(() => props.draftCitizenUuid, clearDentalWork)

function clearDentalWork() {
    state.toothFindings = []
    state.estimateLines = []
    state.doneLines = []
}

// To say which estimate it goes on, and that the work is there already.
async function fetchEstimates() {
    state.estimates = []
    try {
        const response = await priceEstimateService.getEstimates(String(props.draftCitizenUuid || citizenUuid))
        state.estimates = response?.data ?? []
    } catch {
        state.estimates = []
    }
}

// Only to say what is about to be replaced: the text can be inserted without it.
async function fetchRecordedTeeth() {
    state.recordedTeeth = []
    try {
        const response = await toothChartService.getChart(String(props.draftCitizenUuid || citizenUuid))
        state.recordedTeeth = response?.data?.statuses ?? []
    } catch {
        state.recordedTeeth = []
    }
}

const pendingText = computed(() => state.formJournal.is_draft ? 'notFromDraft' : props.formType === 'update' ? 'onUpdate' : 'onSave')

// Not with an autosave: chart and estimate change when the person saves, once.
function dentalWorkPayload() {
    if (state.isAutoSaving || state.formJournal.is_draft) return {}
    return {
        ...(state.toothFindings.length > 0
            ? { tooth_findings: state.toothFindings.map(({ tooth_uuid, status, surfaces }) => ({ tooth_uuid, status, surfaces })) } : {}),
        ...(state.estimateLines.length > 0
            ? { estimate_lines: state.estimateLines.map(({ service_uuid, tooth_uuid }) => ({ service_uuid, tooth_uuid })) } : {}),
        ...(state.doneLines.length > 0 ? { completed_estimate_lines: state.doneLines.map((line) => line.line_uuid) } : {}),
    }
}

function onChoicesInsert(html: string, toothUuids: string[] = [], findings: ToothFinding[] = [], lines: EstimateLine[] = [], done: AgreedLine[] = []) {
    state.modal.isChoosingJournalContent = false
    insertJournalContent(html)
    returnToNote()

    // The teeth in the text are the teeth the note is about, so it shows on the tooth chart.
    if (toothUuids.length > 0) {
        state.formJournal.is_for_teeth = true
        state.formJournal.teeth = [...new Set([...state.formJournal.teeth, ...toothUuids])]
    }
    state.toothFindings.push(...findings)
    state.estimateLines.push(...lines)
    state.doneLines.push(...done)
}

function closeChoices() {
    state.modal.isChoosingJournalContent = false
    returnToNote()
}

// Ready to write on where the text ended. The closing dialog hands focus back
// to the note by itself, and the browser then puts the cursor at the very
// start. So it is held in place until the dialog is gone, or until somebody has
// started writing: words that land at the top of a note are easily missed.
function returnToNote() {
    if (!isDentalClinic.value || !contentEditor || !contentEditorUsed.value) return

    const { model, editing } = contentEditor
    const position = model.document.selection.getLastPosition()
    const version = model.document.version

    const until = Date.now() + 600
    const isWaiting = () => model.document.version === version && Date.now() < until
    const putBack = () => {
        model.change((writer: any) => writer.setSelection(position))
        editing.view.focus()
    }
    // At once when focus arrives, so not even the next key can land at the start.
    const onFocus = () => { if (isWaiting()) putBack() }
    const hold = () => {
        if (!isWaiting()) {
            editing.view.document.off('focus', onFocus)
            return
        }
        if (!editing.view.document.isFocused || !model.document.selection.getFirstPosition().isEqual(position)) putBack()
        requestAnimationFrame(hold)
    }
    editing.view.document.on('focus', onFocus, { priority: 'lowest' })
    hold()
}

// Into the note where the cursor is, keeping what is already written, so
// several predefined texts can make up one note. It used to replace the whole
// content. Before the editor has been clicked into, the text goes at the end.
function insertJournalContent(html: string) {
    if (!html) return
    if (!contentEditor || (!state.formJournal.content && !(isDentalClinic.value && contentEditorUsed.value))) {
        state.formJournal.content = html
    } else {
        const model = contentEditor.model
        if (!contentEditorUsed.value) {
            model.change((writer: any) => writer.setSelection(writer.createPositionAt(model.document.getRoot(), 'end')))
        }
        const fragment = contentEditor.data.toModel(contentEditor.data.processor.toView(html))
        const range = model.insertContent(fragment)
        keepWordsApart(model, range)
    }
    state.userPredefinedContents = true
}

// Inserted text that lands against a word on either side would run into it
// ("serum" + "Slut."), so a space goes in where one is missing. Punctuation
// is left alone: no space before a full stop or after an opening bracket.
function keepWordsApart(model: any, range: any) {
    if (!range) return
    // The characters of a block, with anything that is not text (an image, a line break) as a placeholder.
    const charAt = (parent: any, offset: number) => {
        if (!parent || offset < 0) return ''
        const chars = Array.from(parent.getChildren()).map((child: any) => (child.is('$text') ? child.data : '\u0000')).join('')
        return chars.charAt(offset)
    }
    const after = charAt(range.end.parent, range.end.offset)
    const before = charAt(range.start.parent, range.start.offset - 1)
    model.change((writer: any) => {
        if (after && after !== '\u0000' && !/[\s.,;:!?)\]}]/.test(after)) writer.insertText(' ', range.end)
        if (before && before !== '\u0000' && !/[\s(\[{]/.test(before)) writer.insertText(' ', range.start)
    })
}

const triggerContentFileInput = () => {
    contentFileInput.value?.click()
}

const handleContentFileChange = (event: Event) => {
    const input = event.target as HTMLInputElement; // Typecasting to HTMLInputElement
    if (input.files && input.files[0]) {
        const file = input.files[0]
        uploadContentAttachment(file)
    }
}

const uploadContentAttachment = async (file: any) => {
    emit('isPageLoading', true)
    try {
        const params = new FormData()
        params.append('file', file)
        params.append('citizen_uuid', String(citizenUuid))
        const response = await journalService.uploadJournalFile(params)
        if (response) {
            state.formJournal.content += `<p><a href="${response?.data?.file_url}" target="_blank">${response?.data?.file_name}</a></p>`
        }
    } catch (error: any) {
        state.error = error
        resetFileInput()
        if (error?.message === 'You do not have enough storage space to upload new files.') {
            state.modal.isUpgradeStorageOpen = true
        } else if (error?.message === 'Du har ikke nok lagerplads til at uploade nye filer.') {
            state.modal.isUpgradeStorageOpen = true
        }
    }
    emit('isPageLoading', false)
}

const triggerRiskAssessmentFileInput = () => {
    riskAssessmentFileInput.value?.click()
}

const handleRiskAssessmentFileChange = (event: Event) => {
    const input = event.target as HTMLInputElement; // Typecasting to HTMLInputElement
    if (input.files && input.files[0]) {
        const file = input.files[0]
        uploadRiskAssessmentAttachment(file)
    }
}

const uploadRiskAssessmentAttachment = async (file: any) => {
    emit('isPageLoading', true)
    try {
        const params = new FormData()
        params.append('file', file)
        params.append('citizen_uuid', String(citizenUuid))
        const response = await journalService.uploadJournalFile(params)
        if (response) {
            state.formJournal.note += `<p><a href="${response?.data?.file_url}" target="_blank">${response?.data?.file_name}</a></p>`
        }
    } catch (error: any) {
        state.error = error
        resetFileInput()
        if (error?.message === 'You do not have enough storage space to upload new files.') {
            state.modal.isUpgradeStorageOpen = true
        } else if (error?.message === 'Du har ikke nok lagerplads til at uploade nye filer.') {
            state.modal.isUpgradeStorageOpen = true
        }
    }
    emit('isPageLoading', false)
}

// Roadmap #172: files from the citizen's documents, copied by the backend and
// linked in the text the same way as an upload.
const attachDocuments = async (documents: PickedDocument[], field: 'content' | 'note') => {
    emit('isPageLoading', true)
    state.error = {}
    const result = await attachEach(documents, (document) =>
        journalService.uploadJournalFile(attachFormData(document, { citizen_uuid: String(citizenUuid) })))
    for (const response of result.attached as any[]) {
        if (response?.data?.file_url) {
            state.formJournal[field] = (state.formJournal[field] ?? '') + attachmentLinkHtml(response.data.file_url, response.data.file_name)
        }
    }
    const failure = attachFailure(result, (names) => t('attachFromDocuments.failed', { names }))
    if (failure) state.error = failure as any
    if (result.storageFull) state.modal.isUpgradeStorageOpen = true
    emit('isPageLoading', false)
}

const resetFileInput = () => {
    if (contentFileInput.value) {
        contentFileInput.value.value = null
    }
    if (riskAssessmentFileInput.value) {
        riskAssessmentFileInput.value.value = null
    }
}

function ContentUploadAdapterPlugin(editor: any) {
    editor.plugins.get('FileRepository').createUploadAdapter = (loader: any) => {
        return new ContentUploadAdapter(loader)
    }
}

function NoteUploadAdapterPlugin(editor: any) {
    editor.plugins.get('FileRepository').createUploadAdapter = (loader: any) => {
        return new NoteUploadAdapter(loader)
    }
}

class ContentUploadAdapter {
    private loader: { file: Promise<File> }

    constructor(loader: { file: Promise<File> }) {
        this.loader = loader
    }

    async upload(): Promise<{ default: string }> {
        emit('isPageLoading', true)
        try {
            const file = await this.loader.file
            const params = new FormData()
            params.append('file', file)
            params.append('citizen_uuid', String(citizenUuid))
            const response = await journalService.uploadJournalFile(params)
            if (response?.data) {
                emit('isPageLoading', false)
                return { default: response.data?.file_url }
            } else {
                emit('isPageLoading', false)
                throw new Error('No data returned from the server')
            }
        } catch (error: any) {
            state.error = error
            if (error?.message === 'You do not have enough storage space to upload new files.') {
                state.modal.isUpgradeStorageOpen = true
            } else if (error?.message === 'Du har ikke nok lagerplads til at uploade nye filer.') {
                state.modal.isUpgradeStorageOpen = true
            }
            emit('isPageLoading', false)
            throw null
        }
    }
}

class NoteUploadAdapter {
    private loader: { file: Promise<File> }

    constructor(loader: { file: Promise<File> }) {
        this.loader = loader
    }

    async upload(): Promise<{ default: string }> {
        emit('isPageLoading', true)
        try {
            const file = await this.loader.file
            const params = new FormData()
            params.append('file', file)
            params.append('citizen_uuid', String(citizenUuid))
            const response = await journalService.uploadAssessmentFile(params)
            if (response?.data) {
                emit('isPageLoading', false)
                return { default: response.data?.file_url }
            } else {
                emit('isPageLoading', false)
                throw new Error('No data returned from the server')
            }
        } catch (error: any) {
            state.error = error
            if (error?.message === 'You do not have enough storage space to upload new files.') {
                state.modal.isUpgradeStorageOpen = true
            } else if (error?.message === 'Du har ikke nok lagerplads til at uploade nye filer.') {
                state.modal.isUpgradeStorageOpen = true
            }
            emit('isPageLoading', false)
            throw null
        }
    }
}

async function fetchAllPlans() {
    if (!citizenUuid) return
    state.error = {}
    emit('isPageLoading', true)
    try {
        const response = await planService.getAllPlans(citizenUuid)
        if (response.data) {
            let options: any = []
            response.data.forEach(
                (plan: any) => options.push({
                    value: plan?.uuid,
                    label: plan?.name,
                })
            )
            state.options.journal_note_plans = options
            state.options.risk_assessment_plans = options
            keepAttachedItemsListed()
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}

async function fetchAllJournalNoteTags() {
    state.error = {}
    emit('isPageLoading', true)
    try {
        const params = {
            department: departmentStore.getSelectedDepartmentName,
        }
        const response = await journalNoteTagService.getAllJournalNoteTags(params)
        if (response.data) {
            let options: any = []
            response.data.forEach(
                (journalNoteTag: any) => options.push({
                    value: journalNoteTag?.uuid,
                    label: journalNoteTag?.name,
                })
            )
            state.options.journal_note_tags = options
            state.options.risk_assessment_tags = options
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}



async function fetchAllJournalTitles() {
    state.error = {}
    emit('isPageLoading', true)
    try {
        const response = await journalTitleService.getAllJournalTitles()
        if (response.data) {
            let options: any = []
            let raw: any = []
            response.data.forEach(
                (item: any) => {
                    options.push({ value: item?.title, label: item?.title })
                    raw.push({ value: item?.title, label: item?.title, uuid: item?.uuid, content: item?.content ?? '', fields: item?.journal_fields ?? [] })
                }
            )
            state.options.journal_titles = options
            state.options.journal_titles_raw = raw
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}

// Audit P2.1/P2.2/P2.3/P2.4: opens the pre-generation preview/selection modal
// instead of calling the AI immediately - fetches this citizen's journals and
// plans (reusing the same endpoints already used elsewhere in this form) so
// the user can see and deselect what will be available to the AI.
async function openAiGeneratePreview(target: 'content' | 'note') {
    state.aiGenerate.target = target
    state.modal.isAiGeneratePreviewOpen = true
    state.aiGenerate.isLoading = true
    try {
        const [journalsRes, plansRes] = await Promise.allSettled([
            journalService.getJournals({ citizen_uuid: citizenUuid }),
            planService.getAllPlans(citizenUuid),
        ])
        state.aiGenerate.journals = journalsRes.status === 'fulfilled' ? (journalsRes.value?.data ?? []) : []
        state.aiGenerate.plans = plansRes.status === 'fulfilled' ? (plansRes.value?.data ?? []) : []
    } catch {
        state.aiGenerate.journals = []
        state.aiGenerate.plans = []
    }
    // Default to everything included/checked - the user deselects what they
    // don't want the AI to see, rather than opting in to each item.
    state.aiGenerate.includedJournalUuids = state.aiGenerate.journals.map((j) => j.uuid)
    state.aiGenerate.includedPlanUuids = state.aiGenerate.plans.map((p) => p.uuid)
    state.aiGenerate.isLoading = false
}

function confirmAiGenerate() {
    const excludedJournalUuids = state.aiGenerate.journals
        .filter((j) => !state.aiGenerate.includedJournalUuids.includes(j.uuid))
        .map((j) => j.uuid)
    const excludedPlanUuids = state.aiGenerate.plans
        .filter((p) => !state.aiGenerate.includedPlanUuids.includes(p.uuid))
        .map((p) => p.uuid)

    if (state.aiGenerate.target === 'content') {
        generateNoteForJournalContent(excludedJournalUuids, excludedPlanUuids)
    } else if (state.aiGenerate.target === 'note') {
        generateNoteForRiskAssessmentNote(excludedJournalUuids, excludedPlanUuids)
    }
}

// --- Dictate to journal (audio -> transcript -> AI-structured note) ---
//
// The recording itself moved to useDictation(), which Cody's composer uses too.
// What is left here is the part that is actually specific to a journal note:
// the transcript is appended to the editor and then run through the existing AI
// pass that structures it.
const dictation = useDictation(async (transcript) => {
    state.formJournal.content = state.formJournal.content
        ? `${state.formJournal.content}<p>${transcript}</p>`
        : `<p>${transcript}</p>`

    await generateNoteForJournalContent()
})

const isRecording = dictation.isRecording
const isTranscribing = dictation.isTranscribing

function toggleDictation() {
    dictation.toggle()
}

watch(dictation.error, (problem) => {
    if (!problem) return
    state.error = {
        message: problem === 'limit' || problem === 'budget'
            ? t(`assistants.dictate.errors.${problem}`)
            : t('citizens.citizenJournals.form.micError'),
    } as any
})

// While this form is open the assistant may hand its answer straight into the
// note, so the user does not copy out of one panel and paste into the other.
// The panel never touches the editor: it only asks, and the answer lands here.
const assistantStore = useAssistantStore()
const codyPreviewOffered = computed(() => companyHasModule(userStore.getUser?.company?.module_pages, 'AI assistant'))
const { promptOpen: codyPromptOpen, load: loadCodyAdoption, status: codyStatus, recordNudge: recordCodyNudge } = useCodyAdoption()
// The preview button is shown to everyone without a seat; it is measured as a nudge only
// where Cody can still be bought (recordNudge skips a company that has it).
const codyPreviewShown = computed(() => codyPreviewOffered.value && !userStore.getUser?.has_ai_access)
function openCodyPreview() {
    loadCodyAdoption()
    recordCodyNudge('click', 'journal_preview')
    codyPromptOpen.value = true
}
watch([codyPreviewShown, codyStatus], ([shown, status]) => {
    if (shown && status) recordCodyNudge('impression', 'journal_preview')
}, { immediate: true })
onMounted(() => { if (codyPreviewShown.value) loadCodyAdoption() })

// ─── Draft of a new note (create only) ─────────────────────────
const draftStorageKey = computed(() => props.formType === 'create'
    ? draftKey(userStore.getUser?.uuid, props.draftCitizenUuid)
    : null)
let draftTimer: ReturnType<typeof setTimeout> | null = null

function draftTime(savedAt: number): string {
    return new Date(savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function restoreDraft() {
    const draft = state.draftOffer
    if (!draft) return
    // Title first: picking a saved title can fill in its content template, which the restored
    // text must then win over.
    state.formJournal.title = draft.title
    nextTick(() => {
        state.formJournal.content = draft.content
        state.formJournal.note = draft.note
    })
    state.draftOffer = null
}

function discardDraft() {
    clearDraft(sessionStorage, draftStorageKey.value)
    state.draftOffer = null
}

onMounted(() => {
    if (!draftStorageKey.value || props.readonly) return
    state.draftOffer = loadDraft(sessionStorage, draftStorageKey.value)
})

watch(() => [state.formJournal.title, state.formJournal.content, state.formJournal.note], () => {
    if (props.formType !== 'create' || props.readonly) return
    const dirty = hasWriting(state.formJournal)
    emit('dirtyChange', dirty)
    // While a draft is on offer, typing must not overwrite it before the user has chosen.
    if (!draftStorageKey.value || state.draftOffer) return
    if (draftTimer) clearTimeout(draftTimer)
    draftTimer = setTimeout(() => saveDraft(sessionStorage, draftStorageKey.value, state.formJournal), 800)
})

onBeforeUnmount(() => { if (draftTimer) clearTimeout(draftTimer) })

onMounted(() => assistantStore.offerInsertTarget(t('sidebar.journalNotes')))
onBeforeUnmount(() => assistantStore.withdrawInsertTarget())

watch(() => assistantStore.pendingInsert, (html: string | null) => {
    if (!html) return

    const existing = state.formJournal.content ?? ''
    const clean = useNuxtApp().$sanitizeAiHtml(html)
    state.formJournal.content = existing ? `${existing}<p></p>${clean}` : clean
    state.formJournal.is_ai_used = true
    assistantStore.insertHandled()
})

async function generateNoteForJournalContent(excludedJournalUuids: string[] = [], excludedPlanUuids: string[] = []) {
    state.error = {}
    emit('isPageLoading', true)
    try {
        const params = {
            citizen_uuid: citizenUuid,
            prompt: state.formJournal.content,
            excluded_journal_uuids: excludedJournalUuids,
            excluded_plan_uuids: excludedPlanUuids,
        }
        const response = await aIAssistantService.generateNote(params)
        if (response?.data) {
            state.formJournal.content = useNuxtApp().$sanitizeAiHtml(response?.data?.answer)
            state.formJournal.is_ai_used = true
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}

async function generateNoteForRiskAssessmentNote(excludedJournalUuids: string[] = [], excludedPlanUuids: string[] = []) {
    state.error = {}
    emit('isPageLoading', true)
    try {
        const params = {
            citizen_uuid: citizenUuid,
            prompt: state.formJournal.note,
            excluded_journal_uuids: excludedJournalUuids,
            excluded_plan_uuids: excludedPlanUuids,
        }
        const response = await aIAssistantService.generateNote(params)
        if (response?.data) {
            state.formJournal.note = useNuxtApp().$sanitizeAiHtml(response?.data?.answer)
            state.formJournal.is_ai_used = true
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}

async function fetchAllTeeth() {
    state.error = {}
    emit('isPageLoading', true)
    try {
        state.options.teeth = []
        const response = await teethService.getAllTeeth()
        if (response.data) {
            let options: any = []
            response.data.forEach(
                (teeth: any) => options.push({
                    value: teeth?.uuid,
                    uuid: teeth?.uuid,
                    fdi_number: teeth?.fdi_number,
                    en_name: teeth?.en_name,
                    dk_name: teeth?.dk_name,
                    label: toothLabel(teeth, language.locale.value),
                })
            )
            state.options.teeth = options
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}

// Who marks a note internal decides who reads it, so the author or an Admin
// may change it. A new note is always the current user's own.
const canChangeInternal = computed(() => props.formType === 'create'
    || isAtLeast('Admin')
    || (props.selectedJournal as any)?.user?.uuid === userStore.getUser?.uuid)

async function fetchColleagues() {
    try {
        const response = await userService.getAllUsersWithoutAllUsersOption()
        const list = Array.isArray(response) ? response : (response?.data ?? [])
        const currentUuid = userStore.getUser?.uuid
        state.options.colleagues = list
            .filter((item: any) => item?.uuid && item.uuid !== currentUuid)
            .map((item: any) => ({
                value: item.uuid,
                label: `${item.firstname} ${item.lastname ?? ''}`.trim(),
            }))
    } catch (error: any) {
        state.error = error
    }
}

// The goals of one plan. A single goal (enkeltmål) has no plan, so it is not
// listed here - see fetchSingleGoalsForJournalNote.
async function loadGoalOptions(planUuid: any) {
    const response = await goalService.getAllGoalsPerPlan(planUuid)
    state.options.journal_note_goals = (response?.data ?? []).map((goal: any) => ({
        value: goal?.uuid,
        label: goal?.name,
    }))
}

async function loadSubgoalOptions(goalUuid: any) {
    const response = await subgoalService.getAllSubgoals(goalUuid)
    state.options.journal_note_subgoals = (response?.data ?? []).map((subgoal: any) => ({
        value: subgoal?.uuid,
        label: subgoal?.name,
    }))
}

async function fetchAllGoalsForJournalNote(planUuid: any = null) {
    state.error = {}
    emit('isPageLoading', true)
    try {
        state.formJournal.journal_note_goal = ''
        state.formJournal.journal_note_subgoal = ''
        state.options.journal_note_goals = []
        state.options.journal_note_subgoals = []
        if (planUuid) {
            await loadGoalOptions(planUuid)
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}

async function fetchAllSubgoalsForJournalNote(goalUuid: any) {
    state.error = {}
    emit('isPageLoading', true)
    try {
        state.formJournal.journal_note_subgoal = ''
        state.options.journal_note_subgoals = []
        if (goalUuid) {
            await loadSubgoalOptions(goalUuid)
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}

// The citizen's single goals - the goals that belong to no plan.
async function fetchSingleGoalsForJournalNote() {
    if (!citizenUuid) return
    try {
        const response = await goalService.getAllGoalsPerCitizen(citizenUuid)
        state.options.journal_note_single_goals = (response?.data ?? []).map((goal: any) => ({
            value: goal?.uuid,
            label: goal?.name,
        }))
        keepAttachedItemsListed()
    } catch (error: any) {
        state.error = error
    }
}

// A Multiselect also emits `change` when its value is set from outside, so
// clearing the single goal because a plan was picked would come back as a
// "single goal cleared" and clear the plan in turn. `seen` holds the value each
// level was last given - by the user or by us - and a change that matches it
// is just that echo.
const seen = { plan: '', goal: '', single: '' }

function syncSeenLevels(values: { journal_note_plan?: string, journal_note_goal?: string, journal_note_single_goal?: string }) {
    seen.plan = values.journal_note_plan ?? ''
    seen.goal = values.journal_note_goal ?? ''
    seen.single = values.journal_note_single_goal ?? ''
}

function clearSubgoals() {
    state.formJournal.journal_note_subgoal = ''
    state.options.journal_note_subgoals = []
}

async function onJournalNotePlanChange(planUuid: any) {
    const next = planUuid || ''
    if (next === seen.plan) return
    seen.plan = next
    seen.single = ''
    seen.goal = ''
    state.formJournal.journal_note_single_goal = ''
    if (next) state.formJournal.journal_note_treatment = ''
    await fetchAllGoalsForJournalNote(next)
}

async function onJournalNoteGoalChange(goalUuid: any) {
    const next = goalUuid || ''
    if (next === seen.goal) return
    seen.goal = next
    await fetchAllSubgoalsForJournalNote(next)
}

async function onJournalNoteSingleGoalChange(singleGoalUuid: any) {
    const next = singleGoalUuid || ''
    if (next === seen.single) return
    seen.single = next
    if (next) {
        state.formJournal.journal_note_treatment = ''
        seen.plan = ''
        seen.goal = ''
        state.formJournal.journal_note_plan = ''
        state.formJournal.journal_note_goal = ''
        state.options.journal_note_goals = []
    }
    await fetchAllSubgoalsForJournalNote(next)
}

// What the note is attached to, as the backend reported it. The pickers list
// only active items, so an item that has since been completed or archived has
// to be added back or the note would look unattached.
let attachedLink: any = null

function keepAttachedItemsListed() {
    const ensure = (list: any[], item: any) => {
        if (item?.uuid && !list.some((option: any) => option.value === item.uuid)) {
            list.push({ value: item.uuid, label: item.name })
        }
    }
    ensure(state.options.journal_note_plans, attachedLink?.plan)
    ensure(state.options.journal_note_goals, attachedLink?.goal)
    ensure(state.options.journal_note_single_goals, attachedLink?.single_goal)
    ensure(state.options.journal_note_subgoals, attachedLink?.subgoal)
    ensure(state.options.journal_note_treatments, attachedLink?.treatment)
}

// The values of every level the attached item sits under: plan > goal >
// sub-goal, or single goal > sub-goal.
function planGoalSubgoalValues(link: any) {
    return {
        journal_note_plan: link?.plan?.uuid ?? '',
        journal_note_goal: link?.goal?.uuid ?? '',
        journal_note_single_goal: link?.single_goal?.uuid ?? '',
        journal_note_subgoal: link?.subgoal?.uuid ?? '',
        journal_note_treatment: link?.treatment?.uuid ?? '',
    }
}

// Fills the lists the attached item is picked from, without touching what is
// selected - the values were already set from the same link.
async function loadAttachedItemOptions(link: any) {
    attachedLink = link
    if (!link) return
    try {
        if (link.plan?.uuid) {
            await loadGoalOptions(link.plan.uuid)
        }
        // Offered even when the note sits on the goal itself, so a sub-goal
        // can be chosen without picking the goal again.
        const parentGoalUuid = link.goal?.uuid ?? link.single_goal?.uuid
        if (parentGoalUuid) {
            await loadSubgoalOptions(parentGoalUuid)
        }
    } catch (error: any) {
        state.error = error
    }
    keepAttachedItemsListed()
}

async function fetchAllGoalsForRiskAssessment(planUuid: any = null) {
    state.error = {}
    emit('isPageLoading', true)
    try {
        state.formJournal.risk_assessment_goal = ''
        state.formJournal.risk_assessment_subgoal = ''
        state.options.risk_assessment_goals = []
        state.options.risk_assessment_subgoals = []
        let response = {} as any
        if (planUuid) {
            response = await goalService.getAllGoalsPerPlan(planUuid)
        } else if (citizenUuid) {
            response = await goalService.getAllGoalsPerCitizen(citizenUuid)
        }
        if (response.data) {
            let options: any = []
            response.data.forEach(
                (goal: any) => options.push({
                    value: goal?.uuid,
                    label: goal?.name,
                })
            )
            state.options.risk_assessment_goals = options
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}

async function fetchAllSubgoalsForRiskAssessment(goalUuid: any) {
    state.error = {}
    emit('isPageLoading', true)
    try {
        state.formJournal.risk_assessment_subgoal = ''
        state.options.risk_assessment_subgoals = []
        const response = await subgoalService.getAllSubgoals(goalUuid)
        if (response.data) {
            let options: any = []
            response.data.forEach(
                (subgoal: any) => options.push({
                    value: subgoal?.uuid,
                    label: subgoal?.name,
                })
            )
            state.options.risk_assessment_subgoals = options
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}
</script>

<style scoped>
.spin {
    animation: spin 1.5s linear infinite;
}

@keyframes spin {
    0% {
        transform: rotate(0deg);
    }

    100% {
        transform: rotate(360deg);
    }
}

/* Polish the CKEditor chrome to match the form: rounded, soft border, tinted toolbar. */
.co-editor :deep(.ck) {
    --ck-border-radius: 10px;
    --ck-color-base-border: #e5e7eb;
    --ck-color-toolbar-border: #e5e7eb;
    --ck-color-toolbar-background: #f9fafb;
    --ck-color-focus-border: #0f4c75;
}

.co-editor :deep(.ck.ck-editor__main > .ck-editor__editable) {
    min-height: 170px;
}

.co-editor :deep(.ck.ck-editor__editable.ck-focused) {
    box-shadow: 0 0 0 3px rgba(15, 76, 117, 0.12);
}
</style>