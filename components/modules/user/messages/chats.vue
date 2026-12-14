<template>
    <div class="flex flex-col h-full" @click="state.openChatMenuUuid = null">
        <!-- Sidebar Header -->
        <div class="px-4 pt-4 pb-3">
            <div class="flex items-center justify-between">
                <h2 class="text-[17px] font-semibold text-slate-900">{{ $t('sidebar.messages') }}</h2>
                <button
                    class="w-8 h-8 rounded-full bg-primary-50 text-primary hover:bg-primary-100 flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    @click.stop="openNewChat()" :aria-label="$t('messages.newMessage')"
                    :title="$t('messages.newMessage')">
                    <Icon name="ph:plus" class="w-4 h-4" aria-hidden="true" />
                </button>
            </div>
        </div>

        <!-- Search -->
        <div class="px-4 pb-3 border-b border-gray-100 space-y-2.5">
            <div class="relative">
                <Icon name="ph:magnifying-glass"
                    class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
                    aria-hidden="true" />
                <input v-model="state.searchQuery" type="text" :placeholder="$t('messages.searchConversations')"
                    class="w-full pl-9 pr-3 py-2 bg-surface-50 border border-surface-200 rounded-lg text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all" />
            </div>
            <!-- Same chips as Mail: every conversation, or only the ones with something new. -->
            <div class="flex gap-1.5" role="group" :aria-label="$t('messages.filter.label')">
                <button v-for="option in ['all', 'unread', 'saved']" :key="option" type="button"
                    class="chat-filter rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors"
                    :class="state.filter === option ? 'border-primary bg-primary text-white' : 'border-surface-200 bg-white text-slate-600 hover:border-primary-200'"
                    :aria-pressed="state.filter === option" :data-filter="option" @click="setFilter(option as 'all' | 'unread' | 'saved')">
                    {{ $t(`messages.filter.${option}`) }}<span v-if="option === 'unread' && unreadCount > 0" class="ml-1">{{ unreadCount }}</span>
                </button>
            </div>
        </div>

        <!-- Saved messages ("Gem til senere"), across chats -->
        <ul v-if="state.filter === 'saved'" class="flex-1 overflow-y-auto py-1" data-testid="chat-saved-list">
            <li v-for="item in state.saved" :key="item.uuid">
                <NuxtLink :to="{ path: `/messages/${item.chat_uuid}`, query: { message: item.uuid } }"
                    class="chat-saved-row block px-4 py-3 hover:bg-surface-50 focus:bg-surface-50 focus:outline-none">
                    <div class="flex items-center justify-between gap-2">
                        <span class="truncate text-[13px] font-semibold text-slate-900">{{ item.chat_name }}</span>
                        <span class="shrink-0 text-[11.5px] text-slate-400">{{ listTime(item.created_at) }}</span>
                    </div>
                    <p class="mt-0.5 line-clamp-2 text-[12.5px] text-slate-600">
                        <span class="font-medium text-slate-700">{{ item.sender_name }}:</span>
                        {{ item.body || $t('messages.saved.attachment') }}
                    </p>
                </NuxtLink>
            </li>
            <li v-if="state.savedLoaded && state.saved.length === 0" class="px-4 py-8 text-center text-sm text-gray-400">
                {{ $t('messages.saved.empty') }}
            </li>
        </ul>

        <!-- Chat List -->
        <ul v-else ref="chatListRef" class="flex-1 overflow-y-auto py-1">
            <template v-for="(chat, index) in filteredChats" :key="chat.uuid">
            <!-- Section labels, shown only when there are pinned chats -->
            <li v-if="chat.pinned_at && index === 0"
                class="flex items-center gap-1.5 px-4 pt-2.5 pb-1 text-[12px] font-medium text-slate-500">
                <Icon name="mdi:pin" class="inline-block rotate-45 w-3 h-3" aria-hidden="true" />
                {{ $t('messages.pinnedChats') }}
            </li>
            <li v-else-if="!chat.pinned_at && index > 0 && filteredChats[index - 1]?.pinned_at"
                class="px-4 pt-3 pb-1 mt-1 border-t border-gray-100 text-[12px] font-medium text-slate-500">
                {{ $t('messages.allChats') }}
            </li>
            <li @click="openChat(chat)" :class="[
                'chat-row flex items-center gap-3 px-4 py-3.5 md:py-3 cursor-pointer transition-colors relative group/chat',
                props.activeChatUuid === chat.uuid
                    ? 'bg-primary/8 before:absolute before:left-0 before:top-0 before:bottom-0 before:w-0.5 before:bg-primary'
                    : 'hover:bg-gray-50',
                chat?.unread_messages > 0 && props.activeChatUuid !== chat.uuid ? 'bg-primary-50/40' : ''
            ]">
                <!-- Icon / Avatar -->
                <ModulesUserMessagesAvatar :size="40" :group="chat.type === 'group'"
                    :image="chat.type === 'group' ? null : getChatAvatar(chat)"
                    :name="chat.type === 'group' ? (chat.name || '') : getChatDisplayName(chat)"
                    :online="chat.type === 'group' ? null : getChatOnlineStatus(chat)" />

                <!-- Info -->
                <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between gap-1">
                        <div class="flex items-center gap-1 min-w-0">
                            <h4 :class="[
                                'text-sm truncate',
                                chat?.unread_messages > 0 ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'
                            ]">
                                {{ getChatDisplayName(chat) }}
                            </h4>
                            <Icon v-if="chat.pinned_at" name="mdi:pin"
                                class="inline-block rotate-45 w-3 h-3 flex-shrink-0 text-primary" :title="$t('messages.pinnedChats')"
                                :aria-label="$t('messages.pinnedChats')" />
                        </div>
                        <!-- Time (hidden on hover) / Menu button (shown on hover) -->
                        <div class="flex-shrink-0 relative">
                            <span class="text-xs text-gray-400 group-hover/chat:hidden">
                                {{ listTime(chat?.last_message_at ?? chat?.latest_message?.created_at) }}
                            </span>
                            <button
                                class="hidden group-hover/chat:flex w-6 h-6 rounded-md hover:bg-gray-200 items-center justify-center transition-colors"
                                @click.stop="toggleChatMenu(chat.uuid)" :title="$t('messages.actions.more')">
                                <Icon name="ph:dots-three" class="w-4 h-4 text-gray-500" aria-hidden="true" />
                            </button>
                            <!-- Dropdown -->
                            <div v-if="state.openChatMenuUuid === chat.uuid"
                                class="absolute right-0 top-full mt-1 w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-20"
                                @click.stop>
                                <button
                                    class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                    @click="togglePin(chat)">
                                    <Icon :name="chat.pinned_at ? 'mdi:pin-off-outline' : 'mdi:pin-outline'"
                                        class="inline-block rotate-45 h-4 w-4 text-gray-500" aria-hidden="true" />
                                    {{ chat.pinned_at ? $t('messages.unpinChat') : $t('messages.pinChat') }}
                                </button>
                                <button
                                    class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                                    @click="confirmDeleteChat(chat)">
                                    <Icon name="ph:trash" class="h-4 w-4 text-red-500" aria-hidden="true" />
                                    {{ $t('messages.deleteChat') }}
                                </button>
                            </div>
                        </div>
                    </div>
                    <div class="flex items-center justify-between mt-0.5 gap-2">
                        <p class="text-[12.5px] truncate" :class="chat?.unread_messages > 0 ? 'text-slate-700' : 'text-slate-500'">
                            <!-- Roadmap #501: a chat that follows a department or an employee group keeps its label. -->
                            <span v-if="linkedChatLabel(chat, t)" class="text-primary" data-testid="chat-list-linked-label">
                                <Icon :name="chat.archived_at ? 'ph:archive' : 'ph:link'" class="h-3 w-3 inline -mt-0.5" aria-hidden="true" />
                                {{ linkedChatLabel(chat, t) }}<span v-if="chat.latest_message" class="text-slate-400"> · </span>
                            </span>
                            <!-- Something you typed here and have not sent, as in Slack. -->
                            <span v-if="unsentStore.get(chat.uuid) && props.activeChatUuid !== chat.uuid" class="chat-draft-preview">
                                <span class="font-medium text-amber-700">{{ $t('messages.draftLabel') }}:</span> {{ unsentStore.get(chat.uuid) }}
                            </span>
                            <!-- The newest message, so the list says what is going on without opening it. -->
                            <span v-else-if="chat.latest_message" class="chat-preview">
                                <span v-if="previewSender(chat)" class="text-slate-600">{{ previewSender(chat) }}: </span>{{ chat.latest_message.body }}
                            </span>
                            <span v-else-if="chat.type === 'direct'">{{ $t('messages.directMessage') }}</span>
                            <span v-else-if="!linkedChatLabel(chat, t)">{{ chat?.chat_members?.length || 0 }} {{ $t('messages.members') }}</span>
                        </p>
                        <span v-if="chat?.unread_messages > 0"
                            class="flex-shrink-0 ml-1 bg-primary text-white text-[10px] rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 font-semibold">
                            {{ chat.unread_messages > 9 ? '9+' : chat.unread_messages }}
                        </span>
                    </div>
                </div>
            </li>
            </template>

            <!-- Empty search result -->
            <li v-if="filteredChats.length === 0 && (state.searchQuery || state.filter === 'unread')" class="px-4 py-8 text-center">
                <p class="text-sm text-gray-400">{{ state.filter === 'unread' && !state.searchQuery ? $t('messages.filter.noUnread') : $t('messages.noConversationsFound') }}</p>
                <button v-if="state.filter === 'unread'" type="button" data-testid="chat-filter-show-all"
                    class="mt-2 text-sm font-medium text-primary hover:underline focus:outline-none focus-visible:underline"
                    @click="state.filter = 'all'">{{ $t('messages.filter.showAll') }}</button>
            </li>

            <!-- Load More -->
            <li v-if="props.chats?.links?.next !== null && props.chats?.links">
                <button
                    class="w-full flex items-center justify-center gap-1.5 px-4 py-3 text-xs text-gray-400 hover:text-primary transition-colors group"
                    @click="$emit('loadMoreMessages')">
                    <span class="flex-1 h-px bg-gray-100 group-hover:bg-primary/20 transition-colors" />
                    <Icon name="ph:caret-down" class="w-3 h-3 flex-shrink-0" aria-hidden="true" />
                    <span class="flex-shrink-0">{{ $t('mail.loadMore') }}</span>
                    <Icon name="ph:caret-down" class="w-3 h-3 flex-shrink-0" aria-hidden="true" />
                    <span class="flex-1 h-px bg-gray-100 group-hover:bg-primary/20 transition-colors" />
                </button>
            </li>
        </ul>


        <DialogConfirmation :isModalOpen="state.modal.isDeleteChatOpen"
            :message="$t('messages.confirmation.deleteChatConfirmation') + '?'"
            @close="state.modal.isDeleteChatOpen = false" @confirm="deleteChat" />
    </div>
</template>

<script setup lang="ts">
import { useUserStore } from '@/store/user'
import { useI18n } from 'vue-i18n'
import { messageService } from '@/components/api/user/MessageService'
import { linkedChatLabel } from '@/composables/linkedChat'
import { useAlert } from '@/composables/alert'
import { useChatDraftStore } from '@/store/chat-draft'
import { useChatFormat } from '@/composables/chatFormat'
import { useChatUnsentStore } from '@/store/chat-unsent'

const router = useRouter()
const { t } = useI18n()
const { successAlert } = useAlert()
const userUuid = router?.currentRoute?.value?.query?.user_uuid
const fetchChats = inject('fetchChats') as any
const chatListRef = ref<HTMLElement | null>(null)

const props = defineProps({
    error: { type: Object, required: false },
    chats: { type: Object, required: true },
    activeChatUuid: { type: String, default: '' },
})

const userStore = useUserStore() as any

watch(() => props.chats?.data?.[0]?.uuid, () => {
    nextTick(() => {
        if (chatListRef.value) chatListRef.value.scrollTop = 0
    })
})

const state = reactive({
    isPageLoading: false,
    openChatMenuUuid: null as string | null,
    selectedChat: null as any,
    modal: {
        isDeleteChatOpen: false,
    },
    searchQuery: '',
    filter: 'all' as 'all' | 'unread' | 'saved',
    saved: [] as any[],
    savedLoaded: false,
})

const { listTime } = useChatFormat()
const unsentStore = useChatUnsentStore()

/**
 * Keyboard, as in Slack: Alt+↑/↓ opens the conversation above or below the
 * open one in this list, Shift+Esc marks every conversation as read.
 */
function onListKeys(event: KeyboardEvent) {
    if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        const order = filteredChats.value
        if (order.length === 0) return
        event.preventDefault()
        const at = order.findIndex((chat: any) => chat.uuid === props.activeChatUuid)
        const step = event.key === 'ArrowUp' ? -1 : 1
        const next = at === -1 ? order[0] : order[Math.min(order.length - 1, Math.max(0, at + step))]
        if (next && next.uuid !== props.activeChatUuid) router.push(`/messages/${next.uuid}`)
    } else if (event.shiftKey && event.key === 'Escape') {
        markAllRead()
    }
}

async function markAllRead() {
    const unread = (props.chats?.data || []).filter((chat: any) => chat?.unread_messages > 0)
    if (unread.length === 0) return
    await Promise.allSettled(unread.map((chat: any) => messageService.readChat({ chat_uuid: chat.uuid })))
    unread.forEach((chat: any) => { chat.unread_messages = 0 })
    successAlert(`${t('alert.success')}!`, t('messages.alert.allRead'))
}

onMounted(() => window.addEventListener('keydown', onListKeys))
onBeforeUnmount(() => window.removeEventListener('keydown', onListKeys))

async function setFilter(option: 'all' | 'unread' | 'saved') {
    state.filter = option
    if (option !== 'saved') return
    try {
        const response = await messageService.fetchSaved()
        state.saved = Array.isArray(response?.data) ? response.data : []
    } catch (error: any) {
        state.saved = []
    }
    state.savedLoaded = true
}

const unreadCount = computed(() => (props.chats?.data || []).filter((chat: any) => chat?.unread_messages > 0).length)

// "Dig: ..." for your own last message, the sender's first name in a group; a
// one-to-one chat from the other person needs no name.
function previewSender(chat: any): string {
    const latest = chat?.latest_message
    if (!latest) return ''
    if (latest.sender_id === userStore.getUser?.id && String(latest.sender_type ?? '').endsWith('User')) return t('messages.you')
    if (chat.type !== 'group') return ''
    return String(latest.sender_name ?? '').split(' ')[0] || ''
}

// A message Cody AI drafted for a colleague with no conversation yet opens the
// new-conversation form, which picks the draft up (see modal-new-chat). Watched
// too, for "Åbn i chat" pressed while this page is already open.
const chatDraftStore = useChatDraftStore()

// "Ny samtale" opens beside the list (/messages/new), like a conversation. A user_uuid
// (from a colleague's profile) goes along, so the form starts with that person.
function openNewChat(withUser?: string) {
    navigateTo({ path: '/messages/new', query: withUser ? { user_uuid: withUser } : {} })
}

function openForCodyDraft() {
    if (chatDraftStore.pending?.target?.type === 'employee') openNewChat()
}

onMounted(() => {
    if (typeof userUuid === 'string' && userUuid && !router.currentRoute.value.path.endsWith('/messages/new')) openNewChat(userUuid)
    openForCodyDraft()
})

watch(() => chatDraftStore.pending, openForCodyDraft)

function toggleChatMenu(uuid: string) {
    state.openChatMenuUuid = state.openChatMenuUuid === uuid ? null : uuid
}

async function togglePin(chat: any) {
    state.openChatMenuUuid = null
    const pinning = !chat.pinned_at
    try {
        const response = pinning
            ? await messageService.pinChat(chat.uuid)
            : await messageService.unpinChat(chat.uuid)
        if (response) {
            successAlert(`${t('alert.success')}!`, pinning ? t('messages.alert.chatPinned') : t('messages.alert.chatUnpinned'))
            // The server decides the order (pinned first), so reload the list.
            fetchChats?.()
        }
    } catch (error: any) { }
}

function confirmDeleteChat(chat: any) {
    state.selectedChat = chat
    state.openChatMenuUuid = null
    state.modal.isDeleteChatOpen = true
}

async function deleteChat() {
    if (!state.selectedChat) return
    state.isPageLoading = true
    try {
        const response = await messageService.deleteChatHistory(state.selectedChat.uuid)
        if (response) {
            successAlert(`${t('alert.success')}!`, `${t('messages.alert.chatSuccessfullyDeleted')}.`)
            fetchChats?.()
            if (router?.currentRoute?.value?.params?.chat_uuid === state.selectedChat.uuid) {
                navigateTo('/messages')
            }
        }
    } catch (error: any) { }
    state.isPageLoading = false
    state.modal.isDeleteChatOpen = false
    state.selectedChat = null
}

const filteredChats = computed(() => {
    let chats = props.chats?.data || []
    if (state.filter === 'unread') chats = chats.filter((chat: any) => chat?.unread_messages > 0)
    if (!state.searchQuery) return chats
    const q = state.searchQuery.toLowerCase()
    return chats.filter((chat: any) => {
        return getChatDisplayName(chat).toLowerCase().includes(q)
            || String(chat?.latest_message?.body ?? '').toLowerCase().includes(q)
    })
})

function getChatDisplayName(chat: any): string {
    if (chat.type === 'group') {
        if (chat.name) return chat.name
        return chatGroupMembers(chat)
    }
    const others = excludeCurrentUserFromChatMembers(chat?.chat_members || [])
    if (others.length > 0) {
        return `${others[0]?.user?.firstname} ${others[0]?.user?.lastname ?? ''}`
    }
    const self = chatToSelf(chat?.chat_members || [])
    return self[0] ? `${self[0]?.user?.firstname} ${self[0]?.user?.lastname ?? ''}` : ''
}

function getChatAvatar(chat: any): string {
    const others = excludeCurrentUserFromChatMembers(chat?.chat_members || [])
    if (others.length > 0) return others[0]?.user?.profile_image ?? '/img/avatars/user.svg'
    const self = chatToSelf(chat?.chat_members || [])
    return self[0]?.user?.profile_image ?? '/img/avatars/user.svg'
}

function getChatOnlineStatus(chat: any): boolean {
    const others = excludeCurrentUserFromChatMembers(chat?.chat_members || [])
    if (others.length > 0) return others[0]?.user?.is_online ?? false
    return true
}

function chatToSelf(chatMembers: any) {
    return chatMembers.filter((m: any) => m.user_id === userStore.getUser?.id)
}

function excludeCurrentUserFromChatMembers(chatMembers: any) {
    return chatMembers.filter((m: any) => m.user_id !== userStore.getUser?.id)
}

function chatGroupMembers(chat: any): string {
    const members = excludeCurrentUserFromChatMembers(chat?.chat_members || [])
        .map((m: any) => `${m?.user?.firstname} ${m?.user?.lastname ?? ''}`)
    if (members.length === 0) return ''
    if (members.length <= 3) return members.join(', ')
    const remaining = members.length - 1
    return `${members[0]}, ${members[1]}, ${t('messages.and')?.toLowerCase()} ${remaining} ${t('messages.more')?.toLowerCase()}`
}

function openChat(chat: any) {
    const selectedChat = filteredChats.value.find((item: any) => item.uuid === chat.uuid)

    if (selectedChat) {
        selectedChat.unread_messages = 0
    }

    navigateTo(`/messages/${chat.uuid}`)
}
</script>
