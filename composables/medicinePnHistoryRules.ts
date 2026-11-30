// Which PN (as-needed) dose fields the web history form requires, and how an
// edit sends an empty evaluation time.
//
// components/modules/user/citizen/medicine/history/form.vue used to require
// the evaluator and the evaluation time on every PN save, create and edit
// alike. About half the PN entries in production have no evaluation time
// (the app never asks for one), so editing an old entry -- even just its
// comment -- was refused with "This field is required." under the time.
//
// Rules:
// - create: both fields stay required, as before.
// - edit, evaluation time: required only when the entry already has one, so
//   an entry without times can be saved as is, and an entry with times can't
//   be emptied by accident (the save never wipes stored times).
// - edit, evaluator: still required. The backend's PN update
//   (CitizenMedicineHistoryService::updateMedicineHistory) looks the evaluator
//   up by evaluator_uuid and refuses the save without one, so relaxing it here
//   would swap a clear "required" message for a generic server error.
//
// Kept dependency-free (no vue / vue-i18n / Nuxt auto-imports), like
// composables/medicineDosage.ts, so tests/unit/*.test.mjs can import it under
// `node --test` with no build step.

export type PnHistoryField = 'evaluator' | 'evaluation_frequency'

export function medicinePnHistoryRules() {
    function hasValue(value: any): boolean {
        if (Array.isArray(value)) return value.length > 0
        if (value === null || value === undefined) return false
        return String(value).trim() !== ''
    }

    // originalEntry is the history entry being edited (the form's
    // selectedMedicineHistory prop); ignored on create.
    function isPnFieldRequired(field: PnHistoryField, formType: string, originalEntry?: any): boolean {
        if (formType === 'create') return true
        if (field === 'evaluator') return true
        return hasValue(originalEntry?.evaluation_frequency)
    }

    // An empty evaluation time on edit goes out as null: the backend's
    // repository update keeps the stored value on null, whereas [] would be
    // written as "[]" and pull the entry into the effect-evaluation overview
    // (whereNotNull('evaluation_frequency')) with no slots.
    function editEvaluationFrequencyPayload(value: any): string[] | null {
        return hasValue(value) ? value : null
    }

    return { hasValue, isPnFieldRequired, editEvaluationFrequencyPayload }
}
