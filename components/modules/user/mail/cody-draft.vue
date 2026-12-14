<template>
    <!-- "Skal Cody lave et udkast?": only for staff with a Cody seat. Cody suggests,
         the writer reads, edits and sends; nothing is sent from here. -->
    <div class="cody-draft rounded-xl border border-ai-border bg-ai-bg px-3 py-2">
        <!-- Not a <form>: it often sits inside the mail's own form, and Enter here must not send the mail. -->
        <div v-if="status !== 'done'" class="flex flex-wrap items-center gap-2">
            <span class="flex items-center gap-1.5 text-[13px] font-semibold text-ai-ink">
                <Icon name="ph:sparkle" class="h-4 w-4" aria-hidden="true" />
                {{ $t('mail.cody.ask') }}
            </span>
            <label :for="inputId" class="sr-only">{{ $t('mail.cody.instructionLabel') }}</label>
            <input :id="inputId" v-model="instruction" type="text" @keydown.enter.prevent="generate" maxlength="2000" :disabled="status === 'loading'"
                :placeholder="props.mode === 'reply' ? $t('mail.cody.replyPlaceholder') : $t('mail.cody.newPlaceholder')"
                class="min-w-[12rem] grow basis-48 rounded-lg border border-ai-border/60 bg-white px-3 py-1.5 text-[13px] text-gray-800 placeholder:text-gray-400 focus:border-ai focus:outline-none focus:ring-2 focus:ring-ai/30" />
            <button type="button" :disabled="status === 'loading'" @click="generate"
                class="cody-make inline-flex items-center gap-1.5 rounded-lg bg-ai-ink px-3 py-1.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-ai/40">
                <Icon :name="status === 'loading' ? 'ph:spinner-gap' : 'ph:magic-wand'" class="h-4 w-4" :class="status === 'loading' && 'animate-spin'" aria-hidden="true" />
                {{ status === 'loading' ? $t('mail.cody.writing') : $t('mail.cody.make') }}
            </button>
            <p v-if="error" class="basis-full text-xs text-danger-ink" role="alert">{{ error }}</p>
        </div>

        <div v-else class="flex flex-wrap items-center gap-2 text-[13px] text-ai-ink" role="status">
            <Icon name="ph:sparkle" class="h-4 w-4 shrink-0" aria-hidden="true" />
            <span class="grow">{{ $t('mail.cody.done') }}</span>
            <!-- One click to change the tone of the draft now in the mail, edits included. -->
            <span class="flex flex-wrap items-center gap-1" role="group" :aria-label="$t('mail.cody.styleLabel')">
                <button v-for="s in STYLES" :key="s" type="button" :data-style="s" :disabled="!!restyling || !props.typed.trim()"
                    class="cody-style inline-flex items-center gap-1 rounded-full border border-ai-border bg-white px-2.5 py-0.5 text-[12px] font-semibold text-ai-ink hover:border-ai disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-ai/40"
                    @click="restyle(s)">
                    <Icon v-if="restyling === s" name="ph:spinner-gap" class="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    {{ $t(`mail.cody.styles.${s}`) }}
                </button>
            </span>
            <button type="button" class="rounded-md px-2 py-1 font-semibold hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-ai/40"
                @click="status = 'idle'">
                {{ $t('mail.cody.retry') }}
            </button>
        </div>

        <!-- Where Cody's knowledge comes from, before and after: the writer judges the draft by it. -->
        <p v-if="error && status === 'done'" class="mt-1 text-xs text-danger-ink" role="alert">{{ error }}</p>
        <p v-if="props.citizenName && !error" class="mt-1 text-xs text-ai-ink/80">
            {{ $t('mail.cody.usesCitizen', { name: props.citizenName }) }}
        </p>
    </div>
</template>

<script setup lang="ts">
import { aIAssistantService } from '@/components/api/user/AIAssistantService'
import { useI18n } from 'vue-i18n'

const props = defineProps({
    mode: { type: String as PropType<'reply' | 'new'>, required: true },
    subject: { type: String, default: '' },
    /** The mail being answered, as HTML or text. */
    source: { type: String, default: '' },
    recipientName: { type: String, default: '' },
    /** What the writer has typed so far: used as the instruction when none is given. */
    typed: { type: String, default: '' },
    /** The citizen the mail is linked to: Cody reads their record too. */
    citizenUuid: { type: String, default: '' },
    citizenName: { type: String, default: '' },
    /** Start at once (the "Lad Cody svare" button under a mail). */
    autoStart: { type: Boolean, default: false },
})
const emit = defineEmits<{ (e: 'draft', text: string): void }>()

const { t } = useI18n()
const inputId = `cody-instruction-${Math.random().toString(36).slice(2, 8)}`
const instruction = ref('')
const status = ref<'idle' | 'loading' | 'done'>('idle')
const error = ref('')

/** Only the words of the mail: no styles, scripts or markup. */
function toText(html: string): string {
    if (!html || !import.meta.client) return html ?? ''
    const doc = new DOMParser().parseFromString(html, 'text/html')
    doc.querySelectorAll('style, script, head').forEach((el) => el.remove())
    return (doc.body.innerText || doc.body.textContent || '').replace(/\n{3,}/g, '\n\n').trim()
}

const STYLES = ['shorter', 'friendlier', 'formal'] as const
const restyling = ref<string | null>(null)

/** "Kortere", "Venligere", "Mere formel": rewrites what is in the mail now. */
async function restyle(style: typeof STYLES[number]) {
    if (restyling.value || !props.typed.trim()) return
    restyling.value = style
    error.value = ''
    try {
        const response = await aIAssistantService.mailDraft({
            mode: props.mode,
            subject: props.subject || undefined,
            source_text: props.mode === 'reply' ? toText(props.source).slice(0, 60000) : undefined,
            recipient_name: props.recipientName || undefined,
            citizen_uuid: props.citizenUuid || undefined,
            style,
            draft: props.typed.trim().slice(0, 20000),
        })
        const draft = response?.data?.draft
        if (!draft) throw new Error()
        emit('draft', draft)
    } catch (e: any) {
        error.value = failure(e)
    } finally {
        restyling.value = null
    }
}

function failure(e: any) {
    // Limits and access say what to do in their own words; anything else is
    // the general AI error, whose chat wording ("omformuler dit spørgsmål") fits no mail.
    const own = e?.status === 429 || e?.status === 403 || e?.response?.status === 429
    return own && e?.message ? e.message : t('mail.cody.failed')
}

async function generate() {
    if (status.value === 'loading') return
    status.value = 'loading'
    error.value = ''
    try {
        const response = await aIAssistantService.mailDraft({
            mode: props.mode,
            subject: props.subject || undefined,
            source_text: props.mode === 'reply' ? toText(props.source).slice(0, 60000) : undefined,
            instruction: (instruction.value.trim() || props.typed.trim()) || undefined,
            recipient_name: props.recipientName || undefined,
            citizen_uuid: props.citizenUuid || undefined,
        })
        const draft = response?.data?.draft
        if (!draft) throw new Error()
        emit('draft', draft)
        status.value = 'done'
    } catch (e: any) {
        error.value = failure(e)
        status.value = 'idle'
    }
}

onMounted(() => { if (props.autoStart) generate() })
</script>
