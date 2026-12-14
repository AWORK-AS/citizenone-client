<template>
    <div class="pointer-events-auto flex w-[340px] flex-col overflow-hidden rounded-t-xl border border-b-0 border-surface-200 bg-white shadow-xl"
        :data-testid="`chat-dock-${props.chatUuid}`">
        <!-- The bar: name and unread count only, so nothing about a citizen shows on the screen. -->
        <div class="flex items-center gap-2 px-3 py-2" :class="props.open ? 'border-b border-surface-100' : ''">
            <button type="button" :disabled="unavailable" class="flex min-w-0 flex-1 items-center gap-2 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-md"
                :aria-expanded="props.open" data-testid="chat-dock-toggle" @click="emit('toggle')">
                <ModulesUserMessagesAvatar :size="26" :group="isGroup" :name="title" />
                <span class="truncate text-sm font-semibold text-slate-900">{{ unavailable ? $t('messages.dock.unavailable') : (title || '…') }}</span>
                <span v-if="unread > 0 && !props.open" class="ml-auto shrink-0 rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-5 text-white"
                    data-testid="chat-dock-unread">{{ unread }}</span>
            </button>
            <NuxtLink :to="`/messages/${props.chatUuid}`" class="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-surface-100 hover:text-slate-700"
                :aria-label="$t('messages.dock.openFull')" :title="$t('messages.dock.openFull')">
                <Icon name="ph:arrows-out-simple" class="h-3.5 w-3.5" aria-hidden="true" />
            </NuxtLink>
            <button type="button" class="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-surface-100 hover:text-slate-700"
                :aria-label="$t('messages.dock.remove')" :title="$t('messages.dock.remove')" data-testid="chat-dock-remove" @click="emit('remove')">
                <Icon name="ph:x" class="h-3.5 w-3.5" aria-hidden="true" />
            </button>
        </div>

        <template v-if="props.open">
            <div ref="scroller" class="h-[340px] space-y-2.5 overflow-y-auto px-3 py-3" data-testid="chat-dock-messages">
                <p v-if="loading" class="py-8 text-center text-xs text-slate-400">{{ $t('messages.dock.loading') }}</p>
                <p v-else-if="!messages.length" class="py-8 text-center text-xs text-slate-400">{{ $t('messages.dock.empty') }}</p>
                <div v-for="message in messages" :key="message.uuid" :class="isOwn(message) ? 'flex justify-end' : ''">
                    <div :class="isOwn(message) ? 'max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3 py-2 text-white' : 'max-w-[85%]'">
                        <p v-if="!isOwn(message)" class="text-[11px] text-slate-500">
                            <span class="font-semibold text-slate-700">{{ senderName(message) }}</span> {{ clock(message.created_at) }}
                        </p>
                        <p v-if="message.message" :class="isOwn(message) ? 'chat-text text-sm' : 'chat-text mt-0.5 rounded-2xl rounded-tl-md bg-surface-100 px-3 py-2 text-sm text-slate-800'"
                            v-safe-html="chatMessageHtml(message.message, mentions)" />
                        <NuxtLink v-if="message.chat_message_attachments?.length" :to="`/messages/${props.chatUuid}`"
                            class="mt-1 inline-flex items-center gap-1 text-xs underline" :class="isOwn(message) ? 'text-white/90' : 'text-primary'">
                            <Icon name="ph:paperclip" class="h-3 w-3" aria-hidden="true" />{{ $t('messages.dock.attachment') }}
                        </NuxtLink>
                    </div>
                </div>
            </div>
            <form class="flex items-end gap-2 border-t border-surface-100 p-2" @submit.prevent="send">
                <textarea ref="field" v-model="text" rows="1" data-testid="chat-dock-field"
                    class="max-h-28 min-h-[38px] flex-1 resize-none rounded-lg bg-surface-50 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30"
                    :placeholder="$t('messages.dock.placeholder')" :aria-label="$t('messages.dock.placeholder')"
                    @keydown.enter.exact.prevent="send" @keydown.esc="emit('toggle')" />
                <button type="submit" :disabled="!text.trim() || sending"
                    class="flex h-[38px] w-[38px] items-center justify-center rounded-lg bg-primary text-white disabled:bg-primary-50 disabled:text-primary-300"
                    :aria-label="$t('messages.send')" :title="$t('messages.send')">
                    <Icon name="ph:paper-plane-tilt" class="h-4 w-4" aria-hidden="true" />
                </button>
            </form>
        </template>
    </div>
</template>

<script setup lang="ts">
import { messageService } from '@/components/api/user/MessageService'
import { useChatFormat, chatMessageHtml } from '@/composables/chatFormat'
import { useChatCprWarning } from '@/composables/chatCprWarning'
import { useUserStore } from '@/store/user'
import pusher from '@/services/pusher'

/**
 * One chat kept open at the bottom: a bar that opens a small window with the
 * latest messages and a field to answer. The full chat has everything else.
 */
const props = defineProps<{ chatUuid: string, open: boolean }>()
const emit = defineEmits<{ (e: 'toggle'): void, (e: 'remove'): void }>()
const userStore = useUserStore()
const route = useRoute()
const { clock } = useChatFormat()
const { confirmChatText } = useChatCprWarning()

const chat = ref<any>(null)
const messages = ref<any[]>([])
const unread = ref(0)
const unavailable = ref(false)
const loading = ref(false)
const sending = ref(false)
const text = ref('')
const scroller = ref<HTMLElement | null>(null)
const field = ref<HTMLTextAreaElement | null>(null)
let loaded = false

const me = computed(() => userStore.getUser?.id)
const isUser = (m: any) => String(m?.user_type ?? '').endsWith('User')
const others = computed(() => (chat.value?.chat_members || []).filter((m: any) => !(isUser(m) && m?.user_id === me.value)))
const fullName = (u: any) => `${u?.firstname ?? ''} ${u?.lastname ?? ''}`.trim() || u?.name || ''
const isGroup = computed(() => chat.value?.type === 'group')
const title = computed(() => chat.value?.name || others.value.map((m: any) => fullName(m?.user)).filter(Boolean).join(', '))
const mentions = computed(() => ({
    names: (chat.value?.chat_members || []).map((m: any) => fullName(m?.user)).filter(Boolean),
    me: fullName(userStore.getUser),
}))

const isOwn = (message: any) => message?.sender?.id === me.value && String(message?.sender_type ?? 'User').endsWith('User')
const senderName = (message: any) => fullName(message?.sender)

async function loadChat() {
    try {
        const response = await messageService.fetchChat(props.chatUuid)
        chat.value = response?.data ?? null
        unread.value = Number(response?.data?.unread_messages ?? 0) || 0
    } catch (error: any) {
        // Left, deleted or no access: said in the bar, and the cross takes it away.
        unavailable.value = true
    }
}

async function loadMessages() {
    loading.value = true
    try {
        const response = await messageService.fetchChatHistory({ page: 1, chat_uuid: props.chatUuid })
        messages.value = [...(response?.data || [])].reverse()
        loaded = true
    } catch (error: any) { }
    loading.value = false
    scrollDown()
}

function scrollDown() {
    nextTick(() => { if (scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight })
}

function addMessage(message: any) {
    if (!message?.uuid || message.thread_parent_uuid || message.thread_parent?.uuid) return
    if (messages.value.some((m) => m.uuid === message.uuid)) return
    messages.value.push(message)
    if (props.open) { scrollDown(); markRead() } else if (!isOwn(message)) unread.value++
}

async function markRead() {
    unread.value = 0
    try { await messageService.readChat({ chat_uuid: props.chatUuid }) } catch { }
}

async function send() {
    const value = text.value.trim()
    if (!value || sending.value || !(await confirmChatText(value))) return
    sending.value = true
    try {
        const response = await messageService.sendMessageViaChatUuid({ message: value, chat_uuid: props.chatUuid })
        if (response?.data) { addMessage(response.data); text.value = '' }
    } catch (error: any) { }
    sending.value = false
}

// The chat page unsubscribes this same public channel when it is left, so the
// binding is checked again on every page change.
const channelName = computed(() => 'citizenone.' + props.chatUuid)
const onMessage = (event: any) => addMessage(event?.data)
function subscribe() {
    const channel = pusher.channel(channelName.value) || pusher.subscribe(channelName.value)
    channel.unbind('chat-message', onMessage)
    channel.bind('chat-message', onMessage)
}

watch(() => props.open, async (isOpen) => {
    if (!isOpen) return
    if (!loaded) await loadMessages()
    else scrollDown()
    markRead()
    nextTick(() => field.value?.focus())
})
watch(() => route.path, () => nextTick(subscribe))

onMounted(async () => {
    subscribe()
    await loadChat()
    if (props.open) { await loadMessages(); markRead() }
})
onBeforeUnmount(() => pusher.channel(channelName.value)?.unbind('chat-message', onMessage))
</script>
