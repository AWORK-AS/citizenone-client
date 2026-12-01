<template>
    <!-- Marks a criterion as a must: a consultant who does not meet it is left
         out instead of shown as a partial match (Memox AW-2026-11146). -->
    <button type="button" :aria-pressed="active" :title="$t('consultantMatch.required.hint')"
        class="inline-flex items-center gap-1 rounded-full border px-2 py-[2px] text-[11px] font-semibold transition-colors"
        :class="active
            ? 'border-secondary bg-secondary text-white'
            : 'border-surface-200 bg-white text-slate-500 hover:bg-surface-50'"
        @click="emit('toggle', criterion)">
        <Icon :name="active ? 'ph:lock-simple-fill' : 'ph:lock-simple-open'" class="size-3" />
        {{ $t('consultantMatch.required.label') }}
    </button>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'

const props = defineProps({
    criterion: {
        type: String,
        required: true,
    },
    required: {
        type: Array as PropType<string[]>,
        default: () => [],
    },
})
const emit = defineEmits<{ toggle: [criterion: string] }>()

const active = computed(() => props.required.includes(props.criterion))
</script>
