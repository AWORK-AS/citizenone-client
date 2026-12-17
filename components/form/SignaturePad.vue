<template>
    <div class="space-y-2">
        <div class="relative rounded-lg border border-dashed border-gray-300 bg-white touch-none select-none"
            :style="{ height: props.height + 'px' }" data-testid="signature-pad">
            <canvas ref="canvas" class="absolute inset-0 h-full w-full cursor-crosshair rounded-lg"
                :aria-label="$t('forms.signature.drawHere')" role="img"
                @pointerdown="start" @pointermove="move" @pointerup="end" @pointerleave="end"
                @pointercancel="end" />
            <p v-if="!props.modelValue"
                class="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-gray-400">
                {{ $t('forms.signature.drawHere') }}
            </p>
            <div class="pointer-events-none absolute inset-x-6 bottom-8 border-b border-gray-200" />
        </div>
        <div class="flex justify-end">
            <button type="button" class="inline-flex items-center gap-x-1 text-xs font-medium text-gray-600 hover:text-gray-900"
                data-testid="signature-clear" @click="clear">
                <Icon name="ph:eraser" class="size-4" />
                {{ $t('forms.signature.clear') }}
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
/**
 * Roadmap #408: a signature drawn with the mouse, a pen or a finger. The value
 * is a PNG data URI, empty until something is drawn.
 */
const props = defineProps({
    modelValue: {
        type: String,
        default: '',
    },
    height: {
        type: Number,
        default: 160,
    },
})

const emit = defineEmits(['update:modelValue'])

const canvas = ref<HTMLCanvasElement | null>(null)
let drawing = false
let drawn = false
let last: { x: number, y: number } | null = null
let resizeObserver: ResizeObserver | null = null

function context(): CanvasRenderingContext2D | null {
    return canvas.value?.getContext('2d') ?? null
}

/** Matches the drawing surface to its size on screen, sharp on retina screens. */
function fit() {
    const el = canvas.value
    if (!el) {
        return
    }
    const ratio = Math.max(window.devicePixelRatio || 1, 1)
    const { width, height } = el.getBoundingClientRect()
    if (!width || !height) {
        return
    }
    el.width = Math.round(width * ratio)
    el.height = Math.round(height * ratio)
    const ctx = context()
    if (ctx) {
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
        ctx.lineWidth = 2.2
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.strokeStyle = '#111827'
    }
    // Resizing wipes the canvas, so a drawing in progress starts over.
    if (drawn) {
        drawn = false
        emit('update:modelValue', '')
    }
}

function point(event: PointerEvent) {
    const rect = canvas.value!.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

function start(event: PointerEvent) {
    if (!canvas.value) {
        return
    }
    event.preventDefault()
    canvas.value.setPointerCapture?.(event.pointerId)
    drawing = true
    last = point(event)
    const ctx = context()
    if (ctx) {
        // A single tap leaves a dot.
        ctx.beginPath()
        ctx.arc(last.x, last.y, 1.1, 0, Math.PI * 2)
        ctx.fillStyle = '#111827'
        ctx.fill()
    }
    drawn = true
}

function move(event: PointerEvent) {
    if (!drawing || !last) {
        return
    }
    event.preventDefault()
    const next = point(event)
    const ctx = context()
    if (ctx) {
        ctx.beginPath()
        ctx.moveTo(last.x, last.y)
        ctx.lineTo(next.x, next.y)
        ctx.stroke()
    }
    last = next
}

function end() {
    if (!drawing) {
        return
    }
    drawing = false
    last = null
    if (drawn && canvas.value) {
        emit('update:modelValue', canvas.value.toDataURL('image/png'))
    }
}

function clear() {
    const el = canvas.value
    const ctx = context()
    if (el && ctx) {
        ctx.save()
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, el.width, el.height)
        ctx.restore()
    }
    drawn = false
    emit('update:modelValue', '')
}

// Cleared from outside (the form was reset): wipe the drawing too.
watch(() => props.modelValue, (value) => {
    if (!value && drawn) {
        clear()
    }
})

onMounted(() => {
    fit()
    if (typeof ResizeObserver !== 'undefined' && canvas.value) {
        resizeObserver = new ResizeObserver(() => fit())
        resizeObserver.observe(canvas.value)
    }
})

onBeforeUnmount(() => {
    resizeObserver?.disconnect()
})
</script>
