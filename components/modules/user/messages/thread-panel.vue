<template>
    <aside class="absolute inset-y-0 right-0 z-30 flex w-full max-w-sm flex-col border-l border-surface-200 bg-white shadow-xl"
        role="complementary" :aria-label="$t('messages.thread.title')" data-testid="chat-thread-panel" @keydown.esc="emit('close')">
        <header class="flex items-center justify-between border-b border-surface-200 px-4 py-3">
            <div>
                <h2 class="text-sm font-semibold text-slate-900">{{ $t('messages.thread.title') }}</h2>
                <p class="text-xs text-slate-500">{{ $t('messages.thread.replies', props.replies.length, { count: props.replies.length }) }}</p>
            </div>
            <button type="button" class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-surface-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                :aria-label="$t('messages.thread.close')" :title="$t('messages.thread.close')" @click="emit('close')">
                <Icon name="ph:x" class="h-4 w-4" aria-hidden="true" />
            </button>
        </header>

        <div ref="scroller" class="flex-1 overflow-y-auto px-4 py-3">
            <article class="border-b border-surface-100 pb-3">
                <p class="text-xs"><span class="font-semibold text-slate-800">{{ props.senderName(props.parent) }}</span>
                    <span class="ml-1.5 text-slate-400">{{ clock(props.parent?.created_at) }}</span></p>
                <p v-if="props.parent?.message" class="chat-text mt-1 text-sm leading-relaxed text-slate-800"
                    v-safe-html="chatMessageHtml(props.parent.message, props.mentions)" />
                <p v-else class="mt-1 text-sm italic text-slate-500">{{ $t('messages.saved.attachment') }}</p>
            </article>

            <p v-if="props.loading" class="py-6 text-center text-xs text-slate-400">{{ $t('messages.thread.loading') }}</p>
            <p v-else-if="!props.replies.length" class="py-6 text-center text-xs text-slate-400">{{ $t('messages.thread.empty') }}</p>
            <ul v-else class="space-y-3 pt-3" data-testid="chat-thread-replies">
                <li v-for="reply in props.replies" :key="reply.uuid">
                    <p class="text-xs"><span class="font-semibold text-slate-800">{{ props.senderName(reply) }}</span>
                        <span class="ml-1.5 text-slate-400">{{ clock(reply?.created_at) }}</span></p>
                    <p v-if="reply?.message" class="chat-text mt-0.5 text-sm leading-relaxed text-slate-700"
                        v-safe-html="chatMessageHtml(reply.message, props.mentions)" />
                </li>
            </ul>
        </div>

        <form class="flex items-end gap-2 border-t border-surface-200 p-3" @submit.prevent="submit">
            <textarea ref="field" v-model="text" rows="2" data-testid="chat-thread-field"
                class="min-h-[44px] flex-1 resize-none rounded-lg bg-surface-50 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30"
                :placeholder="$t('messages.thread.placeholder')" :aria-label="$t('messages.thread.placeholder')"
                @keydown.enter.exact.prevent="submit" />
            <button type="submit" :disabled="!text.trim() || props.sending"
                class="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-white disabled:bg-primary-50 disabled:text-primary-300"
                :aria-label="$t('messages.thread.send')" :title="$t('messages.thread.send')">
                <Icon name="ph:paper-plane-tilt" class="h-4 w-4" aria-hidden="true" />
            </button>
        </form>
    </aside>
</template>

<script setup lang="ts">
import { useChatFormat, chatMessageHtml } from '@/composables/chatFormat'

/**
 * A thread beside the chat (staff chats only): the first message, its replies,
 * and a field to answer in the thread. The page owns loading and live updates.
 */
const props = defineProps<{
    parent: any,
    replies: any[],
    loading: boolean,
    sending: boolean,
    mentions: { names: string[], me: string },
    senderName: (message: any) => string,
}>()
const emit = defineEmits<{ (e: 'close'): void, (e: 'send', text: string): void }>()
const { clock } = useChatFormat()
const text = ref('')
const field = ref<HTMLTextAreaElement | null>(null)
const scroller = ref<HTMLElement | null>(null)

function submit() {
    const value = text.value.trim()
    if (!value || props.sending) return
    emit('send', value)
    text.value = ''
}

watch(() => props.replies.length, () => nextTick(() => {
    if (scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight
}))

onMounted(() => field.value?.focus())
</script>
