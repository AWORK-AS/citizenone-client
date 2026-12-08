<template>
    <section class="bg-white border border-line rounded-xl shadow-sm" :class="docked ? dockedClass : ''" data-testid="offer-messages">
        <button v-if="collapsible" type="button" @click="open = !open" :aria-expanded="open" :aria-controls="bodyId"
            class="w-full flex items-start justify-between gap-3 px-5 py-4 text-left hover:bg-[#f8fafc] rounded-xl"
            :class="{ 'border-b border-line rounded-b-none': open }" data-testid="offer-messages-toggle">
            <span class="min-w-0">
                <span class="flex items-center gap-2 text-[13px] font-semibold text-ink">
                    <Icon name="ph:chat-circle-text" class="w-4 h-4 text-primary" aria-hidden="true" />
                    {{ title || $t('offers.messages.title') }}
                    <span v-if="messages.length" class="rounded-full bg-[#f0faf9] px-2 py-0.5 text-[11px] font-semibold text-primary tabular-nums">{{ messages.length }}</span>
                </span>
                <span class="block text-[12px] text-ink-muted mt-0.5">{{ hint || $t('offers.messages.hint') }}</span>
            </span>
            <Icon name="ph:caret-down" class="w-4 h-4 mt-0.5 shrink-0 text-ink-muted transition-transform" :class="{ 'rotate-180': open }" aria-hidden="true" />
        </button>
        <div v-else class="px-5 py-4 border-b border-line">
            <h3 class="text-[13px] font-semibold text-ink">{{ title || $t('offers.messages.title') }}</h3>
            <p class="text-[12px] text-ink-muted mt-0.5">{{ hint || $t('offers.messages.hint') }}</p>
        </div>

        <template v-if="open">
        <ol :id="bodyId" ref="list" class="px-5 py-4 space-y-3 overflow-y-auto" :class="docked ? 'max-h-[28rem] lg:max-h-[35vh]' : 'max-h-[28rem]'" aria-live="polite">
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
        </template>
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
    /**
     * Beside the offer on a wide screen (the customer's page): fills the window
     * height and stays in view while the offer scrolls. 'lg' or 'xl' says from
     * which width; below it the thread sits under the offer as before.
     */
    docked?: '' | 'lg' | 'xl'
    /** The heading opens and closes the thread. It starts closed so the offer comes first. */
    collapsible?: boolean
}>(), {
    docked: '',
    collapsible: false,
    canPost: true,
    posting: false,
    title: '',
    hint: '',
})

const emit = defineEmits<{ (event: 'send', body: string): void }>()

const { formatDateToReadable } = useDatetimeFormatter()
const inputId = `offer_message_${Math.random().toString(36).slice(2, 8)}`
const list = ref<HTMLElement | null>(null)
const bodyId = `${inputId}_body`
const open = ref(!props.collapsible)

// Closed, the heading shows how many there are. A message that arrives while the page is open opens it,
// and so does a page that opens on an unanswered message from the other side (a reply mail leads here).
watch(() => props.messages.length, (count, before) => {
    if (before && count > before) open.value = true
    else if (!before && count && props.messages[count - 1]?.side !== props.mySide) open.value = true
}, { immediate: true })

// In the column beside the offer: keeps its height; the list scrolls inside, the column scrolls if it must.
const dockedClass = computed(() => 'shrink-0')

// The newest message in view, as in any chat.
watch(() => [props.messages.length, open.value], () => nextTick(() => {
    if (list.value) list.value.scrollTop = list.value.scrollHeight
}), { immediate: true })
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
async function focus() {
    open.value = true
    await nextTick()
    const input = document.getElementById(inputId) as HTMLTextAreaElement | null
    input?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    input?.focus({ preventScroll: true })
}

defineExpose({ clear, focus })
</script>
