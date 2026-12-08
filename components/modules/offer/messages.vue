<template>
    <section class="bg-white border border-line rounded-xl shadow-sm" data-testid="offer-messages">
        <div class="px-5 py-4 border-b border-line">
            <h3 class="text-[13px] font-semibold text-ink">{{ title || $t('offers.messages.title') }}</h3>
            <p class="text-[12px] text-ink-muted mt-0.5">{{ hint || $t('offers.messages.hint') }}</p>
        </div>

        <ol class="px-5 py-4 space-y-3 max-h-[28rem] overflow-y-auto" aria-live="polite">
            <li v-if="!messages.length" class="text-[13px] text-ink-muted">{{ $t('offers.messages.empty') }}</li>
            <li v-for="message in messages" :key="message.uuid" class="flex"
                :class="message.side === mySide ? 'justify-end' : 'justify-start'">
                <div class="max-w-[85%] rounded-xl px-3 py-2 text-[13px]"
                    :class="message.side === mySide ? 'bg-accent-soft text-ink' : 'bg-surface-canvas text-ink'">
                    <p class="text-[11px] text-ink-muted mb-0.5">
                        {{ message.author }} · {{ formatTime(message.created_at) }}
                    </p>
                    <p class="whitespace-pre-line break-words">{{ message.body }}</p>
                </div>
            </li>
        </ol>

        <div v-if="canPost" class="px-5 py-4 border-t border-line space-y-2">
            <FormLabel :for="inputId" :label="$t('offers.messages.write')" />
            <textarea :id="inputId" v-model="draft" rows="3" maxlength="5000" :disabled="posting"
                class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent resize-y"
                data-testid="offer-message-input"></textarea>
            <div class="flex justify-end">
                <FormButton buttonStyle="action" @click="send" :disabled="!draft.trim() || posting" data-testid="offer-message-send">
                    <Icon name="ph:paper-plane-tilt" class="h-4 w-4" aria-hidden="true" />
                    {{ $t('offers.messages.send') }}
                </FormButton>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
/**
 * The conversation about one offer, seller and customer. Kept on the offer
 * and never edited: it is part of what was agreed.
 */
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'

const props = withDefaults(defineProps<{
    messages: { uuid: string; side: string; author: string; body: string; created_at: string | null }[]
    /** 'seller' in superadmin, 'customer' for the company. */
    mySide: 'seller' | 'customer'
    canPost?: boolean
    posting?: boolean
    title?: string
    hint?: string
}>(), {
    canPost: true,
    posting: false,
    title: '',
    hint: '',
})

const emit = defineEmits<{ (event: 'send', body: string): void }>()

const { formatDateToReadable } = useDatetimeFormatter()
const inputId = `offer_message_${Math.random().toString(36).slice(2, 8)}`
const draft = ref('')

function formatTime(value: string | null) {
    if (!value) return ''
    const date = new Date(value)
    return `${formatDateToReadable(value)} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function send() {
    const body = draft.value.trim()
    if (!body || props.posting) return
    emit('send', body)
}

/** The parent clears the box once the message is saved. */
function clear() {
    draft.value = ''
}

/** Brings the write box into view with the cursor in it ("Skriv til mig"). */
function focus() {
    const input = document.getElementById(inputId) as HTMLTextAreaElement | null
    input?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    input?.focus({ preventScroll: true })
}

defineExpose({ clear, focus })
</script>
