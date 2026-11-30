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
// - edit, evaluator: the same as the evaluation time: required only when the
//   entry already has one. This needs the backend fix on
//   fix/give-all-pn-without-dose-slots (408f8995c): the PN update now looks the
//   evaluator up only when evaluator_uuid is sent and otherwise keeps the stored
//   one. Before it, a missing evaluator threw and came back as a generic 400,
//   so merge and deploy that backend PR first.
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
        if (field === 'evaluator') return hasValue(originalEntry?.evaluator?.uuid ?? originalEntry?.evaluator_uuid)
        return hasValue(originalEntry?.evaluation_frequency)
    }

    // An empty evaluator on edit goes out as null, never '': the backend treats
    // null as "not sent" and keeps the stored evaluator, whereas '' counts as
    // sent and is refused with "User not found".
    function editEvaluatorPayload(value: any): string | null {
        return hasValue(value) ? value : null
    }

    // An empty evaluation time on edit goes out as null: the backend's
    // repository update keeps the stored value on null, whereas [] would be
    // written as "[]" and pull the entry into the effect-evaluation overview
    // (whereNotNull('evaluation_frequency')) with no slots.
    function editEvaluationFrequencyPayload(value: any): string[] | null {
        return hasValue(value) ? value : null
    }

    return { hasValue, isPnFieldRequired, editEvaluationFrequencyPayload, editEvaluatorPayload }
}
