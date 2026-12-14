<template>
    <ul v-if="props.reactions?.length" class="chat-reactions mt-1 flex flex-wrap gap-1" :class="props.alignEnd ? 'justify-end' : ''">
        <li v-for="reaction in props.reactions" :key="reaction.emoji">
            <button type="button"
                class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                :class="reaction.mine ? 'border-primary-200 bg-primary-50 text-primary' : 'border-surface-200 bg-white text-slate-600 hover:border-primary-200'"
                :aria-pressed="reaction.mine" :title="reaction.names?.join(', ')"
                :aria-label="$t('messages.reactions.chip', { emoji: reaction.emoji, count: reaction.count, names: reaction.names?.join(', ') })"
                @click="emit('react', reaction.emoji)">
                <span aria-hidden="true">{{ reaction.emoji }}</span>
                <span class="font-semibold" aria-hidden="true">{{ reaction.count }}</span>
            </button>
        </li>
    </ul>
</template>

<script setup lang="ts">
/** The reactions under a message: tap one to add yours or take it back. */
const props = defineProps({
    reactions: { type: Array as PropType<{ emoji: string, count: number, mine: boolean, names: string[] }[]>, default: () => [] },
    alignEnd: { type: Boolean, default: false },
})
const emit = defineEmits<{ (e: 'react', emoji: string): void }>()
</script>
