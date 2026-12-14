<template>
    <div class="relative w-full h-full flex flex-col overflow-hidden"
        @dragenter.prevent="isDraggingFile = true" @dragover.prevent="isDraggingFile = true"
        @dragleave.prevent="isDraggingFile = false" @drop.prevent="handleFileDrop">

        <Alert type="danger" :text="state?.error?.message" v-if="state.error?.message && state.error.message.length > 0"
            class="mb-3" />

        <!-- Same drag-and-drop pattern as citizens/[uuid]/documents.vue -->
        <div v-if="isDraggingFile"
            class="absolute inset-0 z-40 flex items-center justify-center bg-primary/5 border-2 border-dashed border-primary rounded-xl pointer-events-none">
            <span class="bg-white px-4 py-2 rounded-lg shadow-lg text-primary font-semibold text-sm">
                {{ $t('messages.attachFile') }}
            </span>
        </div>

        <!-- Loading overlay -->
        <div v-if="state.isChatHistoryDividerLoading"
            class="absolute inset-0 bg-white/60 z-10 flex items-center justify-center pointer-events-none">
            <div class="w-10 h-10 border-b-2 border-gray-400 rounded-full animate-spin"></div>
        </div>

        <div class="flex flex-col flex-1 min-h-0">

            <!-- Chat Header -->
            <div class="flex items-center justify-between px-4 md:px-5 py-3.5 border-b border-gray-100 bg-white gap-2">
                <!-- Mobile Back Button -->
                <button
                    class="md:hidden flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
                    @click="navigateTo('/messages')" :title="$t('back')">
                    <Icon name="ph:arrow-left" class="w-5 h-5 text-gray-600" aria-hidden="true" />
                </button>

                <!-- Direct Chat Header -->
                <div v-if="state.chat?.data?.type === 'direct'" class="flex items-center gap-3 flex-1 min-w-0">
                    <!-- With a citizen, the name opens their journal, so staff don't go via Citizens -->
                    <component :is="chatCitizenLink ? NuxtLink : 'div'" :to="chatCitizenLink || undefined"
                        :title="chatCitizenLink ? chatCitizenLinkLabel : undefined"
                        class="flex items-center gap-3 min-w-0 group/citizen">
                        <ModulesUserMessagesAvatar :size="38" :image="getChatHeaderAvatar()" :name="getChatHeaderName()" />
                        <div class="min-w-0">
                            <h4 class="font-semibold text-sm text-gray-900 flex items-center gap-1"
                                :class="{ 'group-hover/citizen:text-primary group-hover/citizen:underline': chatCitizenLink }">
                                {{ getChatHeaderName() }}
                                <Icon v-if="chatCitizenLink" name="ph:arrow-up-right"
                                    class="h-3.5 w-3.5 text-gray-400 group-hover/citizen:text-primary" aria-hidden="true" />
                            </h4>
                            <p v-if="headerShift" class="text-xs line-clamp-1 flex items-center gap-1" data-testid="chat-header-shift"
                                :class="headerShiftOn ? 'text-green-700' : 'text-slate-500'">
                                <span class="h-1.5 w-1.5 rounded-full" :class="headerShiftOn ? 'bg-green-500' : 'bg-slate-300'" aria-hidden="true"></span>
                                {{ headerShift }}
                            </p>
                            <p class="text-xs text-gray-400 line-clamp-1">{{ state.chat?.data?.subject }}</p>
                        </div>
                    </component>
                </div>

                <!-- Group Chat Header -->
                <div v-if="state.chat?.data?.type === 'group'" class="flex items-center gap-3 flex-1 min-w-0">
                    <ModulesUserMessagesAvatar :size="38" group :name="state.chat?.data?.name || ''" />
                    <div class="min-w-0">
                        <Tooltip :text="state.chat?.data?.name || chatGroupMembers(state.chat?.data)" position="bottom">
                            <h4 class="font-semibold text-sm text-gray-900 line-clamp-1">
                                {{ state.chat?.data?.name || chatGroupMembers(state.chat?.data) }}
                            </h4>
                        </Tooltip>
                        <!-- Roadmap #501: why you are in this chat. -->
                        <p v-if="linkedLabel" class="text-xs text-primary font-medium line-clamp-1" data-testid="chat-linked-label">
                            <Icon name="ph:link" class="h-3 w-3 inline -mt-0.5" aria-hidden="true" />
                            {{ linkedLabel }}
                        </p>
                        <p class="text-xs text-gray-400">
                            {{ state.chat?.data?.chat_members?.length || 0 }} {{ $t('messages.members') }}
                        </p>
                    </div>
                </div>

                <!-- Header Actions -->
                <div class="flex items-center gap-1">
                    <!-- A group's title may be a custom name, so its citizen gets a button rather than a linked title -->
                    <Tooltip :text="chatCitizenLinkLabel" position="left"
                        v-if="state.chat?.data?.type === 'group' && chatCitizenLink">
                        <NuxtLink :to="chatCitizenLink" :aria-label="chatCitizenLinkLabel"
                            class="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors">
                            <Icon name="ph:notebook" class="h-4 w-4 text-gray-500" aria-hidden="true" />
                        </NuxtLink>
                    </Tooltip>
                    <!-- A video meeting right now with the colleague in a one-to-one chat. -->
                    <ModulesUserMeetingsStartNowButton v-if="state.chat?.data?.type !== 'group' && meetingColleagueUuid"
                        :userUuid="meetingColleagueUuid" tooltipPosition="left" />
                    <!-- Keeps this chat at the bottom of every page, to answer while working elsewhere. -->
                    <Tooltip :text="chatDock.has(chatUuid) ? $t('messages.dock.removeHere') : $t('messages.dock.keep')" position="left">
                        <button :aria-label="chatDock.has(chatUuid) ? $t('messages.dock.removeHere') : $t('messages.dock.keep')"
                            :aria-pressed="chatDock.has(chatUuid)" data-testid="chat-dock-keep"
                            class="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors"
                            @click="toggleDock">
                            <Icon name="ph:picture-in-picture" class="h-4 w-4" :class="chatDock.has(chatUuid) ? 'text-primary' : 'text-gray-500'" aria-hidden="true" />
                        </button>
                    </Tooltip>
                    <Tooltip :text="$t('messages.openInNewWindow')" position="left" v-if="isDesktopApp">
                        <button :aria-label="$t('messages.openInNewWindow')"
                            class="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors"
                            @click="openInNewDesktopWindow($route.fullPath)">
                            <Icon name="ph:arrow-square-out" class="h-4 w-4 text-gray-500" aria-hidden="true" />
                        </button>
                    </Tooltip>
                    <Tooltip :text="$t('messages.groupChat.editGroupName')" position="left"
                        v-if="state.chat?.data?.type === 'group'">
                        <button :aria-label="$t('messages.groupChat.editGroupName')"
                            class="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors"
                            @click="editGroupChatName()">
                            <Icon name="ph:pencil-simple" class="h-4 w-4 text-gray-500" aria-hidden="true" />
                        </button>
                    </Tooltip>
                    <Tooltip :text="$t('messages.groupChat.groupMembers')" position="left"
                        v-if="state.chat?.data?.type === 'group'">
                        <button :aria-label="$t('messages.groupChat.groupMembers')"
                            class="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors"
                            @click="state.modal.isManageGroupChatMembersOpen = true">
                            <Icon name="ph:users-three" class="h-5 w-5 text-gray-500" aria-hidden="true" />
                        </button>
                    </Tooltip>
                    <Tooltip :text="$t('messages.export.title')" position="left">
                        <button :aria-label="$t('messages.export.title')"
                            class="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors"
                            @click="state.modal.isExportOpen = true">
                            <Icon name="ph:download-simple" class="h-4 w-4 text-gray-500" aria-hidden="true" />
                        </button>
                    </Tooltip>
                </div>
            </div>

            <!-- Pinned messages (Roadmap #375), shared by everyone in the chat -->
            <ModulesUserMessagesPinnedBanner :pinnedMessages="state.chat?.data?.pinned_messages"
                @go-to="goToPinnedMessage" @unpin="(pin: any) => togglePinMessage(pin, true)" />

            <!-- Messages Area -->
            <div class="relative flex-1 min-h-0 flex flex-col">
            <!-- The day you are reading, kept in view while scrolling back (as in Slack). -->
            <div v-if="state.stickyDate" aria-hidden="true" data-testid="chat-sticky-date"
                class="pointer-events-none absolute left-1/2 top-2 z-10 -translate-x-1/2 rounded-full border border-surface-200 bg-white/95 px-3 py-0.5 text-xs font-medium text-slate-500 shadow-sm">
                {{ state.stickyDate }}
            </div>
            <div class="flex-1 overflow-y-auto px-3 md:px-5 py-4" ref="scrollableChatHistory"
                @scroll="handleScroll" @click="state.openMessageMenuIndex = null">
                <!-- Load more indicator -->
                <div v-if="state.isLastPage && currentPage !== 1" class="text-center text-gray-400 text-xs py-2">
                    {{ $t('messages.allMessagesAreLoaded') }}
                </div>
                <div v-if="state.isChatHistoryLoading" class="text-center text-gray-400 text-xs py-2">
                    {{ $t('messages.loadingMessages') }}
                    <span class="dot1">.</span><span class="dot2">.</span><span class="dot3">.</span><span
                        class="dot4">.</span><span class="dot5">.</span>
                </div>

                <!-- Messages -->
                <div v-for="(message, index) in state.messages" :key="index" :data-uuid="message?.uuid"
                    class="rounded-xl transition-colors duration-700"
                    :class="{ 'bg-primary/10': state.highlightedMessageUuid && state.highlightedMessageUuid === message?.uuid }">

                    <!-- Date Divider -->
                    <div v-if="shouldShowDateDivider(Number(index))" class="flex items-center gap-3 py-2 my-1">
                        <div class="flex-1 h-px bg-gray-200"></div>
                        <span class="text-xs text-gray-400 font-medium flex-shrink-0">{{
                            getMessageDateLabel(message?.created_at) }}</span>
                        <div class="flex-1 h-px bg-gray-200"></div>
                    </div>

                    <!-- Where you got to: the first message that was unread when the chat was opened. -->
                    <div v-if="message?.uuid && message.uuid === state.firstUnreadUuid" data-testid="chat-new-divider"
                        class="chat-new-divider flex items-center gap-3 pt-3 pb-1">
                        <div class="flex-1 h-px bg-primary-200"></div>
                        <span class="text-xs font-semibold text-primary flex-shrink-0">{{ $t('messages.newMessagesDivider') }}</span>
                        <div class="flex-1 h-px bg-primary-200"></div>
                    </div>

                    <!-- Sent Message (Right) -->
                    <div v-if="message?.sender?.id === userStore.getUser?.id"
                        class="chat-message chat-message--own flex flex-col items-end group/msg"
                        :class="continuesRun(Number(index)) ? 'mt-0.5' : 'mt-3'">
                        <!-- Your own messages need no name or picture: the time is enough, once per run. -->
                        <p v-if="!continuesRun(Number(index))" class="mb-1 flex items-center gap-1 text-[11.5px] text-slate-400">
                            <Icon v-if="message?.pinned_at" name="mdi:pin" class="inline-block rotate-45 h-3 w-3 text-primary"
                                :aria-label="$t('messages.pinnedMessage')" />
                            <span class="sr-only">{{ $t('messages.you') }}</span>
                            <Icon v-if="message?.saved" name="ph:bookmark-simple-fill" class="h-3 w-3 text-primary" :aria-label="$t('messages.saved.marked')" />
                            {{ clock(message?.created_at) }}
                        </p>
                        <!-- Bubble row -->
                        <div class="max-w-[85%] md:max-w-[70%] flex flex-col items-end gap-1">
                            <!-- Bubble with action button anchored to its left center -->
                            <div class="relative group/bubble">
                                <!-- Hover action buttons -->
                                <div class="chat-actions flex items-center gap-1 absolute right-full pr-2 top-1/2 -translate-y-1/2"
                                    :class="actionsClass(Number(index))">
                                    <span v-if="continuesRun(Number(index))" class="text-[11px] text-slate-400 whitespace-nowrap">{{ clock(message?.created_at) }}</span>
                                    <span class="chat-quick-reactions flex items-center rounded-lg border border-surface-200 bg-white px-0.5 shadow-sm">
                                        <button v-for="emoji in REACTION_EMOJIS" :key="emoji" type="button"
                                            class="h-7 w-7 rounded-md text-[15px] hover:bg-surface-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                            :aria-label="$t('messages.reactions.add', { emoji })" @click.stop="react(message, emoji)">{{ emoji }}</button>
                                    </span>
                                    <div class="relative">
                                        <button @click.stop="toggleMessageMenu(Number(index))"
                                            class="w-7 h-7 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                            :title="$t('messages.actions.more')" :aria-label="$t('messages.actions.more')"
                                            :aria-expanded="state.openMessageMenuIndex === index" aria-haspopup="menu">
                                            <Icon name="ph:dots-three" class="h-4 w-4 text-gray-400"
                                                aria-hidden="true" />
                                        </button>
                                        <!-- Dropdown -->
                                        <div v-if="state.openMessageMenuIndex === index"
                                            class="absolute right-0 bottom-full mb-1 w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-20"
                                            role="menu" @click.stop>
                                            <button v-if="message?.message" role="menuitem"
                                                class="chat-copy w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition-colors"
                                                @click="copyMessage(message)">
                                                <Icon name="ph:copy" class="h-4 w-4 text-gray-400" aria-hidden="true" />
                                                {{ $t('messages.actions.copy') }}
                                            </button>
                                            <button v-if="canThread" role="menuitem"
                                                class="chat-reply-thread w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition-colors"
                                                @click="openThread(message)">
                                                <Icon name="ph:chats-circle" class="h-4 w-4 text-gray-400" aria-hidden="true" />
                                                {{ $t('messages.thread.reply') }}
                                            </button>
                                            <button role="menuitem"
                                                class="chat-save w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition-colors"
                                                @click="toggleSaved(message)">
                                                <Icon :name="message?.saved ? 'ph:bookmark-simple-fill' : 'ph:bookmark-simple'" class="h-4 w-4 text-gray-400" aria-hidden="true" />
                                                {{ message?.saved ? $t('messages.saved.remove') : $t('messages.saved.add') }}
                                            </button>
                                            <button
                                                class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                                @click="togglePinMessage(message)">
                                                <Icon :name="message?.pinned_at ? 'mdi:pin-off-outline' : 'mdi:pin-outline'"
                                                    class="inline-block rotate-45 h-4 w-4 text-gray-400" aria-hidden="true" />
                                                {{ message?.pinned_at ? $t('messages.unpinMessage') : $t('messages.pinMessage') }}
                                            </button>
                                            <button v-if="!(message?.chat_message_attachments?.length > 0)"
                                                class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                                @click="editChatMessage(Number(index), message); state.openMessageMenuIndex = null">
                                                <Icon name="ph:pencil-simple" class="h-4 w-4 text-gray-400"
                                                    aria-hidden="true" />
                                                {{ $t('messages.actions.edit') }}
                                            </button>
                                            <button
                                                class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                                                @click="deleteChatConfirmation(Number(index), message); state.openMessageMenuIndex = null">
                                                <Icon name="ph:trash" class="h-4 w-4 text-red-500" aria-hidden="true" />
                                                {{ $t('messages.actions.delete') }}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <div class="bg-primary text-white px-4 py-2.5 rounded-2xl rounded-br-sm shadow-sm">
                                    <!-- Attachments -->
                                    <div v-if="message?.chat_message_attachments?.length > 0" class="space-y-2">
                                        <div v-for="(attachment, aIndex) in message?.chat_message_attachments"
                                            :key="aIndex">
                                            <img :src="attachment?.file_url" alt="Image"
                                                v-if="isImageFile(attachment?.file_name)"
                                                class="w-44 rounded-lg cursor-pointer hover:opacity-90"
                                                @click="openImagePreview(attachment)" />
                                            <div v-else class="flex items-center gap-2 cursor-pointer hover:opacity-80"
                                                @click="downloadFile(attachment)">
                                                <Icon name="ph:file" class="h-7 w-7 flex-shrink-0" aria-hidden="true" />
                                                <span class="text-sm truncate max-w-[180px]">{{
                                                    attachment?.file_name }}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <!-- Text -->
                                    <p v-if="message?.message" :class="message?.chat_message_attachments?.length > 0 && 'mt-2'" class="chat-text text-sm leading-relaxed"
                                        v-safe-html="chatMessageHtml(message?.message, mentionNames)" />
                                </div>
                            </div>
                            <ModulesUserMessagesReactions :reactions="message?.reactions" align-end @react="react(message, $event)" />
                            <button v-if="message?.reply_count > 0" type="button" data-testid="chat-thread-link"
                                class="chat-thread-link mt-1 ml-auto flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-semibold text-primary hover:bg-primary-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                @click="openThread(message)">
                                <Icon name="ph:chats-circle" class="h-3.5 w-3.5" aria-hidden="true" />
                                {{ $t('messages.thread.replies', message.reply_count, { count: message.reply_count }) }}
                                <span v-if="message?.last_reply_at" class="font-normal text-slate-400">· {{ $t('messages.thread.lastAt', { time: listTime(message.last_reply_at) }) }}</span>
                            </button>
                            
                            <!-- Seen indicator -->
                            <ModulesUserMessagesTooltipSeenBy v-if="Number(index) === lastOwnIndex && message?.receipts?.length > 0"
                                :receipts="message.receipts">
                                <div class="flex items-center gap-1">
                                    <span class="text-xs text-gray-400">{{ $t('messages.seen') }}</span>
                                    <div class="flex -space-x-1.5">
                                        <img v-for="(receipt, rIndex) in message.receipts.slice(0, 5)" :key="rIndex"
                                            :src="receipt?.user?.profile_image ?? '/img/avatars/user.svg'"
                                            class="w-4 h-4 rounded-full border border-white object-cover" />
                                    </div>
                                    <span v-if="message.receipts.length > 5" class="text-xs text-gray-400">+{{
                                        message.receipts.length - 5 }}</span>
                                </div>
                            </ModulesUserMessagesTooltipSeenBy>
                        </div>
                    </div>

                    <!-- Received Message (Left) -->
                    <div v-else class="chat-message flex flex-col items-start group/msg"
                        :class="continuesRun(Number(index)) ? 'mt-0.5' : 'mt-3'">
                        <!-- Header: avatar + name + time, once for messages written in a row -->
                        <div v-if="!continuesRun(Number(index))" class="flex items-center gap-2 mb-1">
                            <ModulesUserMessagesPersonCard :name="senderDisplayName(message)" :image="senderAvatar(message)"
                                v-bind="personDetails(message)">
                                <ModulesUserMessagesAvatar :size="32" :image="senderAvatar(message)" :name="senderDisplayName(message)" />
                                <span class="text-xs font-medium hover:underline" :class="senderColor(message)">{{ senderDisplayName(message) }}</span>
                            </ModulesUserMessagesPersonCard>
                            <p class="text-xs font-medium flex items-center gap-1">
                                <span class="text-slate-400 font-normal">{{
                                    clock(message?.created_at) }}</span>
                                <Icon v-if="message?.pinned_at" name="mdi:pin" class="inline-block rotate-45 h-3 w-3 text-primary"
                                    :aria-label="$t('messages.pinnedMessage')" />
                                <Icon v-if="message?.saved" name="ph:bookmark-simple-fill" class="h-3 w-3 text-primary" :aria-label="$t('messages.saved.marked')" />
                            </p>
                        </div>
                        <!-- Bubble -->
                        <div class="max-w-[85%] md:max-w-[70%] ml-10 relative">
                            <!-- Hover action: pin only (editing and deleting stay with the sender) -->
                            <div class="chat-actions flex items-center gap-1 absolute left-full pl-2 top-1/2 -translate-y-1/2"
                                :class="actionsClass(Number(index))">
                                <div class="relative">
                                    <button @click.stop="toggleMessageMenu(Number(index))"
                                        class="w-7 h-7 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                        :title="$t('messages.actions.more')" :aria-label="$t('messages.actions.more')"
                                        :aria-expanded="state.openMessageMenuIndex === index" aria-haspopup="menu">
                                        <Icon name="ph:dots-three" class="h-4 w-4 text-gray-400" aria-hidden="true" />
                                    </button>
                                    <div v-if="state.openMessageMenuIndex === index"
                                        class="absolute left-0 bottom-full mb-1 w-44 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-20"
                                        role="menu" @click.stop>
                                        <button v-if="message?.message" role="menuitem"
                                            class="chat-copy w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition-colors"
                                            @click="copyMessage(message)">
                                            <Icon name="ph:copy" class="h-4 w-4 text-gray-400" aria-hidden="true" />
                                            {{ $t('messages.actions.copy') }}
                                        </button>
                                        <button v-if="canThread" role="menuitem"
                                            class="chat-reply-thread w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition-colors"
                                            @click="openThread(message)">
                                            <Icon name="ph:chats-circle" class="h-4 w-4 text-gray-400" aria-hidden="true" />
                                            {{ $t('messages.thread.reply') }}
                                        </button>
                                        <button role="menuitem"
                                            class="chat-save w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none transition-colors"
                                            @click="toggleSaved(message)">
                                            <Icon :name="message?.saved ? 'ph:bookmark-simple-fill' : 'ph:bookmark-simple'" class="h-4 w-4 text-gray-400" aria-hidden="true" />
                                            {{ message?.saved ? $t('messages.saved.remove') : $t('messages.saved.add') }}
                                        </button>
                                        <button
                                            class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                            @click="togglePinMessage(message)">
                                            <Icon :name="message?.pinned_at ? 'mdi:pin-off-outline' : 'mdi:pin-outline'"
                                                class="inline-block rotate-45 h-4 w-4 text-gray-400" aria-hidden="true" />
                                            {{ message?.pinned_at ? $t('messages.unpinMessage') : $t('messages.pinMessage') }}
                                        </button>
                                    </div>
                                </div>
                                <span class="chat-quick-reactions flex items-center rounded-lg border border-surface-200 bg-white px-0.5 shadow-sm">
                                    <button v-for="emoji in REACTION_EMOJIS" :key="emoji" type="button"
                                        class="h-7 w-7 rounded-md text-[15px] hover:bg-surface-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                        :aria-label="$t('messages.reactions.add', { emoji })" @click.stop="react(message, emoji)">{{ emoji }}</button>
                                </span>
                                <span v-if="continuesRun(Number(index))" class="text-[11px] text-slate-400 whitespace-nowrap">{{ clock(message?.created_at) }}</span>
                            </div>
                            <div class="text-gray-800 px-4 py-2.5 rounded-2xl rounded-bl-sm shadow-sm"
                                :class="mentionsMe(message) ? 'bg-amber-50 ring-1 ring-amber-200' : 'bg-gray-100'">
                                <!-- Attachments -->
                                <div v-if="message?.chat_message_attachments?.length > 0" class="space-y-2">
                                    <div v-for="(attachment, aIndex) in message?.chat_message_attachments"
                                        :key="aIndex">
                                        <img :src="attachment?.file_url" alt="Image"
                                            v-if="isImageFile(attachment?.file_name)"
                                            class="w-44 rounded-lg cursor-pointer hover:opacity-90"
                                            @click="openImagePreview(attachment)" />
                                        <div v-else class="flex items-center gap-2 cursor-pointer hover:opacity-80"
                                            @click="downloadFile(attachment)">
                                            <Icon name="ph:file" class="h-7 w-7 flex-shrink-0 text-gray-500"
                                                aria-hidden="true" />
                                            <span class="text-sm truncate max-w-[180px]">{{
                                                attachment?.file_name }}</span>
                                        </div>
                                    </div>
                                </div>
                                <!-- Text -->
                                <p v-if="message?.message" :class="message?.chat_message_attachments?.length > 0 && 'mt-2'" class="chat-text text-sm leading-relaxed"
                                    v-safe-html="chatMessageHtml(message?.message, mentionNames)" />
                            </div>
                            <ModulesUserMessagesReactions :reactions="message?.reactions" @react="react(message, $event)" />
                            <button v-if="message?.reply_count > 0" type="button" data-testid="chat-thread-link"
                                class="chat-thread-link mt-1 flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-semibold text-primary hover:bg-primary-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                @click="openThread(message)">
                                <Icon name="ph:chats-circle" class="h-3.5 w-3.5" aria-hidden="true" />
                                {{ $t('messages.thread.replies', message.reply_count, { count: message.reply_count }) }}
                                <span v-if="message?.last_reply_at" class="font-normal text-slate-400">· {{ $t('messages.thread.lastAt', { time: listTime(message.last_reply_at) }) }}</span>
                            </button>
                            
                        </div>
                    </div>
                </div>
            </div>

            <!-- New messages arrived while you were reading further up. -->
            <button v-if="state.newWhileAway > 0" type="button" data-testid="chat-jump-new"
                class="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-white shadow-md hover:bg-primary-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                @click="jumpToNewest">
                <Icon name="ph:arrow-down" class="h-3.5 w-3.5" aria-hidden="true" />
                {{ $t('messages.newBelow', state.newWhileAway, { count: state.newWhileAway }) }}
            </button>
            </div>

            <!-- Roadmap #501: the department or group was deleted; the chat can be read only. -->
            <div v-if="state.chat?.data?.archived_at" data-testid="chat-archived"
                class="flex-shrink-0 border-t border-gray-100 px-4 py-3 bg-gray-50 text-sm text-gray-600 flex items-center gap-2">
                <Icon name="ph:archive" class="h-4 w-4 shrink-0" aria-hidden="true" />
                {{ $t('messages.linkedChat.archived') }}
            </div>

            <!-- Message Input -->
            <div v-else class="flex-shrink-0 border-t border-gray-100 px-4 py-3 bg-white">
                <!-- Your planned messages in this chat, with a way to call them back. -->
                <details v-if="state.scheduled.length" class="mb-2 rounded-lg border border-surface-200 bg-surface-50 text-xs" data-testid="chat-scheduled">
                    <summary class="flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-slate-600">
                        <Icon name="ph:clock" class="h-3.5 w-3.5" aria-hidden="true" />
                        {{ $t('messages.schedule.waiting', state.scheduled.length, { count: state.scheduled.length }) }}
                        <span class="text-slate-400">· {{ $t('messages.schedule.nextAt', { when: scheduledWhen(state.scheduled[0].send_at) }) }}</span>
                    </summary>
                    <ul class="border-t border-surface-200">
                        <li v-for="item in state.scheduled" :key="item.uuid" class="flex items-start gap-2 px-3 py-2">
                            <span class="shrink-0 font-medium text-slate-600">{{ scheduledWhen(item.send_at) }}</span>
                            <span class="min-w-0 flex-1 truncate text-slate-700">{{ item.message }}</span>
                            <button type="button" class="shrink-0 text-red-600 hover:underline" @click="cancelScheduled(item)">{{ $t('messages.schedule.cancel') }}</button>
                        </li>
                    </ul>
                </details>
                <!-- Files wait here until you press send, so a wrong screenshot can be taken back. -->
                <ul v-if="state.pendingFiles.length" class="mb-2 flex flex-wrap gap-2" data-testid="chat-pending-files"
                    :aria-label="$t('messages.pendingFiles.label')">
                    <li v-for="(pending, pIndex) in state.pendingFiles" :key="pending.url"
                        class="chat-pending-file relative flex items-center gap-2 rounded-lg border border-surface-200 bg-surface-50 py-1.5 pl-1.5 pr-8 max-w-[240px]">
                        <img v-if="pending.isImage" :src="pending.url" alt="" class="h-10 w-10 rounded object-cover" />
                        <Icon v-else name="ph:file" class="h-8 w-8 text-slate-400 shrink-0" aria-hidden="true" />
                        <span class="truncate text-xs text-slate-700">{{ pending.file.name }}</span>
                        <button type="button" class="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full text-slate-500 hover:bg-surface-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                            :aria-label="$t('messages.pendingFiles.remove', { name: pending.file.name })" @click="removePendingFile(Number(pIndex))">
                            <Icon name="ph:x" class="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                    </li>
                </ul>
                <div class="relative flex items-end gap-2">
                    <!-- @mention: the colleagues in this chat whose name starts with what you typed. -->
                    <ul v-if="mentionMatches.length" id="chat-mention-list" role="listbox" data-testid="chat-mention-list"
                        class="absolute bottom-full left-0 mb-2 w-72 max-h-60 overflow-y-auto rounded-xl border border-surface-200 bg-white py-1 shadow-lg z-30">
                        <li v-for="(person, mIndex) in mentionMatches" :key="person.uuid" :id="`chat-mention-${mIndex}`" role="option"
                            :aria-selected="mIndex === state.mentionIndex"
                            class="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm"
                            :class="mIndex === state.mentionIndex ? 'bg-primary-50 text-primary' : 'text-slate-700 hover:bg-surface-50'"
                            @mousedown.prevent="pickMention(person)">
                            <ModulesUserMessagesAvatar :size="24" :image="person.image" :name="person.name" />
                            <span class="min-w-0 flex-1 truncate">{{ person.name }}</span>
                            <span v-if="shiftLabel(state.shiftStatus[person.uuid])" class="shrink-0 text-[11px] text-slate-500">{{ shiftLabel(state.shiftStatus[person.uuid]) }}</span>
                        </li>
                    </ul>
                    <!-- Attachment Button -->
                    <input ref="fileInput" type="file" multiple @change="handleFileChange" class="hidden" />
                    <button type="button"
                        class="w-10 h-10 rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors flex-shrink-0"
                        :disabled="state.isPageLoading" @click="triggerFileInput" :title="$t('messages.attachFile')">
                        <Icon name="ph:paperclip" class="w-5 h-5 text-gray-500" aria-hidden="true" />
                    </button>

                    <!-- Emoji Picker -->
                    <ModulesUserMessagesEmojiPicker @select="appendEmoji" />

                    <!-- Template quick-replies -->
                    <ModulesUserMessagesTemplatePicker @select="appendTemplate" />

                    <!-- Text Input -->
                    <textarea ref="messageTextarea" rows="1"
                        class="flex-1 min-h-10 max-h-40 px-4 py-2.5 bg-gray-100 rounded-md text-sm text-gray-800 placeholder-gray-400 resize-none focus:outline-none focus:ring-1 focus:ring-primary/20 border-0 leading-tight overflow-y-hidden"
                        :placeholder="$t('messages.typeAMessage')" v-model="state.message"
                        :aria-describedby="'chat-send-hint'"
                        role="combobox" :aria-expanded="mentionMatches.length > 0" aria-controls="chat-mention-list"
                        :aria-activedescendant="mentionMatches.length ? `chat-mention-${state.mentionIndex}` : undefined"
                        @keydown.enter.exact.prevent="onEnter" @keydown.tab="onTab" @keydown.up="onArrowUp" @keydown.down="onArrowDown"
                        @keydown.esc="state.mentionQuery = null" @input="updateMentionQuery" @click="updateMentionQuery" @paste="handlePaste" />

                    <!-- Send later (text only) -->
                    <ModulesUserMessagesScheduleMenu :disabled="state.isPageLoading || !state.message.trim() || state.pendingFiles.length > 0"
                        @schedule="scheduleMessage" />
                    <!-- Send Button -->
                    <button type="button"
                        class="chat-send w-10 h-10 rounded-lg bg-primary text-white hover:bg-primary-600 flex items-center justify-center transition-colors flex-shrink-0 disabled:bg-primary-50 disabled:text-primary-300 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        @click="sendMessage" :disabled="state.isPageLoading || (!state.message.trim() && state.pendingFiles.length === 0)"
                        :title="$t('messages.send')" :aria-label="$t('messages.send')">
                        <Icon name="ph:paper-plane-tilt" class="w-4 h-4" aria-hidden="true" />
                    </button>
                </div>
                <p v-show="state.message" id="chat-send-hint" class="mt-1.5 hidden md:block text-[11.5px] text-slate-400">{{ $t('messages.enterHint') }}</p>
            </div>

        </div>

        <!-- Modals -->
        <ModulesUserMessagesGroupChatModalEditName :isModalOpen="state.modal.isEditGroupNameOpen"
            :selectedChat="state.selectedChat" @close="state.modal.isEditGroupNameOpen = false"
            @refreshChatDetails="refreshChatDetails" />
        <ModulesUserMessagesGroupChatModalMembers :isModalOpen="state.modal.isManageGroupChatMembersOpen"
            :managedBy="linkedLabel"
            @close="state.modal.isManageGroupChatMembersOpen = false" @refreshChat="fetchChat" />
        <ModulesUserMessagesModalExport :isModalOpen="state.modal.isExportOpen"
            :chatUuid="String($route.params.chat_uuid || '')" :chatName="exportChatName()"
            @close="state.modal.isExportOpen = false" />
        <ModulesUserMessagesModalEditMessage :isModalOpen="state.modal.isEditChatMessageOpen"
            :selectedChat="state.selectedChat" @close="state.modal.isEditChatMessageOpen = false"
            @updateMessage="updateMessage" />
        <DialogConfirmation :isModalOpen="state.modal.isUpgradeStorageOpen && !isDesktopApp"
            :title="$t('citizens.documents.upgradeStorage')"
            :message="state.error?.message + ' ' + $t('citizens.documents.confirmation.upgradeStorageConfirmation') + '?'"
            @close="closeUpgradeStorageModal" @confirm="navigateTo(`/storage/upgrade`)" />
        <DialogConfirmation :isModalOpen="state.modal.isDeleteConfirmationOpen"
            :message="$t('messages.confirmation.deleteMessageConfirmation') + '?'"
            @close="state.modal.isDeleteConfirmationOpen = false" @confirm="deleteChatMessage" />

        <!-- Image preview - opens the attachment in-app instead of forcing a
        download, so viewing it never leaves a copy on the local disk. -->
        <div v-if="state.modal.isImagePreviewOpen"
            class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            @click.self="closeImagePreview">
            <button type="button" :title="$t('close')" @click="closeImagePreview"
                class="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                <Icon name="ph:x" class="h-5 w-5" aria-hidden="true" />
            </button>
            <div class="flex max-h-full max-w-full flex-col items-center gap-3">
                <img :src="state.previewAttachment?.file_url" :alt="state.previewAttachment?.file_name"
                    class="max-h-[85vh] max-w-full rounded-lg object-contain" />
                <div class="flex items-center gap-3">
                    <span class="text-sm text-white/80 truncate max-w-[60vw]">{{
                        state.previewAttachment?.file_name }}</span>
                    <button type="button" @click="downloadFile(state.previewAttachment)"
                        class="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white hover:bg-white/20">
                        <Icon name="ph:download-simple" class="h-3.5 w-3.5" aria-hidden="true" />
                        {{ $t('messages.actions.download') }}
                    </button>
                </div>
            </div>
        </div>

        <ModulesUserMessagesThreadPanel v-if="state.thread.parent" :parent="state.thread.parent" :replies="state.thread.replies"
            :loading="state.thread.loading" :sending="state.thread.sending" :mentions="mentionNames"
            :sender-name="threadSenderName" @close="closeThread" @send="sendThreadReply" />
    </div>
</template>

<script setup lang="ts">
import pusher from '@/services/pusher'
import { useChatDockStore, MAX_DOCKED_CHATS } from '@/store/chat-dock'
import moment from 'moment'
import { messageService } from '@/components/api/user/MessageService'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { useI18n } from 'vue-i18n'
import { linkedChatLabel } from '@/composables/linkedChat'
import { useAlert } from '@/composables/alert'
import { useContinuity } from '@/composables/useContinuity'
import { useChatCprWarning } from '@/composables/chatCprWarning'
import { useIsDesktopApp, openInNewDesktopWindow } from '@/composables/useIsDesktopApp'
import { useUserStore } from '@/store/user'
import { useCitizenFirstPage } from '@/composables/citizenFirstPage'
import { useChatDraftStore } from '@/store/chat-draft'
import { useChatUnsentStore } from '@/store/chat-unsent'
import { jumpToPinnedMessage, pinnedMessagesOf, syncPinnedAt } from '@/composables/pinnedMessages'
import { mergeIntoField } from '@/composables/codyChatDraft'
import { saveAs } from 'file-saver'
import { useChatFormat, chatMessageHtml, firstUnreadUuidOf, mentionsName } from '@/composables/chatFormat'
import type { Error } from '@/types'

const { formatDateToReadable } = useDatetimeFormatter()
const { t } = useI18n()
const { successAlert, errorAlert, warningAlert } = useAlert()
const { reportContinuity } = useContinuity()
const { confirmChatText } = useChatCprWarning()
const isDesktopApp = useIsDesktopApp()
const userStore = useUserStore() as any
const { getFirstCitizenPage } = useCitizenFirstPage()
const NuxtLink = resolveComponent('NuxtLink')
const router = useRouter()
// Reassigned (not a computed ref) on purpose - every function below reads this
// as a plain value at call time, same style as currentPage/scrollHeight below.
let chatUuid = router?.currentRoute?.value?.params?.chat_uuid as string
let channel: any = null
const scrollableChatHistory = ref<HTMLElement | null>(null)
let currentPage = 1
let scrollHeight = 0
const fileInput = ref(null) as any
const files = ref<File[]>([])
const messageTextarea = ref<HTMLTextAreaElement | null>(null)

const fetchChats = inject('fetchChats') as any
const updateChatName = inject('updateChatName') as any

const state = reactive({
    chat: [] as any,
    error: {} as Error,
    isLastPage: false,
    isChatHistoryDividerLoading: false,
    isChatHistoryLoading: false,
    isPageLoading: false,
    message: '',
    messages: [] as any,
    openMessageMenuIndex: null as number | null,
    highlightedMessageUuid: null as string | null,
    isJumpingToPin: false,
    // The first message that was unread when the chat was opened, frozen so
    // the "Nye beskeder" line does not move as more arrive.
    firstUnreadUuid: null as string | null,
    // Messages that arrived while you were scrolled up, for the "↓ N nye" button.
    newWhileAway: 0,
    // Picked, pasted or dropped files not sent yet.
    pendingFiles: [] as { file: File, url: string, isImage: boolean }[],
    // The date of the topmost message in view while scrolled back.
    stickyDate: '' as string,
    // @mention being typed (text after @), the highlighted suggestion and who was picked.
    mentionQuery: null as string | null,
    mentionIndex: 0,
    mentions: {} as Record<string, string>,
    // user uuid -> { on_shift, until, next_start } from the published schedule.
    shiftStatus: {} as Record<string, any>,
    // Your messages planned for later in this chat.
    scheduled: [] as { uuid: string, message: string, send_at: string }[],
    // The open thread (staff chats): its first message and the replies.
    thread: { parent: null as any, replies: [] as any[], loading: false, sending: false },
    modal: {
        isDeleteConfirmationOpen: false,
        isEditChatMessageOpen: false,
        isEditGroupNameOpen: false,
        isExportOpen: false,
        isManageGroupChatMembersOpen: false,
        isUpgradeStorageOpen: false,
        isImagePreviewOpen: false,
    },
    previewAttachment: null as any,
    selectedChat: {} as any,
    selectedChatIndex: '',
})

// Shown directly in-app rather than forced to disk: the images here can hold
// sensitive personal information, and a local download is unnecessary
// exposure (and a GDPR concern) when a preview is all the person needs.
function openImagePreview(attachment: any) {
    state.previewAttachment = attachment
    state.modal.isImagePreviewOpen = true
}

function closeImagePreview() {
    state.modal.isImagePreviewOpen = false
    state.previewAttachment = null
}

// A sent message is shown from the send response rather than left to the
// broadcast, which may not arrive (a file message was only visible after a
// reload); the broadcast of that same message is then skipped by uuid.
function addMessage(message: any) {
    if (!message?.uuid || state.messages.some((existing: any) => existing?.uuid === message.uuid)) return false
    // A thread reply: counted on its first message, shown in the panel when open.
    // The live broadcast carries the raw model (thread_parent.uuid), the API the resource.
    if (!message.thread_parent_uuid && message.thread_parent?.uuid) message.thread_parent_uuid = message.thread_parent.uuid
    if (message.thread_parent_uuid) {
        addThreadReply(message)
        return false
    }
    state.messages.push(message)

    return true
}

function subscribeToChat() {
    channel = pusher.subscribe('citizenone.' + chatUuid)
    channel.bind('chat-message', (response: any) => {
        const wasNearBottom = isNearBottom()
        if (!addMessage(response?.data)) return
        // Reading further up: leave the scroll alone and count it on the button instead.
        if (wasNearBottom || response?.data?.sender?.id === userStore.getUser?.id) scrollToBottom()
        else state.newWhileAway++
        notifyIfBackgrounded(response?.data)
    })
    // Roadmap #375: someone pinned or unpinned a message. The public channel
    // carries only the uuid and the new state, so the pins are fetched again
    // through the authenticated chat endpoint.
    channel.bind('chat-message-pinned', () => refreshPinnedMessages())
    // Someone reacted: fetch that one message again (the channel is public and
    // carries the uuid only).
    channel.bind('chat-message-reacted', (event: any) => refreshReactions(event?.message_uuid))
}

// Only for the chat currently open - a full "any new message anywhere"
// notification needs a per-user backend broadcast channel that doesn't
// exist yet (the inbox list has no live subscription at all today). This
// covers the common case for free: a message arrives while this thread is
// open but the app/tab isn't in front. Plain web Notification API - works
// in both a browser tab and the desktop app's renderer, no IPC needed.
function notifyIfBackgrounded(message: any) {
    if (!message || !document.hidden) return
    if (message?.sender?.id === userStore.getUser?.id) return
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return

    const notification = new Notification(senderDisplayName(message), {
        body: message?.message ?? '',
        icon: '/img/icons/asset-app.png',
    })
    notification.onclick = () => window.focus()
}

function loadChat() {
    closeThread()
    clearPendingFiles()
    state.mentions = {}
    state.mentionQuery = null
    state.shiftStatus = {}
    loadShiftStatus(chatUuid)
    state.scheduled = []
    loadScheduled(chatUuid)
    state.message = unsentStore.get(chatUuid)
    state.stickyDate = ''
    state.messages = []
    state.isLastPage = false
    state.firstUnreadUuid = null
    state.newWhileAway = 0
    state.openMessageMenuIndex = null
    currentPage = 1
    subscribeToChat()
    const uuid = chatUuid
    // The unread count is read before the chat is marked as read, so the
    // "Nye beskeder" line knows where you got to.
    Promise.all([fetchChat(), fetchChatHistory()]).then(async ([, firstPageOk]) => {
        if (uuid !== chatUuid) return
        state.firstUnreadUuid = firstUnreadUuidOf(state.messages, Number(state.chat?.data?.unread_messages ?? 0), userStore.getUser?.id)
        readChat()
        await autoFillChatHistory(firstPageOk)
        scrollToFirstUnread()
        jumpToQueryMessage()
    })
    takeCodyDraft()
    scrollHeight = scrollableChatHistory.value?.scrollHeight ?? 0

    // Ask once, on opening a chat rather than at app launch, so the OS
    // permission prompt has an obvious reason attached to it. 'default'
    // means never asked - Electron's own content is granted this by
    // default already, so this branch is mainly for the plain-browser case.
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        Notification.requestPermission()
    }
}

// A message Cody AI drafted for this conversation lands in the field, never
// sent: the user reads it and presses send. Handed over in memory by the card
// (store/chat-draft), not in the URL. Watched as well, for "Åbn i chat" pressed
// while this conversation is already open.
const chatDraftStore = useChatDraftStore()
const unsentStore = useChatUnsentStore()

function takeCodyDraft() {
    if (!chatUuid) return
    const text = chatDraftStore.takeFor({ type: 'chat', uuid: chatUuid })
    if (text === null) return

    state.message = mergeIntoField(state.message, text)
    nextTick(() => messageTextarea.value?.focus())
}

watch(() => chatDraftStore.pending, takeCodyDraft)

onMounted(loadChat)

onBeforeUnmount(() => {
    clearPendingFiles()
    if (chatUuid) pusher.unsubscribe('citizenone.' + chatUuid)
})

// Vue Router reuses this component instance when only the dynamic segment
// changes (same route record) - clicking a different conversation in the
// sidebar does NOT remount the page, so without this the pusher channel and
// every fetch/send/read call below stayed pointed at whichever chat was
// opened first, no matter which one was actually on screen.
watch(
    () => router.currentRoute.value.params.chat_uuid,
    (newUuid) => {
        if (!newUuid || newUuid === chatUuid) return
        pusher.unsubscribe('citizenone.' + chatUuid)
        chatUuid = newUuid as string
        loadChat()
    },
)

function toggleMessageMenu(index: any) {
    state.openMessageMenuIndex = state.openMessageMenuIndex === index ? null : index
}

// The message actions show on hover, on keyboard focus and while their menu is open.
function actionsClass(index: number) {
    return state.openMessageMenuIndex === index
        ? 'opacity-100'
        : 'opacity-0 pointer-events-none group-hover/msg:opacity-100 group-hover/msg:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto'
}

// --- @mentions -------------------------------------------------------------
// Colleagues in this chat (staff, not you). Citizens and relatives cannot be mentioned.
const mentionCandidates = computed(() => (state.chat?.data?.chat_members || [])
    .filter((m: any) => String(m?.user_type ?? '').endsWith('User') && m?.user_id !== userStore.getUser?.id && m?.user?.uuid)
    .map((m: any) => ({
        uuid: m.user.uuid,
        name: `${m.user.firstname ?? ''} ${m.user.lastname ?? ''}`.trim(),
        image: m.user.profile_image ?? null,
    }))
    .filter((p: any) => p.name))

const myName = computed(() => `${userStore.getUser?.firstname ?? ''} ${userStore.getUser?.lastname ?? ''}`.trim())

const mentionNames = computed(() => ({
    names: [...mentionCandidates.value.map((p: any) => p.name), myName.value],
    me: myName.value,
}))

const mentionMatches = computed(() => {
    if (state.mentionQuery === null) return []
    const q = state.mentionQuery.toLocaleLowerCase()
    return mentionCandidates.value
        .filter((p: any) => p.name.toLocaleLowerCase().split(/\s+/).some((part: string) => part.startsWith(q)) || p.name.toLocaleLowerCase().startsWith(q))
        .slice(0, 8)
})

function mentionsMe(message: any): boolean {
    return message?.sender?.id !== userStore.getUser?.id && mentionsName(message?.message, myName.value)
}

function updateMentionQuery() {
    const el = messageTextarea.value
    if (!el) return
    const before = state.message.slice(0, el.selectionStart ?? state.message.length)
    const match = before.match(/(?:^|\s)@([\p{L}\-]{0,30})$/u)
    state.mentionQuery = match ? match[1] : null
    state.mentionIndex = 0
}

function pickMention(person: { uuid: string, name: string }) {
    const el = messageTextarea.value
    const caret = el?.selectionStart ?? state.message.length
    const before = state.message.slice(0, caret).replace(/@([\p{L}\-]{0,30})$/u, `@${person.name} `)
    state.message = before + state.message.slice(caret)
    state.mentions[person.uuid] = person.name
    state.mentionQuery = null
    nextTick(() => {
        el?.focus()
        el?.setSelectionRange(before.length, before.length)
    })
}

// Picked people still named in the text, so deleting "@Lotte Vind" again drops her.
function mentionUuidsIn(text: string): string[] {
    return Object.entries(state.mentions).filter(([, name]) => mentionsName(text, name)).map(([uuid]) => uuid)
}

function onEnter() {
    if (mentionMatches.value.length) pickMention(mentionMatches.value[state.mentionIndex] ?? mentionMatches.value[0])
    else sendMessage()
}

function onTab(event: KeyboardEvent) {
    if (!mentionMatches.value.length) return
    event.preventDefault()
    pickMention(mentionMatches.value[state.mentionIndex] ?? mentionMatches.value[0])
}

function onArrowUp(event: KeyboardEvent) {
    if (mentionMatches.value.length) {
        event.preventDefault()
        state.mentionIndex = (state.mentionIndex - 1 + mentionMatches.value.length) % mentionMatches.value.length
        return
    }
    editLastOwnMessage(event)
}

function onArrowDown(event: KeyboardEvent) {
    if (!mentionMatches.value.length) return
    event.preventDefault()
    state.mentionIndex = (state.mentionIndex + 1) % mentionMatches.value.length
}

// Threads only between staff: a citizen or relative sees one flat conversation.
const canThread = computed(() => {
    const members = state.chat?.data?.chat_members || []
    return members.length > 0 && members.every((m: any) => String(m?.user_type ?? '').endsWith('User'))
})

async function openThread(message: any) {
    state.openMessageMenuIndex = null
    const parent = message?.thread_parent_uuid ? state.messages.find((m: any) => m?.uuid === message.thread_parent_uuid) : message
    if (!parent?.uuid) return
    state.thread = { parent, replies: [], loading: true, sending: false }
    try {
        const response = await messageService.fetchChatHistory({ page: 1, chat_uuid: chatUuid, thread_uuid: parent.uuid })
        // Newest first from the API; the panel reads top to bottom.
        if (state.thread.parent?.uuid === parent.uuid) state.thread.replies = [...(response?.data || [])].reverse()
    } catch (error: any) {
        errorAlert(`${t('alert.error')}!`, error?.message || t('messages.thread.failed'))
    }
    state.thread.loading = false
}

function closeThread() {
    state.thread = { parent: null, replies: [], loading: false, sending: false }
}

function addThreadReply(reply: any) {
    const parent = state.messages.find((m: any) => m?.uuid === reply.thread_parent_uuid)
    const isOpen = state.thread.parent?.uuid === reply.thread_parent_uuid
    if (isOpen && state.thread.replies.some((r: any) => r?.uuid === reply.uuid)) return
    if (parent) {
        parent.reply_count = (parent.reply_count || 0) + 1
        parent.last_reply_at = reply.created_at
    }
    if (isOpen) state.thread.replies.push(reply)
}

async function sendThreadReply(text: string) {
    const parent = state.thread.parent
    if (!parent?.uuid || !(await confirmChatText(text))) return
    state.thread.sending = true
    try {
        const response = await messageService.sendMessageViaChatUuid({ message: text, chat_uuid: chatUuid, thread_parent_uuid: parent.uuid, mentions: mentionUuidsIn(text) })
        if (response?.data) {
            addThreadReply(response.data)
            fetchChats?.()
        }
    } catch (error: any) {
        errorAlert(`${t('alert.error')}!`, error?.message || t('messages.thread.failed'))
    }
    state.thread.sending = false
}

function threadSenderName(message: any): string {
    return message?.sender?.id === userStore.getUser?.id ? t('messages.you') : senderDisplayName(message)
}

const chatDock = useChatDockStore()

function toggleDock() {
    chatDock.load(userStore.getUser?.id)
    if (chatDock.has(chatUuid)) {
        chatDock.remove(chatUuid)
        return
    }
    const full = chatDock.uuids.length >= MAX_DOCKED_CHATS
    chatDock.add(chatUuid)
    successAlert(`${t('alert.success')}!`, full ? t('messages.dock.addedReplaced') : t('messages.dock.added'))
}

async function toggleSaved(message: any) {
    state.openMessageMenuIndex = null
    if (!message?.uuid) return
    try {
        const response = message.saved ? await messageService.unsaveMessage(message.uuid) : await messageService.saveMessage(message.uuid)
        if (response?.data) {
            message.saved = !!response.data.saved
            successAlert(`${t('alert.success')}!`, message.saved ? t('messages.saved.added') : t('messages.saved.removed'))
        }
    } catch (error: any) {
        errorAlert(`${t('alert.error')}!`, error?.message || t('messages.saved.failed'))
    }
}

// Opened from "Gemte" (?message=uuid): scroll to that message, loading older pages if needed.
function jumpToQueryMessage() {
    const wanted = router.currentRoute.value.query?.message
    if (typeof wanted === 'string' && wanted) goToPinnedMessage(wanted)
}

const REACTION_EMOJIS = ['👍', '✅', '❤️', '😊', '👀']

async function react(message: any, emoji: string) {
    state.openMessageMenuIndex = null
    if (!message?.uuid) return
    try {
        const response = await messageService.reactToMessage(message.uuid, emoji)
        if (response?.data) message.reactions = response.data.reactions ?? []
    } catch (error: any) {
        errorAlert(`${t('alert.error')}!`, error?.message || t('messages.reactions.failed'))
    }
}

async function refreshReactions(messageUuid: string) {
    const loaded = state.messages.find((m: any) => m?.uuid === messageUuid)
    if (!loaded) return
    try {
        const response = await messageService.fetchChatMessage(messageUuid)
        if (response?.data && Array.isArray(response.data.reactions)) loaded.reactions = response.data.reactions
    } catch (error: any) { }
}

// Arrow up in an empty field edits your last message, as in Slack. Only text
// messages can be edited, the same rule as the menu.
function editLastOwnMessage(event: KeyboardEvent) {
    if (state.message || state.pendingFiles.length) return
    for (let i = state.messages.length - 1; i >= 0; i--) {
        const message = state.messages[i]
        if (message?.sender?.id !== userStore.getUser?.id) continue
        if (message?.chat_message_attachments?.length > 0) return
        event.preventDefault()
        editChatMessage(i, message)
        return
    }
}

// What the name card can show: contact details for colleagues only, and the
// one-to-one chat with them when there is one.
const chatList = inject('chatList', computed(() => [] as any[])) as any
function personDetails(message: any) {
    const sender = message?.sender || {}
    const isColleague = String(message?.sender_type ?? '').endsWith('User')
    if (!isColleague) return {}
    const direct = (chatList.value || []).find((chat: any) => chat?.type === 'direct'
        && (chat?.chat_members || []).some((m: any) => m?.user_id === sender.id && String(m?.user_type ?? '').endsWith('User'))
        && chat?.uuid !== chatUuid)
    return {
        email: sender.email ?? null,
        phone: sender.phone ?? null,
        online: typeof sender.is_online === 'boolean' ? sender.is_online : null,
        directChatUuid: direct?.uuid ?? null,
        shift: shiftLabel(state.shiftStatus[sender.uuid]),
        onShift: !!state.shiftStatus[sender.uuid]?.on_shift,
    }
}

// "Set af" belongs under your newest message only, not repeated down the thread.
const lastOwnIndex = computed(() => {
    for (let i = state.messages.length - 1; i >= 0; i--) {
        if (state.messages[i]?.sender?.id === userStore.getUser?.id) return i
    }
    return -1
})

async function copyMessage(message: any) {
    state.openMessageMenuIndex = null
    const holder = document.createElement('div')
    holder.innerHTML = String(message?.message ?? '').replace(/<br\s*\/?>/gi, '\n')
    try {
        await navigator.clipboard.writeText(holder.textContent ?? '')
        successAlert(`${t('alert.success')}!`, t('messages.alert.messageCopied'))
    } catch (error: any) {
        errorAlert(`${t('alert.error')}!`, t('messages.alert.copyFailed'))
    }
}

// Esc closes the picture preview or an open message menu.
function onEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape') return
    if (state.modal.isImagePreviewOpen) closeImagePreview()
    else if (state.openMessageMenuIndex !== null) state.openMessageMenuIndex = null
}

onMounted(() => window.addEventListener('keydown', onEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', onEscape))

const { clock, shiftLabel, whenAhead, listTime } = useChatFormat()

async function loadScheduled(uuid: string) {
    try {
        const response = await messageService.fetchScheduled(uuid)
        if (uuid === chatUuid && Array.isArray(response?.data)) state.scheduled = response.data
    } catch (error: any) { }
}

async function scheduleMessage(sendAt: string) {
    const text = state.message.trim()
    if (!text || !(await confirmChatText(text))) return
    try {
        const response = await messageService.scheduleMessage({ chat_uuid: chatUuid, message: text, send_at: sendAt, mentions: mentionUuidsIn(text) })
        if (response?.data) {
            state.scheduled = [...state.scheduled, response.data].sort((a, b) => a.send_at.localeCompare(b.send_at))
            state.message = ''
            state.mentions = {}
            successAlert(`${t('alert.success')}!`, t('messages.schedule.planned', { when: scheduledWhen(response.data.send_at) }))
        }
    } catch (error: any) {
        errorAlert(`${t('alert.error')}!`, error?.message || t('messages.schedule.failed'))
    }
}

async function cancelScheduled(item: { uuid: string, message: string }) {
    try {
        await messageService.cancelScheduled(item.uuid)
        state.scheduled = state.scheduled.filter((s) => s.uuid !== item.uuid)
        // Back in the field, so it can be changed and sent or planned again.
        if (!state.message.trim()) state.message = item.message
    } catch (error: any) {
        errorAlert(`${t('alert.error')}!`, error?.message || t('messages.schedule.failed'))
    }
}

function scheduledWhen(iso: string): string {
    return whenAhead(iso)
}

async function loadShiftStatus(uuid: string) {
    try {
        const response = await messageService.fetchShiftStatus(uuid)
        if (uuid !== chatUuid || !Array.isArray(response?.data)) return
        state.shiftStatus = Object.fromEntries(response.data.map((row: any) => [row.user_uuid, row]))
    } catch (error: any) { }
}

const headerPerson = computed(() => {
    const others = excludeCurrentUserFromChatMembers(state.chat?.data?.chat_members || [])
    const member = others[0]
    return member && String(member?.user_type ?? '').endsWith('User') ? member.user : null
})
const headerShiftOn = computed(() => !!state.shiftStatus[headerPerson.value?.uuid]?.on_shift)
const headerShift = computed(() => shiftLabel(state.shiftStatus[headerPerson.value?.uuid]))

/**
 * Messages one person writes in a row (same day, under five minutes apart)
 * share one name and time, as in any chat app, rather than repeating them.
 */
function continuesRun(index: number): boolean {
    if (index === 0 || shouldShowDateDivider(index)) return false
    const current = state.messages[index]
    const previous = state.messages[index - 1]
    if (!current || !previous) return false
    const sameSender = (current?.sender?.id ?? current?.sender_id) === (previous?.sender?.id ?? previous?.sender_id)
        && current?.sender_type === previous?.sender_type
    const minutes = (new Date(current?.created_at).getTime() - new Date(previous?.created_at).getTime()) / 60000
    return sameSender && minutes >= 0 && minutes < 5
}

function getMessageDateLabel(datetime: string): string {
    const date = moment(datetime).startOf('day')
    const today = moment().startOf('day')
    const yesterday = moment().subtract(1, 'days').startOf('day')
    if (date.isSame(today)) return t('messages.today')
    if (date.isSame(yesterday)) return t('messages.yesterday')
    return formatDateToReadable(datetime)
}

function shouldShowDateDivider(index: any): boolean {
    const idx = Number(index)
    if (idx === 0) return true
    const currentDate = moment(state.messages[idx]?.created_at).format('YYYY-MM-DD')
    const prevDate = moment(state.messages[idx - 1]?.created_at).format('YYYY-MM-DD')
    return currentDate !== prevDate
}

function getChatHeaderName(): string {
    const members = excludeCurrentUserFromChatMembers(state.chat?.data?.chat_members || [])
    if (members.length > 0) {
        return memberDisplayName(members[0])
    }
    const self = chatToSelf(state.chat?.data?.chat_members || [])
    return self[0] ? memberDisplayName(self[0]) : ''
}

// Used only for the exported file's fallback name.
function exportChatName(): string {
    return state.chat?.data?.type === 'group'
        ? (state.chat?.data?.name || chatGroupMembers(state.chat?.data))
        : getChatHeaderName()
}

function getChatHeaderAvatar(): string {
    const members = excludeCurrentUserFromChatMembers(state.chat?.data?.chat_members || [])
    if (members.length > 0) return memberAvatar(members[0])
    const self = chatToSelf(state.chat?.data?.chat_members || [])
    return self[0] ? memberAvatar(self[0]) : '/img/avatars/user.svg'
}

function memberDisplayName(member: any) {
    if (!member) return ''
    const user = member.user || {}
    const userType = member.user_type || ''

    if (userType.includes('CaseworkerLicenseConfig') || userType.toLowerCase().includes('caseworker')) {
        return user.name || `${user.firstname ?? ''} ${user.lastname ?? ''}`.trim()
    }

    return `${user.firstname ?? ''} ${user.lastname ?? ''}`.trim() || user.name || ''
}

function memberAvatar(member: any) {
    if (!member) return '/img/avatars/user.svg'
    const user = member.user || {}
    const userType = member.user_type || ''
    if (userType.includes('CaseworkerLicenseConfig') || userType.toLowerCase().includes('caseworker')) {
        return user.profile_image ?? user.logo ?? '/img/avatars/user.svg'
    }
    return user.profile_image ?? '/img/avatars/user.svg'
}

// The one citizen in this chat: the patient in a direct chat or in the shared
// patient inbox thread. Matched on user_type, as ids are per table and a
// citizen can share one with the signed-in employee.
// Roadmap #501: a chat whose members follow a department or an employee group.
const linkedLabel = computed(() => linkedChatLabel(state.chat?.data, t))

const chatCitizen = computed(() => {
    const citizens = (state.chat?.data?.chat_members || [])
        .filter((m: any) => m?.user_type === 'App\\Models\\Citizen' && m?.user?.uuid)
    return citizens.length === 1 ? citizens[0] : null
})

// Journals first, else the first citizen tab they have; none at all, no link.
const chatCitizenLink = computed(() => {
    if (!chatCitizen.value) return null
    const page = getFirstCitizenPage(chatCitizen.value.user.uuid)
    return page === '/citizens' ? null : page
})

const chatCitizenLinkLabel = computed(() => {
    const name = memberDisplayName(chatCitizen.value)
    return chatCitizenLink.value?.endsWith('/journals')
        ? t('messages.openCitizenJournal', { name })
        : t('messages.openCitizenProfile', { name })
})

function appendEmoji(emoji: string) {
    state.message = (state.message ?? '') + emoji
}

function appendTemplate(body: string) {
    const current = state.message ?? ''
    state.message = current && current.trim() ? `${current}\n${body}` : body
}

const MESSAGE_INPUT_MAX_HEIGHT = 160 // px, roughly 6 lines before scrolling kicks in

async function autoResizeMessageInput() {
    await nextTick()
    const el = messageTextarea.value
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, MESSAGE_INPUT_MAX_HEIGHT)}px`
    el.style.overflowY = el.scrollHeight > MESSAGE_INPUT_MAX_HEIGHT ? 'auto' : 'hidden'
}

const SENDER_COLORS = [
    'text-rose-600', 'text-amber-600', 'text-emerald-600', 'text-sky-600',
    'text-violet-600', 'text-fuchsia-600', 'text-teal-600', 'text-indigo-600',
]

function senderColor(message: any) {
    const key = String(message?.sender?.id ?? message?.sender_id ?? senderDisplayName(message) ?? '')
    let hash = 0
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0
    return SENDER_COLORS[hash % SENDER_COLORS.length]
}

watch(() => state.message, (value: string) => {
    unsentStore.set(chatUuid, value)
    const replaced = replaceEmojiShortcodes(value)
    if (replaced !== value) {
        state.message = replaced
    }
    autoResizeMessageInput()
})

function senderDisplayName(message: any) {
    if (!message) return ''
    const sender = message.sender || {}
    const senderType = message.sender_type || ''
    if (senderType.includes('CaseworkerLicenseConfig') || senderType.toLowerCase().includes('caseworker')) {
        return sender.name || `${sender.firstname ?? ''} ${sender.lastname ?? ''}`.trim()
    }
    return `${sender.firstname ?? ''} ${sender.lastname ?? ''}`.trim() || sender.name || ''
}

function senderAvatar(message: any) {
    if (!message) return '/img/avatars/user.svg'
    const sender = message.sender || {}
    const senderType = message.sender_type || ''
    if (senderType.includes('CaseworkerLicenseConfig') || senderType.toLowerCase().includes('caseworker')) {
        return sender.profile_image ?? sender.logo ?? '/img/avatars/user.svg'
    }
    return sender.profile_image ?? '/img/avatars/user.svg'
}

function closeUpgradeStorageModal() {
    state.modal.isUpgradeStorageOpen = false
    state.error = {}
}

function refreshChatDetails(chatDetails: any) {
    fetchChat()
    updateChatName?.(chatUuid, chatDetails?.name)
}

async function fetchChat() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await messageService.fetchChat(chatUuid)
        if (response) {
            state.chat = response
            reportContinuity('chat', chatUuid, getChatHeaderName() || state.chat?.data?.name || '')
        }
    } catch (error: any) {
        state.error = { message: error.message }
    }
    state.isPageLoading = false
}

// The pins again, quietly (no loading overlay): after a pin or unpin here, or a
// live event from someone else. Ignored when the chat was switched meanwhile.
async function refreshPinnedMessages() {
    const uuid = chatUuid
    try {
        const response = await messageService.fetchChat(uuid)
        if (!response?.data || uuid !== chatUuid) return
        state.chat = response
        // An older backend sends no pinned_messages: leave the bubbles alone.
        if (Array.isArray(response.data.pinned_messages)) {
            syncPinnedAt(state.messages, pinnedMessagesOf(response))
        }
    } catch (error: any) { }
}

async function togglePinMessage(message: any, unpinOnly = false) {
    state.openMessageMenuIndex = null
    if (!message?.uuid) return
    const pinning = !unpinOnly && !message.pinned_at
    try {
        const response = pinning
            ? await messageService.pinChatMessage(message.uuid)
            : await messageService.unpinChatMessage(message.uuid)
        if (response?.data) {
            const loaded = state.messages.find((existing: any) => existing?.uuid === message.uuid)
            if (loaded) loaded.pinned_at = response.data.pinned_at ?? null
            successAlert(`${t('alert.success')}!`, pinning ? t('messages.alert.messagePinned') : t('messages.alert.messageUnpinned'))
            refreshPinnedMessages()
        }
    } catch (error: any) {
        // 422: the chat already has its maximum of pinned messages.
        errorAlert(`${t('alert.error')}!`, error?.message || t('messages.alert.pinLimitReached'))
    }
}

// "Go to message" in the pinned banner: loads older pages until the message is
// in the list, scrolls to it and highlights it for a moment.
async function goToPinnedMessage(uuid: string) {
    if (state.isJumpingToPin) return
    state.isJumpingToPin = true
    const found = await jumpToPinnedMessage(uuid, {
        container: () => scrollableChatHistory.value,
        hasMessage: (wanted) => state.messages.some((message: any) => message?.uuid === wanted),
        isLastPage: () => state.isLastPage,
        loadOlder: async () => {
            currentPage++
            return fetchChatHistory()
        },
        settle: () => nextTick(),
    })
    state.isJumpingToPin = false

    if (!found) {
        warningAlert(`${t('alert.warning')}!`, t('messages.pinnedMessageNotFound'))
        return
    }

    state.highlightedMessageUuid = uuid
    setTimeout(() => {
        if (state.highlightedMessageUuid === uuid) state.highlightedMessageUuid = null
    }, 2000)
}

async function fetchChatHistory(): Promise<boolean> {
    state.error = {}
    state.isChatHistoryLoading = true
    let ok = true
    try {
        const params = { page: currentPage, chat_uuid: chatUuid }
        const response = await messageService.fetchChatHistory(params)
        if (response.data) {
            response?.data?.forEach((chat: any) => state.messages.unshift(chat))
            if (response.links.next === null) state.isLastPage = true
        }
    } catch (error: any) {
        state.error = { message: error.message }
        ok = false
    }
    state.isChatHistoryLoading = false
    return ok
}

async function autoFillChatHistory(firstPageOk = true) {
    await nextTick()
    // A failed page (e.g. 404 for someone outside the chat) never sets isLastPage,
    // so without these checks the loop asked for page 2, 3, 4 ... forever.
    if (!firstPageOk) return
    while (!state.isLastPage && scrollableChatHistory.value) {
        const el = scrollableChatHistory.value
        if (el.scrollHeight > el.clientHeight) break
        currentPage++
        if (!(await fetchChatHistory())) break
        await nextTick()
    }
    scrollToBottom()
}

function editGroupChatName() {
    state.selectedChat = state.chat?.data
    state.modal.isEditGroupNameOpen = true
}

async function readChat() {
    state.error = {}
    state.isChatHistoryDividerLoading = true
    try {
        const params = { chat_uuid: chatUuid }
        await messageService.readChat(params)
    } catch (error: any) {
        state.error = { message: error.message }
    }
    state.isChatHistoryDividerLoading = false
}

async function sendMessage() {
    if (state.pendingFiles.length > 0) {
        if (state.message.trim() && !(await confirmChatText(state.message))) return
        await uploadFiles(state.pendingFiles.map((pending) => pending.file), state.message.trim())
        return
    }
    if (state.message.trim() !== '') {
        if (!(await confirmChatText(state.message))) return
        state.isChatHistoryDividerLoading = true
        try {
            const params = { message: state.message, chat_uuid: chatUuid, mentions: mentionUuidsIn(state.message) }
            const response = await messageService.sendMessageViaChatUuid(params)
            if (response) {
                addMessage(response?.data)
                fetchChats?.()
                scrollToBottom()
                state.message = ''
                state.mentions = {}
            }
        } catch (error: any) {
            state.error = error
        }
        state.isChatHistoryDividerLoading = false
    }
}

function scrollToBottom() {
    nextTick(() => {
        if (scrollableChatHistory.value) {
            scrollableChatHistory.value.scrollTop = scrollableChatHistory.value.scrollHeight
        }
    })
}

function isNearBottom(): boolean {
    const el = scrollableChatHistory.value
    if (!el) return true
    return el.scrollHeight - el.scrollTop - el.clientHeight < 120
}

function updateStickyDate() {
    const el = scrollableChatHistory.value
    if (!el || el.scrollTop < 40) { state.stickyDate = ''; return }
    const top = el.getBoundingClientRect().top
    const rows = el.querySelectorAll('[data-uuid]')
    for (const row of Array.from(rows)) {
        if ((row as HTMLElement).getBoundingClientRect().bottom > top + 8) {
            const message = state.messages.find((m: any) => m?.uuid === (row as HTMLElement).dataset.uuid)
            state.stickyDate = message ? getMessageDateLabel(message.created_at) : ''
            return
        }
    }
}

function jumpToNewest() {
    state.newWhileAway = 0
    scrollToBottom()
}

// Opens at the "Nye beskeder" line when it is further up than one screen.
function scrollToFirstUnread() {
    nextTick(() => {
        const el = scrollableChatHistory.value
        const divider = el?.querySelector('.chat-new-divider') as HTMLElement | null
        if (!el || !divider) return
        if (el.scrollHeight - divider.offsetTop > el.clientHeight) el.scrollTop = Math.max(0, divider.offsetTop - 16)
    })
}

function handleScroll() {
    // "Go to message" is already loading older pages; a second loader would
    // fetch pages out of order.
    if (state.isJumpingToPin) return
    if (state.newWhileAway > 0 && isNearBottom()) state.newWhileAway = 0
    updateStickyDate()
    if (scrollableChatHistory.value) {
        if (scrollableChatHistory.value.scrollTop === 0 && !state.isLastPage) {
            const previousScrollHeight = scrollableChatHistory.value.scrollHeight
            const currentScrollTop = scrollableChatHistory.value.scrollTop
            currentPage++
            fetchChatHistory().then(() => {
                if (scrollableChatHistory.value) {
                    const newScrollHeight = scrollableChatHistory.value.scrollHeight
                    scrollableChatHistory.value.scrollTop = (newScrollHeight - previousScrollHeight) + currentScrollTop
                }
            })
        }
    }
}

const triggerFileInput = () => fileInput.value?.click()

const handleFileChange = (event: any) => {
    addPendingFiles(event.target.files)
    if (fileInput.value) fileInput.value.value = ''
}

function addPendingFiles(list: FileList | File[]) {
    for (const file of Array.from(list ?? [])) {
        const isImage = /^image\//.test(file.type) || isImageFile(file.name)
        state.pendingFiles.push({ file, url: URL.createObjectURL(file), isImage })
    }
    nextTick(() => messageTextarea.value?.focus())
}

function removePendingFile(index: number) {
    const [removed] = state.pendingFiles.splice(index, 1)
    if (removed) URL.revokeObjectURL(removed.url)
}

function clearPendingFiles() {
    state.pendingFiles.forEach((pending) => URL.revokeObjectURL(pending.url))
    state.pendingFiles = []
}

// A screenshot pasted with Cmd+V / Ctrl+V is sent as a file, like the paperclip.
// Pasted text is left to the field as usual.
function handlePaste(event: ClipboardEvent) {
    const pasted = Array.from(event.clipboardData?.files ?? [])
    if (pasted.length === 0) return
    event.preventDefault()
    addPendingFiles(pasted)
}

const isDraggingFile = ref(false)

async function handleFileDrop(event: DragEvent) {
    isDraggingFile.value = false
    const droppedFiles = event.dataTransfer?.files
    if (droppedFiles && droppedFiles.length > 0) addPendingFiles(droppedFiles)
}

const uploadFiles = async (files: any, message = '') => {
    state.isChatHistoryDividerLoading = true
    if (files.length > 0) {
        try {
            const params = new FormData()
            params.append('chat_uuid', chatUuid as any)
            if (message) params.append('message', message)
            if (message) mentionUuidsIn(message).forEach((uuid) => params.append('mentions[]', uuid))
            for (let i = 0; i < files.length; i++) {
                params.append('file[]', files[i])
            }
            const response = await messageService.sendMessageViaChatUuid(params)
            if (response) {
                addMessage(response?.data)
                fetchChats?.()
                scrollToBottom()
                clearPendingFiles()
                if (message) state.message = ''
            }
        } catch (error: any) {
            state.error = error
            if (
                error?.message === 'You do not have enough storage space to upload new files.' ||
                error?.message === 'Du har ikke nok lagerplads til at uploade nye filer.'
            ) {
                state.modal.isUpgradeStorageOpen = true
            }
        }
    }
    state.isChatHistoryDividerLoading = false
}

function isImageFile(filename: string) {
    return /\.(jpg|jpeg|png|gif|bmp|svg|webp)$/i.test(filename)
}

async function downloadFile(attachment: any) {
    state.error = {}
    state.isChatHistoryDividerLoading = true
    try {
        const response = await messageService.downloadAttachment(attachment?.uuid)
        if (response) saveAs(response, attachment?.file_name)
    } catch (error: any) {
        state.error = error
    }
    state.isChatHistoryDividerLoading = false
}

function chatToSelf(chatMembers: any) {
    return chatMembers.filter((m: any) => m.user_id === userStore.getUser?.id)
}

// The colleague in a one-to-one chat with a member of staff (not a citizen).
const meetingColleagueUuid = computed(() => {
    const others = excludeCurrentUserFromChatMembers(state.chat?.data?.chat_members || [])
    const member = others.length === 1 ? others[0] : null
    return member && !String(member.user_type ?? '').includes('Citizen') ? member.user?.uuid : null
})

function excludeCurrentUserFromChatMembers(chatMembers: any) {
    return chatMembers.filter((m: any) => m.user_id !== userStore.getUser?.id)
}

function chatGroupMembers(chat: any) {
    const members = excludeCurrentUserFromChatMembers(chat?.chat_members || [])
        .map((m: any) => `${m?.user?.firstname} ${m?.user?.lastname ?? ''}`)
    if (members.length === 0) return ''
    if (members.length <= 3) return members.join(', ')
    const remaining = members.length - 1
    return `${members[0]}, ${members[1]}, ${t('messages.and')?.toLowerCase()} ${remaining} ${t('messages.more')?.toLowerCase()}`
}

function editChatMessage(index: any, message: any) {
    state.selectedChatIndex = index
    state.selectedChat = message
    state.modal.isEditChatMessageOpen = true
}

function updateMessage(message: any) {
    state.messages[state.selectedChatIndex].message = message
}

function deleteChatConfirmation(index: any, message: any) {
    state.selectedChatIndex = index
    state.selectedChat = message
    state.modal.isDeleteConfirmationOpen = true
}

async function deleteChatMessage() {
    state.error = {}
    state.isChatHistoryDividerLoading = true
    try {
        const chatIndex = state.selectedChatIndex as any
        const uuid = state.selectedChat?.uuid
        const response = await messageService.deleteChatMessage(uuid)
        if (response?.message === 'Success.' || response?.message === 'Succes.') {
            successAlert(`${t('alert.success')}!`, `${t('messages.alert.messageSuccessfullyDeleted')}.`)
            if (chatIndex !== undefined && chatIndex !== -1) {
                state.messages.splice(chatIndex, 1)
            }
            // A deleted message takes its pin with it.
            if (state.selectedChat?.pinned_at) refreshPinnedMessages()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isChatHistoryDividerLoading = false
}
</script>

<style scoped>
@keyframes blink {
    0% {
        opacity: 0;
    }

    33% {
        opacity: 1;
    }

    66% {
        opacity: 0;
    }

    100% {
        opacity: 0;
    }
}

.dot1 {
    animation: blink 1.4s infinite both;
}

.dot2 {
    animation: blink 1.4s infinite both;
    animation-delay: 0.2s;
}

.dot3 {
    animation: blink 1.4s infinite both;
    animation-delay: 0.4s;
}

.dot4 {
    animation: blink 1.4s infinite both;
    animation-delay: 0.6s;
}

.dot5 {
    animation: blink 1.4s infinite both;
    animation-delay: 0.8s;
}
</style>
