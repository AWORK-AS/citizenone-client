import { useI18n } from 'vue-i18n'
import { textTooltip } from '@/composables/journalTextTooltip'

/** The tooltip of a predefined dental text, in the reader's language. */
export function useDentalTextTooltip() {
    const { t } = useI18n()

    function tooltip(text: { content: string; tooth_status?: string | null; service?: { name: string } | null }): string {
        return textTooltip(text.content, [
            { label: t('journalContents.toothChart.status'), value: text.tooth_status && t(`citizens.toothChart.statuses.${text.tooth_status}`) },
            { label: t('journalContents.priceEstimate.service'), value: text.service?.name },
        ])
    }

    return { tooltip }
}
