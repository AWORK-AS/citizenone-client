<template>
    <!-- "Send e-mail" in place of the open mail, so the inbox stays in view. -->
    <ModulesUserMailModalSendEmail inline :isModalOpen="true" :key="compose.state.value.session"
        :draft="compose.state.value.draft" @close="compose.close()" @refreshSentEmails="emit('refreshSentEmails')" />
</template>

<script setup lang="ts">
import { useMailCompose } from '@/composables/useMailCompose'

const emit = defineEmits(['refreshSentEmails'])
const compose = useMailCompose()

// Going to another page or folder closes it, so the folder is shown at once.
// What was written is kept as a draft when the form unmounts.
onBeforeRouteLeave(() => { compose.close() })
</script>
