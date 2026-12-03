import { getCurrentInstance, onBeforeUnmount } from 'vue'

/**
 * Roadmap #553: how long the shift forms wait after the last change to the date,
 * time or shift type before re-checking the working-time rules, so stepping a time
 * or typing one sends one request, not one per change.
 */
export const WORKING_TIME_CHECK_DEBOUNCE_MS = 400

/**
 * Runs `check` once the planner has paused for WORKING_TIME_CHECK_DEBOUNCE_MS, with
 * the arguments of the last `schedule()` call. A pending check is dropped when the
 * component unmounts: a form that closed has nothing left to check.
 */
export function useWorkingTimeCheckDebounce<Args extends unknown[]>(check: (...args: Args) => void) {
    let timer: ReturnType<typeof setTimeout> | null = null

    function cancel() {
        if (timer) clearTimeout(timer)
        timer = null
    }

    function schedule(...args: Args) {
        cancel()
        timer = setTimeout(() => {
            timer = null
            check(...args)
        }, WORKING_TIME_CHECK_DEBOUNCE_MS)
    }

    if (getCurrentInstance()) onBeforeUnmount(cancel)

    return { schedule, cancel }
}

/**
 * Roadmap #553: keeps only the latest working-time check. Call `start()` when a check is
 * sent and keep the function it returns: once the answer is back, `isLatest()` says whether
 * the planner has asked again since (or `drop()` was called, when the form no longer wants
 * any answer), so a slow answer for old times can't overwrite the warnings for the new ones.
 */
export function useLatestRequest() {
    let latest = 0

    function start(): () => boolean {
        const request = ++latest
        return () => request === latest
    }

    function drop() {
        latest++
    }

    return { start, drop }
}
