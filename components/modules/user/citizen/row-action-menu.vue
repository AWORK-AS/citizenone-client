<template>
    <!-- The "⋯ More actions" menu for a list row (or, with a label, a toolbar's
         "More" menu): labelled items, destructive ones set apart at the bottom in red. -->
    <!-- With floating, the list opens on top of the page, not inside the row: a table that scrolls
         sideways clips anything absolute in it, so in a list of one or two rows the menu was cut
         off. Only where it is asked for; everywhere else the menu is as it was. -->
    <Menu as="div" ref="root" class="relative inline-block text-left" v-if="items.length" @click.capture="place">
        <MenuButton as="template">
            <FormButton buttonStyle="action" :buttonSize="buttonSize"
                :aria-label="label ? undefined : $t('plansandgoals.table.actions.more')">
                <template v-if="label">
                    {{ label }}
                    <Icon name="ph:caret-down" class="size-3" aria-hidden="true" />
                </template>
                <Icon v-else name="ph:dots-three-outline-fill" class="size-4" aria-hidden="true" />
            </FormButton>
        </MenuButton>
        <Teleport to="body" :disabled="!floating">
        <transition enter-active-class="transition duration-100 ease-out"
            enter-from-class="transform scale-95 opacity-0" enter-to-class="transform scale-100 opacity-100"
            leave-active-class="transition duration-75 ease-in" leave-from-class="transform scale-100 opacity-100"
            leave-to-class="transform scale-95 opacity-0">
            <MenuItems :style="floating ? position : undefined"
                :class="floating ? 'fixed z-[60]' : 'absolute right-0 z-30 mt-2 origin-top-right'"
                class="w-56 divide-y divide-gray-100 rounded-md bg-white shadow-lg ring-1 ring-black/5 focus:outline-none">
                <div class="px-1 py-1" v-if="regular.length">
                    <MenuItem v-for="item in regular" :key="item.key" v-slot="{ active }">
                        <button type="button" @click="item.run()"
                            :class="[active && 'bg-gray-100', 'flex w-full items-center gap-2 rounded-md px-2 py-2.5 text-sm']">
                            <Icon :name="item.icon" class="size-4 text-gray-500" aria-hidden="true" />
                            {{ item.label }}
                        </button>
                    </MenuItem>
                </div>
                <div class="px-1 py-1" v-if="danger.length">
                    <MenuItem v-for="item in danger" :key="item.key" v-slot="{ active }">
                        <button type="button" @click="item.run()"
                            :class="[active && 'bg-red-50', 'flex w-full items-center gap-2 rounded-md px-2 py-2.5 text-sm text-red-600']">
                            <Icon :name="item.icon" class="size-4" aria-hidden="true" />
                            {{ item.label }}
                        </button>
                    </MenuItem>
                </div>
            </MenuItems>
        </transition>
        </Teleport>
    </Menu>
</template>

<script setup lang="ts">
import { Menu, MenuButton, MenuItems, MenuItem } from '@headlessui/vue'
import { splitRowActions, type RowAction } from '@/utils/rowActions'

const props = withDefaults(defineProps<{ items: (RowAction | false | null | undefined)[], buttonSize?: string, label?: string, floating?: boolean }>(), {
    buttonSize: 'xs',
    floating: false,
})

const split = computed(() => splitRowActions(props.items))
const regular = computed(() => split.value.regular)
const danger = computed(() => split.value.danger)

// Where the open list goes: under the button, right edges lined up, or above it when
// the button is too near the bottom of the window.
const MENU_HEIGHT = 320
const GAP = 8
const root = ref<any>(null)
const position = ref<Record<string, string>>({})

function place() {
    if (!props.floating) return
    const el: HTMLElement | undefined = root.value?.$el ?? root.value
    if (!el?.getBoundingClientRect) return
    const rect = el.getBoundingClientRect()
    const viewportHeight = window.innerHeight
    const right = `${Math.max(document.documentElement.clientWidth - rect.right, GAP)}px`
    const below = viewportHeight - rect.bottom
    position.value = below < MENU_HEIGHT && rect.top > below
        ? { right, bottom: `${viewportHeight - rect.top + GAP}px`, transformOrigin: 'bottom right' }
        : { right, top: `${rect.bottom + GAP}px`, transformOrigin: 'top right' }
}

// Kept beside the button while the page or the table scrolls.
onMounted(() => {
    if (!props.floating) return
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
})
onBeforeUnmount(() => {
    window.removeEventListener('scroll', place, true)
    window.removeEventListener('resize', place)
})
</script>
