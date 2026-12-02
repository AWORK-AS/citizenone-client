/**
 * Roadmap #271: the toast after a shift was (or was not) posted as an open
 * shift. Kept apart from releaseOpenShift.ts so those plain helpers can be
 * unit-tested without Nuxt.
 */
import { useI18n } from 'vue-i18n'
import { useAlert } from './alert'
import type { ReleaseResult } from './releaseOpenShift'

/** Tells the manager what happened to the open shift. */
export function useReleaseOpenShift() {
    const { t } = useI18n()
    const { successAlert, warningAlert } = useAlert()

    function announce(result: ReleaseResult) {
        if (result === 'released') {
            successAlert(t('dutySchedules.release.releasedTitle'), t('dutySchedules.release.released'))
        } else if (result === 'withdrawn') {
            successAlert(t('dutySchedules.release.withdrawnTitle'), t('dutySchedules.release.withdrawn'))
        } else if (result === 'taken') {
            warningAlert(t('dutySchedules.release.takenTitle'), t('dutySchedules.release.taken'))
        }
    }

    return { announce }
}
