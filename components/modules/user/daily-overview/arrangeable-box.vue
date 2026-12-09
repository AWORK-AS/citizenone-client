<template>
    <!-- Roadmap #124: one box on the Daily Overview, in the user's own size.
         With "Tilpas layout" on it gets a toolbar - a drag handle, arrow buttons
         that do the same from the keyboard, and width/height pickers - and a
         corner grip that resizes it, snapping to the sizes the grid offers. -->
    <div ref="root" :data-box-key="boxKey" class="relative min-w-0" :class="[
        SPAN_CLASSES[size.w],
        editing ? 'rounded-2xl outline-dashed outline-2 outline-offset-4 outline-slate-300' : '',
        editing && isDragOver ? '!outline-primary bg-primary/5' : '',
        isDragging ? 'opacity-40' : '',
    ]" @dragover.prevent="onDragOver" @dragleave="isDragOver = false" @drop.prevent="onDrop">
        <div v-if="editing" class="mb-2 flex flex-wrap items-center gap-1.5 text-xs" data-arrange-toolbar>
            <!-- A div, not a button: Chrome will not start a drag from a button.
                 The arrow buttons next to it do the moving from the keyboard. -->
            <div draggable="true" data-arrange-handle
                class="inline-flex select-none items-center gap-1 rounded-md bg-white px-2 py-1 font-medium text-slate-600 shadow-sm ring-1 ring-slate-200 cursor-grab active:cursor-grabbing hover:text-primary"
                :title="$t('overview.arrange.moveHandle', { box: label })"
                @dragstart="onDragStart" @dragend="onDragEnd">
                <Icon name="ph:dots-six-vertical" class="size-4" aria-hidden="true" />
                <span class="max-w-[12rem] truncate">{{ label }}</span>
            </div>
            <button type="button" class="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
                :disabled="isFirst" :aria-label="$t('overview.arrange.moveEarlier', { box: label })"
                @click="emit('shift', -1)">
                <Icon name="ph:arrow-left" class="size-3.5" aria-hidden="true" />
            </button>
            <button type="button" class="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-30"
                :disabled="isLast" :aria-label="$t('overview.arrange.moveLater', { box: label })"
                @click="emit('shift', 1)">
                <Icon name="ph:arrow-right" class="size-3.5" aria-hidden="true" />
            </button>
            <label class="ml-auto flex items-center gap-1 text-slate-500">
                <span class="sr-only">{{ $t('overview.arrange.width') }}</span>
                <Icon name="ph:arrows-horizontal" class="size-3.5" aria-hidden="true" />
                <select :value="size.w" data-arrange-width
                    class="rounded-md border-slate-200 py-0.5 pl-1.5 pr-6 text-xs focus:border-primary focus:ring-primary"
                    :aria-label="$t('overview.arrange.width')"
                    @change="emit('resize', { w: ($event.target as HTMLSelectElement).value as BoxWidth, h: size.h })">
                    <option v-for="width in BOX_WIDTHS" :key="width" :value="width">{{ $t('overview.arrange.widths.' + width) }}</option>
                </select>
            </label>
            <label class="flex items-center gap-1 text-slate-500">
                <span class="sr-only">{{ $t('overview.arrange.height') }}</span>
                <Icon name="ph:arrows-vertical" class="size-3.5" aria-hidden="true" />
                <select :value="size.h" data-arrange-height
                    class="rounded-md border-slate-200 py-0.5 pl-1.5 pr-6 text-xs focus:border-primary focus:ring-primary"
                    :aria-label="$t('overview.arrange.height')"
                    @change="emit('resize', { w: size.w, h: ($event.target as HTMLSelectElement).value as BoxHeight })">
                    <option v-for="height in BOX_HEIGHTS" :key="height" :value="height">{{ $t('overview.arrange.heights.' + height) }}</option>
                </select>
            </label>
        </div>

        <!-- A fixed height scrolls; the box inside stretches to fill it. -->
        <div :class="size.h !== 'auto' ? 'overflow-y-auto [&>*]:min-h-full' : ''"
            :style="size.h !== 'auto' ? { height: HEIGHT_PIXELS[size.h] + 'px' } : undefined">
            <slot />
        </div>

        <!-- The resize grip, and while dragging it, the size it will snap to. -->
        <template v-if="editing">
            <div data-arrange-resize
                class="absolute -bottom-2 -right-2 z-10 flex size-6 cursor-nwse-resize touch-none items-center justify-center rounded-full bg-white text-slate-500 shadow ring-1 ring-slate-300 hover:text-primary"
                :title="$t('overview.arrange.resizeHandle')" aria-hidden="true"
                @pointerdown.prevent="onResizeStart">
                <Icon name="ph:arrows-out-simple" class="size-3.5" />
            </div>
            <div v-if="resize" class="pointer-events-none absolute left-0 top-0 z-10 rounded-2xl border-2 border-primary bg-primary/5"
                :style="{ width: resize.width + 'px', height: resize.height + 'px' }">
                <span class="absolute bottom-2 right-6 rounded bg-primary px-1.5 py-0.5 text-[11px] font-medium text-white">
                    {{ $t('overview.arrange.widths.' + resize.snapped.w) }} · {{ $t('overview.arrange.heights.' + resize.snapped.h) }}
                </span>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import {
    BOX_HEIGHTS,
    BOX_WIDTHS,
    HEIGHT_PIXELS,
    snapHeight,
    snapWidth,
    type BoxHeight,
    type BoxSize,
    type BoxWidth,
} from '@/composables/dailyOverviewArrangement'

const props = defineProps<{
    boxKey: string
    label: string
    size: BoxSize
    editing: boolean
    isFirst: boolean
    isLast: boolean
    /** The key being dragged anywhere on the page, so every box can take the drop. */
    draggingKey: string | null
}>()

const emit = defineEmits<{
    (event: 'resize', size: BoxSize): void
    (event: 'shift', step: -1 | 1): void
    (event: 'dragstart', key: string): void
    (event: 'dragend'): void
    (event: 'drop', targetKey: string): void
}>()

// Literal classes, so Tailwind keeps them.
const SPAN_CLASSES: Record<BoxWidth, string> = {
    third: 'lg:col-span-2',
    half: 'lg:col-span-3',
    two_thirds: 'lg:col-span-4',
    full: 'lg:col-span-6',
}

const root = ref<HTMLElement | null>(null)
const isDragOver = ref(false)
const isDragging = computed(() => props.draggingKey === props.boxKey)

function onDragStart(event: DragEvent) {
    if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', props.boxKey)
        // The whole box as the drag image, not just the little handle.
        if (root.value) event.dataTransfer.setDragImage(root.value, 24, 16)
    }
    emit('dragstart', props.boxKey)
}

function onDragEnd() {
    isDragOver.value = false
    emit('dragend')
}

function onDragOver() {
    if (props.editing && props.draggingKey && props.draggingKey !== props.boxKey) isDragOver.value = true
}

function onDrop() {
    isDragOver.value = false
    if (props.editing && props.draggingKey && props.draggingKey !== props.boxKey) emit('drop', props.boxKey)
}

// Resizing: the outline follows the pointer, and on release the box takes the
// nearest width and height. A drag that barely moves up or down keeps the
// height it had, so widening a box does not also pin its height.
const resize = ref<null | { startX: number; startY: number; startWidth: number; startHeight: number; gridWidth: number; width: number; height: number; snapped: BoxSize }>(null)

function onResizeStart(event: PointerEvent) {
    const box = root.value
    if (!box) return
    const rect = box.getBoundingClientRect()
    const grid = box.closest('[data-arrangement-grid]') as HTMLElement | null
    resize.value = {
        startX: event.clientX,
        startY: event.clientY,
        startWidth: rect.width,
        startHeight: rect.height,
        gridWidth: grid?.getBoundingClientRect().width ?? rect.width,
        width: rect.width,
        height: rect.height,
        snapped: { ...props.size },
    }
    window.addEventListener('pointermove', onResizeMove)
    window.addEventListener('pointerup', onResizeEnd, { once: true })
}

function onResizeMove(event: PointerEvent) {
    const state = resize.value
    if (!state) return
    const dy = event.clientY - state.startY
    state.width = Math.max(120, Math.min(state.gridWidth, state.startWidth + event.clientX - state.startX))
    state.height = Math.max(120, state.startHeight + dy)
    state.snapped = {
        w: snapWidth(state.width, state.gridWidth),
        h: Math.abs(dy) < 24 ? props.size.h : snapHeight(state.height),
    }
}

function onResizeEnd() {
    window.removeEventListener('pointermove', onResizeMove)
    const state = resize.value
    resize.value = null
    if (state && (state.snapped.w !== props.size.w || state.snapped.h !== props.size.h)) emit('resize', state.snapped)
}

onBeforeUnmount(() => window.removeEventListener('pointermove', onResizeMove))
</script>
