<template>
    <!-- Recorded elsewhere when the note is saved, so it is in sight until then and can be taken off again. -->
    <div v-if="props.items.length > 0" class="rounded-lg border border-gray-200 bg-slate-50 px-3 py-2 text-sm text-gray-700">
        <p :class="props.isWarning ? 'text-amber-700' : ''">{{ props.text }}</p>
        <div class="mt-1.5 flex flex-wrap gap-2">
            <span v-for="(item, index) in props.items" :key="index"
                class="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium ring-1 ring-gray-200">
                <Icon :name="props.icon" class="size-3.5" aria-hidden="true" />
                {{ item }}
                <button type="button" :aria-label="`${props.removeLabel}: ${item}`" class="text-gray-400 hover:text-gray-700"
                    @click="emit('remove', index)">
                    <Icon name="ph:x" class="size-3.5" aria-hidden="true" />
                </button>
            </span>
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    items: string[]
    text: string
    icon: string
    removeLabel: string
    isWarning?: boolean
}>()

const emit = defineEmits<{ (event: 'remove', index: number): void }>()
</script>
