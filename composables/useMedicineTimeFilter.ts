/**
 * Roadmap #610: the time filter chosen on a citizen's medication page,
 * remembered per citizen (or child) while the tab is open. Not saved on the
 * server; a reload starts on "Alle" again. The app runs without SSR, so a
 * module-level map is one per browser tab.
 */
import { computed, reactive } from 'vue'
import { EMPTY_TIME_FILTER, type MedicineTimeFilter } from './medicineTimeSlots'

const filters = reactive<Record<string, MedicineTimeFilter>>({})

export function useMedicineTimeFilter(key: string) {
    return computed<MedicineTimeFilter>({
        get: () => filters[key] ?? { ...EMPTY_TIME_FILTER },
        set: (value) => { filters[key] = { ...EMPTY_TIME_FILTER, ...value } },
    })
}
