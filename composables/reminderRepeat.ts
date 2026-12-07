/**
 * A reminder's repeat in words for lists and detail views: "Dagligt", and since
 * Roadmap #443 "Hver 2. uge" for a custom repeat and " · til 31.03.2027" when it
 * has an end date. The wording lives in utils/reminderRepeat.ts (unit-tested);
 * this wires it to i18n.
 */
import { useI18n } from 'vue-i18n'
import { repeatLabel as describeRepeat } from '@/utils/reminderRepeat'

export function useReminderRepeat() {
    const { t } = useI18n()

    const translate = (key: string, named?: Record<string, unknown>, plural?: number) =>
        plural === undefined ? t(key, named ?? {}) : t(key, named ?? {}, plural)

    /** Takes the reminder (or, as before, only its `repeat` value). */
    function repeatLabel(reminder?: any): string {
        if (!reminder) return ''
        return describeRepeat(typeof reminder === 'string' ? { repeat: reminder } : reminder, translate)
    }

    return { repeatLabel }
}
