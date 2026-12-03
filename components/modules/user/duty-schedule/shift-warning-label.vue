<template>
    <!-- Roadmap #553: the end-time label with a small amber triangle when a
         working-time rule (11-hour rest, 13 hours, 48 hours) is broken. It
         replaces the yellow banner that pushed the form down on every change.
         Advisory only: it never blocks saving. -->
    <div class="relative flex items-center gap-x-1">
        <FormLabel :for="props.for" :label="props.label" />
        <span v-if="hasWarnings" class="inline-flex" @pointerenter="onPointerEnter" @pointerleave="onPointerLeave">
            <!-- type="button": a click must never submit the form around it. -->
            <button ref="triggerRef" type="button" data-testid="shift-warning-triangle"
                :aria-label="$t('dutySchedules.shiftWarning.triangleLabel')" :aria-expanded="state.visible"
                :aria-controls="popoverId"
                class="inline-flex items-center justify-center rounded-full text-amber-500 hover:text-amber-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                @click.stop.prevent="toggle">
                <Icon name="heroicons:exclamation-triangle" class="h-4 w-4" aria-hidden="true" />
            </button>
        </span>

        <!-- Not teleported: inside the dialog panel, so a click on it never
             counts as a click outside the modal. -->
        <div v-if="hasWarnings && state.visible" ref="popoverRef" :id="popoverId" role="tooltip"
            data-testid="shift-warning-popover"
            class="absolute left-0 right-0 top-full z-30 mt-1 rounded-md border border-amber-200 bg-white p-3 text-sm shadow-lg"
            @pointerenter="cancelHide" @pointerleave="onPointerLeave">
            <p class="font-medium text-amber-800">{{ $t('dutySchedules.shiftWarning.warningsFound') }}</p>
            <ul class="mt-1 list-disc space-y-1 pl-5 text-gray-700">
                <li v-for="(item, index) in props.warnings" :key="index">
                    {{ shiftWarningText(item, t, locale) }}
                </li>
            </ul>
        </div>
    </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { useI18n } from 'vue-i18n'
import { shiftWarningText } from '@/utils/shiftWarningText'

const props = defineProps({
    for: { type: String, required: false },
    label: { type: String, required: true },
    // The `warnings` list from the validation endpoint: { type, message_en, message_dk, and the
    // numbers of that rule }, worded in the planner's language by shiftWarningText().
    warnings: { type: Array as PropType<any[]>, default: () => [] },
})

const { t, locale } = useI18n()
// Nuxt's useId() (Vue 3.4 has none): unique per instance, so aria-controls points at this popover.
const popoverId = useId()

const triggerRef = ref<HTMLElement | null>(null)
const popoverRef = ref<HTMLElement | null>(null)
const state = reactive({
    visible: false,
    // A click (or tap) keeps it open until clicked again, so leaving with the mouse does not close it.
    pinned: false,
})
let hideTimer: ReturnType<typeof setTimeout> | null = null

const hasWarnings = computed(() => Array.isArray(props.warnings) && props.warnings.length > 0)

function cancelHide() {
    if (hideTimer) {
        clearTimeout(hideTimer)
        hideTimer = null
    }
}

function show() {
    cancelHide()
    state.visible = true
}

function close() {
    cancelHide()
    state.visible = false
    state.pinned = false
}

function toggle() {
    if (state.visible && state.pinned) {
        close()
        return
    }
    state.pinned = true
    show()
}

// A finger also fires pointerenter just before the tap; only a mouse opens it by hovering.
function onPointerEnter(event: PointerEvent) {
    if (event.pointerType === 'mouse') show()
}

function onPointerLeave(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || state.pinned) return
    cancelHide()
    hideTimer = setTimeout(() => (state.visible = false), 100)
}

function onOutsidePointerDown(event: Event) {
    const target = event.target as Node
    if (triggerRef.value?.contains(target) || popoverRef.value?.contains(target)) return
    close()
}

// Escape closes only this popover, not the modal around it.
function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !state.visible) return
    event.stopPropagation()
    close()
}

function removeListeners() {
    document.removeEventListener('pointerdown', onOutsidePointerDown, true)
    document.removeEventListener('keydown', onKeydown, true)
}

watch(() => state.visible, (visible) => {
    if (visible) {
        document.addEventListener('pointerdown', onOutsidePointerDown, true)
        document.addEventListener('keydown', onKeydown, true)
    } else {
        removeListeners()
    }
})

// The planner fixed the shift: nothing left to show.
watch(hasWarnings, (has) => {
    if (!has) close()
})

onBeforeUnmount(() => {
    cancelHide()
    removeListeners()
})
</script>
