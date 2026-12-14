<template>
    <Popover class="relative inline-flex">
        <PopoverButton :aria-label="$t('messages.personCard.open', { name: props.name })"
            class="person-card-trigger inline-flex items-center gap-2 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
            <slot />
        </PopoverButton>
        <transition enter-active-class="transition duration-100 ease-out" enter-from-class="opacity-0 translate-y-1"
            leave-active-class="transition duration-75 ease-in" leave-to-class="opacity-0">
            <PopoverPanel v-slot="{ close }" data-testid="person-card"
                class="absolute left-0 top-full z-30 mt-2 w-72 rounded-xl border border-surface-200 bg-white p-4 shadow-lg">
                <div class="flex items-center gap-3">
                    <ModulesUserMessagesAvatar :size="44" :image="props.image" :name="props.name" :online="props.online" />
                    <div class="min-w-0">
                        <p class="truncate text-sm font-semibold text-slate-900">{{ props.name }}</p>
                        <p v-if="props.shift" class="text-xs" :class="props.onShift ? 'text-green-700' : 'text-slate-500'" data-testid="person-card-shift">
                            {{ props.shift }}
                        </p>
                        <p v-if="props.online !== null" class="text-xs text-slate-500">
                            {{ props.online ? $t('messages.personCard.online') : $t('messages.personCard.offline') }}
                        </p>
                    </div>
                </div>
                <dl v-if="props.email || props.phone" class="mt-3 space-y-1.5 text-[13px]">
                    <div v-if="props.phone" class="flex items-center gap-2">
                        <dt><Icon name="ph:phone" class="h-4 w-4 text-slate-400" :aria-label="$t('messages.personCard.phone')" /></dt>
                        <dd><a :href="`tel:${props.phone}`" class="text-primary hover:underline">{{ props.phone }}</a></dd>
                    </div>
                    <div v-if="props.email" class="flex items-center gap-2 min-w-0">
                        <dt><Icon name="ph:envelope-simple" class="h-4 w-4 text-slate-400" :aria-label="$t('messages.personCard.email')" /></dt>
                        <dd class="truncate"><a :href="`mailto:${props.email}`" class="text-primary hover:underline">{{ props.email }}</a></dd>
                    </div>
                </dl>
                <NuxtLink v-if="props.directChatUuid" :to="`/messages/${props.directChatUuid}`" @click="close()"
                    data-testid="person-card-direct"
                    class="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 text-[13px] font-semibold text-white hover:bg-primary-600">
                    <Icon name="ph:chat-circle" class="h-4 w-4" aria-hidden="true" />
                    {{ $t('messages.personCard.directMessage') }}
                </NuxtLink>
            </PopoverPanel>
        </transition>
    </Popover>
</template>

<script setup lang="ts">
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'

/**
 * Click a name or picture in Chat to see who it is and how to reach them,
 * as in Slack. Only what the chat already has: no extra request.
 */
const props = defineProps({
    name: { type: String, default: '' },
    image: { type: String as PropType<string | null>, default: null },
    email: { type: String as PropType<string | null>, default: null },
    phone: { type: String as PropType<string | null>, default: null },
    online: { type: Boolean as PropType<boolean | null>, default: null },
    directChatUuid: { type: String as PropType<string | null>, default: null },
    /** "På vagt til 15:00" / "Næste vagt i morgen 07:00", from the schedule. */
    shift: { type: String, default: '' },
    onShift: { type: Boolean, default: false },
})
</script>
