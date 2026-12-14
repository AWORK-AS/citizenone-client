<template>
    <!-- "Ny samtale" in the chat's right side, beside the list, instead of a popup. -->
    <ModulesUserMessagesModalNewChat inline :isModalOpen="true" @close="router.push('/messages')"
        @chatCreated="fetchChats?.()" />
</template>

<script setup lang="ts">
const fetchChats = inject('fetchChats') as any
const router = useRouter()
</script>
