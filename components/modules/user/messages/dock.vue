<template>
    <!-- Chats kept open at the bottom of every page. Not on the chat pages (the chat is
         right there) and not on phones (the app is used there). -->
    <div v-if="visible" class="pointer-events-none fixed bottom-0 right-6 z-40 hidden items-end gap-3 md:flex"
        role="region" :aria-label="$t('messages.dock.region')" data-testid="chat-dock">
        <ModulesUserMessagesDockChat v-for="uuid in dock.uuids" :key="uuid" :chat-uuid="uuid"
            :open="dock.openUuid === uuid" @toggle="dock.toggleOpen(uuid)" @remove="dock.remove(uuid)" />
    </div>
</template>

<script setup lang="ts">
import { useChatDockStore } from '@/store/chat-dock'
import { useUserStore } from '@/store/user'

const dock = useChatDockStore()
const userStore = useUserStore()
const route = useRoute()

watch(() => userStore.getUser?.id, (id) => { if (id) dock.load(id) }, { immediate: true })

const visible = computed(() => !!userStore.getUser?.id && dock.uuids.length > 0 && !route.path.startsWith('/messages'))

function onClickOutside(event: MouseEvent) {
    if (!dock.openUuid) return
    const target = event.target as HTMLElement | null
    if (target && !target.closest('[data-testid="chat-dock"]')) dock.close()
}

onMounted(() => document.addEventListener('mousedown', onClickOutside))
onBeforeUnmount(() => document.removeEventListener('mousedown', onClickOutside))
</script>
