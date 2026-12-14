<template>
    <span class="relative inline-flex shrink-0" :style="{ width: `${props.size}px`, height: `${props.size}px` }">
        <img v-if="photo" :src="photo" alt="" class="h-full w-full rounded-full object-cover" />
        <span v-else aria-hidden="true"
            class="flex h-full w-full items-center justify-center rounded-full font-semibold"
            :class="props.group ? 'bg-surface-100 text-slate-600' : 'bg-primary-50 text-primary'"
            :style="{ fontSize: `${Math.round(props.size * 0.36)}px` }">
            <Icon v-if="props.group && !props.name" name="ph:users-three" class="h-1/2 w-1/2" />
            <template v-else>{{ initialsOf(props.name) }}</template>
        </span>
        <span v-if="props.online !== null"
            class="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white"
            :class="props.online ? 'bg-green-500' : 'bg-gray-300'" />
    </span>
</template>

<script setup lang="ts">
import { initialsOf } from '@/composables/chatFormat'

/**
 * A person or a group in Chat. Initials stand in for a missing photo, so the
 * list is not a column of identical grey silhouettes.
 */
const props = defineProps({
    image: { type: String as PropType<string | null>, default: null },
    name: { type: String, default: '' },
    size: { type: Number, default: 36 },
    group: { type: Boolean, default: false },
    online: { type: Boolean as PropType<boolean | null>, default: null },
})

// The placeholder silhouette counts as no photo.
const photo = computed(() => (props.image && !/\/avatars\/user\.svg$/.test(props.image) ? props.image : null))
</script>
