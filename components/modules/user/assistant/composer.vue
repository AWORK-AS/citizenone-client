<template>
    <div class="border-t border-gray-100 bg-white px-4 py-4">
        <div>
            <!-- Audit P2.1/P2.2/P2.4: the transparency notices. All three used to
            stand open above the field on every single open - a fifth of the panel
            spent on small print nobody re-reads. The one that has to be seen stays
            visible; search scope and the governance link sit one click away, which
            is also where someone actually goes looking for them. -->
            <div class="mb-2 flex items-center gap-2 text-xs text-gray-600">
                <span class="size-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true"></span>
                <span class="min-w-0 flex-1 truncate">{{ $t('assistants.reviewShort') }}</span>
                <button type="button" @click="state.showDataNotice = !state.showDataNotice"
                    class="shrink-0 border-b border-gray-300 text-gray-600 transition-colors hover:border-ai-border hover:text-ai-ink">
                    {{ $t('assistants.dataAndAccess') }}
                </button>
            </div>

            <div v-if="state.showDataNotice"
                class="mb-2 flex flex-col gap-1.5 rounded-lg bg-gray-50 px-3 py-2.5 text-xs text-gray-600">
                <div class="flex items-start gap-1.5">
                    <Icon name="ph:info" class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span>{{ $t('assistants.searchScopeHint') }}</span>
                </div>
                <div class="flex items-start gap-1.5">
                    <Icon name="ph:shield-check" class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                        {{ $t('assistants.dataGovernanceNotice') }}
                        <a :href="aiGovernanceUrl" target="_blank" rel="noopener noreferrer" class="underline"
                            style="color: #104c75">AI Governance</a>
                    </span>
                </div>
            </div>

            <div v-if="state.files.length > 0" class="flex flex-wrap gap-1.5 mb-2">
                <div v-for="(file, index) in state.files" :key="index"
                    class="flex items-center gap-1.5 bg-gray-100 text-xs text-gray-600 pl-2.5 pr-1.5 py-1.5 rounded-md">
                    <Icon name="ph:file" class="h-3.5 w-3.5 text-gray-400" />
                    <span class="max-w-[150px] truncate">{{ file.name }}</span>
                    <button type="button" @click="removeFile(index)" :aria-label="$t('assistants.removeAttachment', { name: file.name })"
                        class="text-gray-300 hover:text-red-500 hover:bg-red-50 rounded p-0.5 transition-colors">
                        <Icon name="ph:x" class="h-3 w-3" />
                    </button>
                </div>
            </div>

            <div v-if="state.mentionedEntities.length > 0" class="flex flex-wrap gap-1.5 mb-2">
                <div v-for="entity in state.mentionedEntities" :key="entity.uuid"
                    class="cody-tag flex items-center gap-1.5 bg-ai-bg text-xs text-ai-ink pl-2.5 pr-1.5 py-1.5 rounded-md">
                    <Icon :name="entity.type === 'employee' ? 'ph:identification-badge' : 'ph:at'"
                        class="h-3.5 w-3.5" />
                    <span class="max-w-[150px] truncate">{{ entity.label }}</span>
                    <button type="button" @click="removeMentionedEntity(entity.uuid)"
                        class="text-ai-ink/50 hover:text-red-500 hover:bg-red-50 rounded p-0.5 transition-colors">
                        <Icon name="ph:x" class="h-3 w-3" />
                    </button>
                </div>
            </div>

            <!-- What Cody is told about where you are. Said out loud, because an
            assistant that quietly knows which page you are on reads as one that
            is watching you. -->
            <p v-if="page" class="mb-2 flex items-center gap-1.5 text-xs text-gray-600" role="status">
                <Icon name="ph:map-pin" class="size-3.5 shrink-0 text-cody-deep" aria-hidden="true" />
                <span class="min-w-0 truncate">
                    {{ $t('assistants.pageContext.seeing', { page: $t(`assistants.pageContext.pages.${page.key}`) }) }}
                </span>
            </p>

            <!-- Near the end of the day's included answers. Said before Cody AI
            stops, quietly: it is information until it is not. -->
            <p v-if="state.allowance" class="mb-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-gray-600" role="status"
                data-testid="cody-allowance">
                <Icon name="ph:hourglass-medium" class="size-3.5 shrink-0" aria-hidden="true" />
                <span>{{ $t('assistants.allowanceLeft', { count: state.allowance.remaining }, state.allowance.remaining) }}</span>
                <button v-if="allowanceAction" type="button"
                    class="font-medium text-ai-ink underline underline-offset-2"
                    @click="allowanceAction === 'buy' ? emit('buyCapacity') : emit('adjustLimit')">
                    {{ $t(allowanceAction === 'buy' ? 'assistants.limitBuyMore' : 'assistants.limitAdjust') }}
                </button>
            </p>

            <!-- The field first, the tools under it. They used to share one row,
            so a question of any length wrapped into a box that could not grow and
            the first line was clipped out of sight. -->
            <div
                class="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 transition-all
                focus-within:border-cody/50 focus-within:ring-2 focus-within:ring-cody/10">
                <div class="relative">
                    <textarea ref="promptTextarea" v-model="state.newMessage"
                        :placeholder="$t('assistants.askAnything')" rows="1"
                        class="block max-h-40 w-full resize-none border-none bg-transparent px-0 py-1 text-sm text-gray-900 placeholder-gray-400 shadow-none ring-0 focus:outline-none focus:ring-0"
                        @input="resize" @keydown.enter.exact.prevent="handleEnterKey"
                        @keydown.esc="closeMentionOnEscape" />

                    <div v-if="state.mention.isOpen && state.mention.results.length > 0" @mousedown.prevent
                        class="absolute bottom-full left-0 mb-1 w-64 max-h-48 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                        <button v-for="entity in state.mention.results" :key="entity.uuid" type="button"
                            @click="selectMention(entity)"
                            class="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center gap-2">
                            <Icon :name="entity.type === 'employee' ? 'ph:identification-badge' : 'ph:user'"
                                class="h-3.5 w-3.5 text-gray-400 shrink-0" />
                            <span class="truncate">{{ entity.label }}</span>
                        </button>
                    </div>

                    <!-- Audit P2.3: on-demand preview of exactly what will be redacted
                    out of the typed prompt before it's sent, plus the currently
                    tagged records. Not a mandatory gate on every send - that would
                    be disruptive chat UX - just available if the user wants to check. -->
                    <div v-if="state.preview.isOpen" @mousedown.prevent
                        class="absolute bottom-full left-0 mb-1 w-80 max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-lg shadow-lg z-10 p-3">
                        <div class="flex items-center justify-between mb-2">
                            <span class="text-xs font-medium text-gray-500">{{ $t('assistants.preview.title') }}</span>
                            <button type="button" @click="state.preview.isOpen = false"
                                class="text-gray-300 hover:text-gray-500">
                                <Icon name="ph:x" class="h-3.5 w-3.5" />
                            </button>
                        </div>
                        <div v-if="state.preview.isLoading" class="text-xs text-gray-400 py-2">
                            {{ $t('assistants.preview.loading') }}
                        </div>
                        <template v-else>
                            <p class="text-xs text-gray-700 whitespace-pre-wrap bg-gray-50 rounded p-2 mb-2">{{
                                state.preview.redactedPrompt }}</p>
                            <p v-if="state.mentionedEntities.length > 0" class="text-xs text-gray-500">
                                {{ $t('assistants.preview.taggedRecords') }}:
                                {{ state.mentionedEntities.map(e => e.label).join(', ') }}
                            </p>
                        </template>
                    </div>
                </div>

                <!-- A CPR number in the question: only the date part is sent, the
                     server hides the last four digits. A friendly heads-up while
                     typing, not a warning - nothing has gone wrong. -->
                <p v-if="hasCpr" class="mt-1 flex items-center gap-1.5 text-xs text-gray-500" role="status">
                    <Icon name="ph:info" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {{ $t('assistants.cprNotice') }}
                </p>

                <p v-if="dictation.isRecording.value || dictation.isTranscribing.value || dictationError"
                    class="mt-1 flex items-center gap-1.5 text-xs"
                    :class="dictationError ? 'text-amber-700' : 'text-cody-deep'">
                    <span v-if="dictation.isRecording.value"
                        class="size-1.5 animate-pulse rounded-full bg-red-500" aria-hidden="true"></span>
                    {{ dictationError
                        ? $t(`assistants.dictate.errors.${dictationError}`)
                        : (dictation.isRecording.value ? $t('assistants.dictate.listening')
                            : $t('assistants.dictate.transcribing')) }}
                </p>

                <div class="mt-1 flex items-center gap-1">
                    <input ref="fileInput" type="file" multiple
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.jpg,.jpeg,.png" class="hidden"
                        @change="onFilesSelected" />
                    <button type="button" @click="fileInput?.click()" :title="$t('assistants.attachFile')"
                        :aria-label="$t('assistants.attachFile')"
                        class="flex size-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-cody/5 hover:text-cody-deep">
                        <Icon name="ph:paperclip" class="h-5 w-5" />
                    </button>
                    <button type="button" @click="insertMentionTrigger" :title="$t('assistants.mentionSomeone')"
                        :aria-label="$t('assistants.mentionSomeone')"
                        class="flex size-8 shrink-0 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-cody/5 hover:text-cody-deep">
                        <Icon name="ph:at" class="h-5 w-5" />
                    </button>
                    <!-- Hands are the scarce thing in a care setting: staff are
                    standing, gloved, or holding something. -->
                    <button v-if="dictation.isSupported.value" type="button" @click="dictation.toggle"
                        :disabled="dictation.isTranscribing.value"
                        :title="$t(dictation.isRecording.value ? 'assistants.dictate.stop' : 'assistants.dictate.start')"
                        :aria-label="$t(dictation.isRecording.value ? 'assistants.dictate.stop' : 'assistants.dictate.start')"
                        :aria-pressed="dictation.isRecording.value"
                        class="flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors disabled:opacity-40"
                        :class="dictation.isRecording.value
                            ? 'bg-red-50 text-red-600'
                            : 'text-gray-500 hover:bg-cody/5 hover:text-cody-deep'">
                        <Icon :name="dictation.isRecording.value ? 'ph:stop-circle-fill'
                            : (dictation.isTranscribing.value ? 'ph:circle-notch' : 'ph:microphone')"
                            :class="['h-5 w-5', dictation.isTranscribing.value && 'animate-spin']" />
                    </button>
                    <!-- Said in words, not an unlabelled eye: this shows exactly what is
                    sent to the AI (after anonymising) before the question goes. -->
                    <button type="button" @click="togglePreview" :title="$t('assistants.previewBeforeSending')"
                        :aria-label="$t('assistants.previewShort')"
                        :aria-expanded="state.preview.isOpen"
                        :disabled="!state.newMessage.trim()"
                        class="flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-xs text-gray-600 transition-colors hover:bg-cody/5 hover:text-cody-deep disabled:opacity-40 disabled:hover:bg-transparent">
                        <Icon name="ph:shield-check" class="h-4 w-4" aria-hidden="true" />
                        <span class="whitespace-nowrap">{{ $t('assistants.previewShort') }}</span>
                    </button>
                    <button type="button" @click="sendMessage" :title="$t('assistants.send')" :aria-label="$t('assistants.send')"
                        :disabled="!state.newMessage.trim() && state.files.length === 0"
                        class="ml-auto flex size-8 shrink-0 items-center justify-center rounded-lg transition-all disabled:cursor-not-allowed"
                        :class="state.newMessage.trim() || state.files.length > 0
                            ? 'bg-ai-ink text-white shadow-sm hover:bg-ai-ink/90'
                            : 'bg-gray-200 text-gray-400'">
                        <Icon name="ph:paper-plane-tilt" class="h-5 w-5" />
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useCodyChat } from '@/composables/useCodyChat'
import { useDictation } from '@/composables/useDictation'
import { containsCpr } from '@/composables/cprNotice'
import { noticeAction } from '@/composables/codyAllowance'
import { useIsDesktopApp } from '@/composables/useIsDesktopApp'

/**
 * Where the question gets written: the prompt field and everything attached to
 * it - files, tagged people, the redaction preview and the send button.
 *
 * This component owns the textarea, so it is also the one that says how to
 * focus it. Half the chat's actions end in "and put the cursor back in the
 * field", and they ask for that through the chat rather than by passing a DOM
 * ref around.
 */
const { locale } = useI18n()
const emit = defineEmits<{ buyCapacity: [], adjustLimit: [] }>()
const inDesktopApp = !!useIsDesktopApp()

const {
    state,
    page,
    onComposerFocusRequest,
    sendMessage,
    handleEnterKey,
    onFilesSelected,
    removeFile,
    selectMention,
    removeMentionedEntity,
    insertMentionTrigger,
    togglePreview,
} = useCodyChat()

// Escape with the mention list open closes the list and nothing else. Marked
// as used, so the panel's own Escape (which closes Cody) leaves it alone.
function closeMentionOnEscape(event: KeyboardEvent) {
    if (!state.mention.isOpen) return
    state.mention.isOpen = false
    event.preventDefault()
}

const allowanceAction = computed(() => state.allowance ? noticeAction(state.allowance, inDesktopApp) : null)

const hasCpr = computed(() => containsCpr(state.newMessage))

const fileInput = ref<HTMLInputElement | null>(null)
const promptTextarea = ref<HTMLTextAreaElement | null>(null)

onComposerFocusRequest(() => {
    const field = promptTextarea.value
    field?.focus()
    resize()
    // Cursor after the text already there, so a starter that stops mid-sentence
    // ("Skriv et journalnotat for ") is continued, not typed in front of.
    if (field) field.setSelectionRange(field.value.length, field.value.length)
})

/**
 * The field grows with the question, up to the cap in `max-h-40`.
 *
 * It was `rows="1"` in a fixed-height row, so anything longer than one line
 * wrapped into a box that could not grow and the first line was clipped out of
 * sight - you could not read back what you had written.
 */
function resize() {
    const field = promptTextarea.value
    if (!field) return

    field.style.height = 'auto'
    field.style.height = `${field.scrollHeight}px`
}

// Dictated words land in the field rather than being sent: staff are talking
// while doing something else, and the last thing a half-heard sentence should
// do is ask the assistant a question nobody checked.
const dictation = useDictation((text) => {
    state.newMessage = state.newMessage ? `${state.newMessage} ${text}` : text
    nextTick(() => {
        resize()
        promptTextarea.value?.focus()
    })
})

const dictationError = computed(() => dictation.error.value)

// The field shrinks back after a send, which clears it.
watch(() => state.newMessage, () => nextTick(resize))

const AI_GOVERNANCE_URLS: Record<string, string> = {
    dk: 'https://citizenone.dk/ai-governance',
    en: 'https://citizenone.eu/ai-governance',
    sv: 'https://citizenone.eu/sv/ai-governance',
    no: 'https://citizenone.eu/nb/ai-governance',
}

const aiGovernanceUrl = computed(() => AI_GOVERNANCE_URLS[locale.value] ?? AI_GOVERNANCE_URLS.en)
</script>

<style scoped>
/* Who the message is about, as it is tagged: a small pop and one ring, so the
   name is seen before anything is written about the person. */
@media (prefers-reduced-motion: no-preference) {
    .cody-tag {
        animation: cody-tag 650ms cubic-bezier(0.22, 1, 0.36, 1);
    }
}

@keyframes cody-tag {
    0% { transform: scale(0.85); box-shadow: 0 0 0 0 rgb(14 165 168 / 0.5); }
    35% { transform: scale(1.04); }
    100% { transform: none; box-shadow: 0 0 0 7px rgb(14 165 168 / 0); }
}
</style>
