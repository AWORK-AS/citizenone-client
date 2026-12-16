import { nextTick, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAlert } from '@/composables/alert'
import { fieldIndexFromName, insertIntoFields, type RecentNote } from '@/utils/recentNotes'

/**
 * Roadmap #187: the status-report windows show the citizen's recent notes
 * beside the report. This remembers which text field the writer was last in
 * (the fields are named text_field_<n> / textarea_<n>) and puts an inserted
 * note there as plain text - the report's text fields are not rich text.
 *
 * getFields returns the report's form_fields, the same list the fields'
 * v-models write to.
 */
export function useRecentNotesInsert(getFields: () => any[]) {
    const { t } = useI18n()
    const { warningAlert } = useAlert()

    const recentNotes = reactive({
        // The writer closed the panel; a link brings it back.
        hidden: false,
        lastFieldIndex: null as number | null,
    })

    function rememberField(event: Event) {
        const index = fieldIndexFromName((event.target as HTMLInputElement | null)?.name)
        if (index !== null) recentNotes.lastFieldIndex = index
    }

    function insertNote(note: RecentNote) {
        const fields = getFields()
        const index = insertIntoFields(fields ?? [], recentNotes.lastFieldIndex, note)
        if (index === -1) {
            warningAlert(t('recentNotes.title'), t('recentNotes.noTarget'))

            return
        }
        recentNotes.lastFieldIndex = index
        nextTick(() => {
            const field = document.querySelector(`[name="textarea_${index}"], [name="text_field_${index}"]`)
            field?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
        })
    }

    function resetRecentNotes() {
        recentNotes.hidden = false
        recentNotes.lastFieldIndex = null
    }

    return { recentNotes, rememberField, insertNote, resetRecentNotes }
}
