<template>
    <section class="grow flex flex-col min-h-0 bg-white" :aria-label="props.title">
        <header class="flex items-center gap-3 border-b border-surface-200 px-8 pt-6 pb-4">
            <h1 class="grow text-[22px] leading-tight font-semibold tracking-[-0.01em] text-slate-900">{{ props.title }}</h1>
            <button type="button" @click="emit('close')" :aria-label="$t('close')"
                class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-surface-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                <Icon name="ph:x" class="h-5 w-5" aria-hidden="true" />
            </button>
        </header>
        <div class="grow overflow-y-auto px-8 pt-5">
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
