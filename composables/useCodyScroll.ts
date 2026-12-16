import type { Ref } from 'vue'
import { followTarget, glideStep, nearEnd } from '@/composables/codyScroll'

/**
 * Keeps the newest turn in view (the rules are in codyScroll.ts).
 *
 * Follows from the moment a question is asked. The first sign that the reader
 * takes over - the wheel, a finger, a key, the scrollbar - ends it until the
 * next question: text moving under someone who is reading is worse than
 * text below the edge. What arrives meanwhile is announced by a button.
 */
export function useCodyScroll(options: {
    scroller: Ref<HTMLElement | null>
    content: Ref<HTMLElement | null>
    reducedMotion: boolean
}) {
    const { scroller, content, reducedMotion } = options

    const atEnd = ref(true)
    const unseen = ref(false)
    /** On its way by itself: the button for going down would only flash. */
    const moving = ref(false)
    let mode: 'off' | 'follow' | 'end' = 'off'
    let frame = 0
    let observer: ResizeObserver | null = null

    function target(el: HTMLElement): number {
        if (mode === 'end') return el.scrollHeight - el.clientHeight

        const top = (selector: string) => {
            const found = content.value?.querySelectorAll<HTMLElement>(selector)
            const last = found?.[found.length - 1]

            return last ? last.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop : null
        }
        const questionTop = top('[data-cody-turn="user"]')
        const answerTop = top('[data-cody-turn="bot"], [data-cody-turn="waiting"]')

        return followTarget({
            scrollHeight: el.scrollHeight,
            clientHeight: el.clientHeight,
            questionTop,
            // The previous answer is not this question's.
            answerTop: answerTop !== null && questionTop !== null && answerTop > questionTop ? answerTop : null,
        })
    }

    function glide() {
        frame = 0
        const el = scroller.value
        if (!el || mode === 'off') {
            moving.value = false
            return
        }

        const goal = target(el)
        const next = reducedMotion ? Math.max(el.scrollTop, goal) : glideStep(el.scrollTop, goal)
        if (next > el.scrollTop) el.scrollTop = next
        if (next < goal) frame = requestAnimationFrame(glide)
        else if (mode === 'end') mode = 'off'
        moving.value = frame !== 0
        onScroll()
    }

    function move() {
        if (frame || mode === 'off') return
        moving.value = true
        frame = requestAnimationFrame(glide)
    }

    function onScroll() {
        const el = scroller.value
        if (!el) return
        atEnd.value = nearEnd(el.scrollTop, el.scrollHeight, el.clientHeight)
        if (atEnd.value) unseen.value = false
    }

    function release() {
        mode = 'off'
    }

    function onWheel(event: WheelEvent) {
        if (event.deltaY < 0) release()
    }

    function onKey(event: KeyboardEvent) {
        if (['ArrowUp', 'PageUp', 'Home'].includes(event.key)) release()
    }

    // Only the scrollbar: a press on anything in the thread has another target.
    function onPointer(event: PointerEvent) {
        if (event.target === scroller.value) release()
    }

    /** A question was asked: follow its answer. */
    function follow() {
        mode = 'follow'
        unseen.value = false
        nextTick(move)
    }

    /** Something new came in. Only worth saying to someone who is not following. */
    function arrived() {
        if (mode === 'off' && !atEnd.value) unseen.value = true
    }

    function toEnd() {
        mode = 'end'
        move()
    }

    /** A conversation was opened: it starts at its newest turn, without the ride. */
    function jumpToEnd() {
        release()
        nextTick(() => {
            const el = scroller.value
            if (!el) return
            el.scrollTop = el.scrollHeight
            onScroll()
        })
    }

    function resized() {
        const el = scroller.value
        if (!el) return
        // The field below grew or the panel changed size: whoever was at the end
        // stays there. A longer thread is not that, and is left to follow().
        if (mode === 'off' && atEnd.value && el.clientHeight !== height) el.scrollTop = el.scrollHeight
        height = el.clientHeight
        onScroll()
        move()
    }
    let height = 0

    onMounted(() => {
        const el = scroller.value
        if (!el || !content.value) return
        height = el.clientHeight
        el.addEventListener('scroll', onScroll, { passive: true })
        el.addEventListener('wheel', onWheel, { passive: true })
        el.addEventListener('touchmove', release, { passive: true })
        el.addEventListener('keydown', onKey)
        el.addEventListener('pointerdown', onPointer)
        observer = new ResizeObserver(resized)
        observer.observe(el)
        observer.observe(content.value)
        jumpToEnd()
    })

    onBeforeUnmount(() => {
        observer?.disconnect()
        if (frame) cancelAnimationFrame(frame)
    })

    return { atEnd, unseen, moving, follow, arrived, toEnd, jumpToEnd }
}
