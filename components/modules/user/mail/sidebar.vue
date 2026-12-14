<template>
    <!-- A labelled folder column, as in any mail client. It was a 76px strip of
         stacked icon-over-label buttons: "Indbakke" did not fit and was clipped
         to "ndbakke", and the active marker sat on top of the first letter. -->
    <nav :aria-label="$t('sidebar.mail')"
        class="w-52 shrink-0 flex flex-col gap-1 p-3 border-r border-surface-200 bg-white mail-pane-height">
        <button type="button" @click="compose.open()"
            class="mb-3 inline-flex h-10 w-full items-center justify-center gap-x-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2">
            <Icon name="ph:pencil-simple" class="h-4 w-4" aria-hidden="true" />
            {{ $t('mail.compose') }}
        </button>

        <NuxtLink v-for="folder in folders" :key="folder.route" :to="folder.href"
            @click="compose.close()"
            @dragover="onDragOver($event, folder)" @dragleave="dropTarget = null" @drop.prevent="onDrop(folder)"
            :data-drop="folder.drop"
            :aria-current="$route.name === folder.route ? 'page' : undefined"
            class="flex h-10 items-center gap-x-3 rounded-lg px-3 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            :class="[$route.name === folder.route
                ? 'bg-primary-50 text-primary font-semibold'
                : 'text-slate-600 font-medium hover:bg-surface-50 hover:text-slate-900',
                canDrop(folder) && 'ring-1 ring-dashed ring-primary-200',
                dropTarget === folder.drop && canDrop(folder) && '!bg-primary-50 !ring-2 !ring-primary']"
            :title="canDrop(folder) ? $t('mail.folders.dropHere') : undefined">
            <Icon :name="folder.icon" class="h-5 w-5 shrink-0" aria-hidden="true" />
            <span class="truncate">{{ $t(folder.label) }}</span>
            <span v-if="folder.unread > 0"
                class="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold tabular-nums text-white">
                {{ folder.unread > 99 ? '99+' : folder.unread }}
            </span>
            <span v-else-if="folder.count" class="ml-auto text-xs font-semibold tabular-nums text-slate-400">
                {{ folder.count }}
            </span>
        </NuxtLink>

        <div class="mt-auto border-t border-surface-200 pt-2" v-if="$slots.footer">
            <slot name="footer" />
        </div>
    </nav>
</template>

<script setup lang="ts">
import { useMailDrag } from '@/composables/useMailDrag'
import { useUserStore } from '@/store/user'
import { mailDraftService } from '@/components/api/user/MailDraftService'
import { useMailCompose } from '@/composables/useMailCompose'

const compose = useMailCompose()

const props = defineProps({
    unreadMessage: {
        type: Number,
        required: true,
    },
    unreadSecuredMessage: {
        type: Number,
        required: true,
    },
})

const userStore = useUserStore() as any

/** Mails dragged from the list land on Indbakke, Arkiv or Papirkurv. */
const mailDrag = useMailDrag()
const dropTarget = ref<string | null>(null)
function canDrop(folder: any) {
    return !!mailDrag.state.value && !!folder.drop && folder.drop !== mailDrag.state.value.from
}
function onDragOver(ev: DragEvent, folder: any) {
    if (!canDrop(folder)) return
    ev.preventDefault()
    if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move'
    dropTarget.value = folder.drop
}
function onDrop(folder: any) {
    dropTarget.value = null
    if (canDrop(folder)) mailDrag.drop(folder.drop)
}

const folders = computed<any[]>(() => [
    { route: 'mail-inbox', href: '/mail/inbox', icon: 'ph:tray', label: 'mail.inbox', unread: props.unreadMessage ?? 0, drop: 'inbox' },
    ...(userStore.getUser?.is_secure_mail_active
        ? [{ route: 'mail-secured-mail', href: '/mail/secured-mail', icon: 'ph:lock-key', label: 'mail.secured.securedMail', unread: props.unreadSecuredMessage ?? 0 }]
        : []),
    { route: 'mail-sent', href: '/mail/sent', icon: 'ph:paper-plane-tilt', label: 'mail.sent', unread: 0 },
    { route: 'mail-drafts', href: '/mail/drafts', icon: 'ph:file-dashed', label: 'mail.drafts.folder', unread: 0, count: draftCount.value },
    { route: 'mail-archive', href: '/mail/archive', icon: 'ph:archive', label: 'mail.folders.archive', unread: 0, drop: 'archive' },
    { route: 'mail-trash', href: '/mail/trash', icon: 'ph:trash', label: 'mail.folders.trash', unread: 0, drop: 'trash' },
])

// Drafts are a count, not unread mail, so they get a quiet grey number.
const draftCount = ref(0)
async function refreshDraftCount() {
    try {
        const response = await mailDraftService.getDrafts()
        draftCount.value = Array.isArray(response?.data) ? response.data.length : 0
    } catch {
        draftCount.value = 0
    }
}
onMounted(() => {
    refreshDraftCount()
    window.addEventListener('mail-drafts-changed', refreshDraftCount)
})
onBeforeUnmount(() => window.removeEventListener('mail-drafts-changed', refreshDraftCount))

const state = reactive({
    modal: {
        isSendEmailOpen: false,
    },
})
const emit = defineEmits(['refreshSentEmails'])
</script>
