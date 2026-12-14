<template>
    <section class="relative grow flex flex-col min-h-0 bg-surface-50" :aria-label="props.title"
        @keydown.esc.stop="emit('close')">
        <!-- No title bar: the pane is obviously a new mail. The heading stays for screen readers. -->
        <h1 class="sr-only">{{ props.title }}</h1>
        <button type="button" @click="emit('close')" :aria-label="$t('close')"
            class="absolute right-4 top-4 z-[3] flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-surface-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
            <Icon name="ph:x" class="h-5 w-5" aria-hidden="true" />
        </button>
        <div class="grow overflow-y-auto pl-8 pr-14 pt-5">
            <slot name="modal-body" />
        </div>
    </section>
</template>

<script setup lang="ts">
// Same slot and close event as <Modal>, so the compose form fits either.
const props = defineProps({
    title: { type: String, default: '' },
    show: { type: Boolean, default: true },
})
const emit = defineEmits(['close'])
</script>
