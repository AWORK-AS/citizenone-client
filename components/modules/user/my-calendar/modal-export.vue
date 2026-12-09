<template>
    <div>
        <!-- Roadmap #190: the calendar for a period as PDF (print), Excel or a calendar file. -->
        <Modal size="md" :title="$t('calendar.export.title')" :show="props.isModalOpen" @close="closeModal">
            <template #modal-body>
                <div data-testid="calendar-export-modal">
                    <Alert type="danger" :text="state.error" v-if="state.error" class="mb-3" />

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div class="space-y-1">
                            <FormLabel for="export_start_date" :label="$t('calendar.export.from')" />
                            <FormDateField id="export_start_date" name="export_start_date" v-model="state.start_date"
                                :placeholder="$t('calendar.export.from')" />
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="export_end_date" :label="$t('calendar.export.to')" />
                            <FormDateField id="export_end_date" name="export_end_date" v-model="state.end_date"
                                :placeholder="$t('calendar.export.to')" :minDate="state.start_date || undefined" />
                        </div>
                    </div>
                    <p v-if="periodMessage" class="mt-2 text-sm text-red-600" data-testid="calendar-export-period-error">
                        {{ periodMessage }}
                    </p>

                    <!-- The filters on in the calendar: the file holds what the calendar shows. -->
                    <div class="mt-4">
                        <p class="text-sm font-medium text-gray-700">{{ $t('calendar.export.whichEvents') }}</p>
                        <div class="mt-2 flex flex-wrap gap-2" data-testid="calendar-export-filters">
                            <span v-for="(chip, index) in props.chips" :key="index"
                                class="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                                <Icon :name="chip.icon || 'ph:funnel'" class="h-3.5 w-3.5" aria-hidden="true" />
                                {{ chip.label }}
                            </span>
                            <span v-if="!props.chips.length" class="text-xs text-gray-500">
                                {{ $t('calendar.export.allVisible') }}
                            </span>
                        </div>
                    </div>

                    <fieldset class="mt-4">
                        <legend class="text-sm font-medium text-gray-700">{{ $t('calendar.export.format') }}</legend>
                        <div class="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <label v-for="option in formatOptions" :key="option.value"
                                class="flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm transition-colors"
                                :class="state.format === option.value ? 'border-primary bg-primary/5' : 'border-gray-200 hover:bg-gray-50'">
                                <input type="radio" name="export_format" :value="option.value" v-model="state.format"
                                    class="mt-0.5 text-primary focus:ring-primary" :data-testid="`calendar-export-format-${option.value}`" />
                                <span>
                                    <span class="flex items-center gap-1 font-semibold text-gray-900">
                                        <Icon :name="option.icon" class="h-4 w-4" aria-hidden="true" />
                                        {{ option.label }}
                                    </span>
                                    <span class="block text-xs text-gray-500">{{ option.help }}</span>
                                </span>
                            </label>
                        </div>
                    </fieldset>

                    <label class="mt-4 flex items-center gap-2 text-sm text-gray-700">
                        <input type="checkbox" v-model="state.include_description" class="rounded text-primary focus:ring-primary"
                            data-testid="calendar-export-description" />
                        {{ $t('calendar.export.includeDescription') }}
                    </label>

                    <div class="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                        <FormButton v-if="state.format === 'pdf'" type="button" buttonStyle="secondary" :disabled="!canExport"
                            data-testid="calendar-export-print" @click="run('print')">
                            <template #icon-left>
                                <Icon :name="state.busy === 'print' ? 'ph:spinner' : 'ph:printer'" class="h-4 w-4"
                                    :class="state.busy === 'print' && 'animate-spin'" aria-hidden="true" />
                            </template>
                            {{ $t('calendar.export.print') }}
                        </FormButton>
                        <FormButton type="button" buttonStyle="primary" :disabled="!canExport"
                            data-testid="calendar-export-download" @click="run('download')">
                            <template #icon-left>
                                <Icon :name="state.busy === 'download' ? 'ph:spinner' : 'ph:download-simple'" class="h-4 w-4"
                                    :class="state.busy === 'download' && 'animate-spin'" aria-hidden="true" />
                            </template>
                            {{ $t('calendar.export.download') }}
                        </FormButton>
                    </div>

                    <p class="mt-3 flex items-center gap-1.5 text-xs text-gray-400">
                        <Icon name="ph:info" class="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                        {{ $t('calendar.export.personalData') }}
                    </p>
                </div>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import { useI18n } from 'vue-i18n'
import { myCalendarService } from '@/components/api/user/MyCalendarService'
import {
    exportParams,
    fallbackFileName,
    fileNameFromDisposition,
    maxDaysFor,
    periodError,
    type ExportFormat,
    type ExportPeriod,
} from '@/utils/calendarExport'

const props = defineProps({
    isModalOpen: { type: Boolean, required: true },
    // The calendar list's filter params (department, citizen_uuid, employee_uuid, ...), as the page sends them.
    filters: { type: Object as PropType<Record<string, unknown>>, default: () => ({}) },
    // The active filters as the page shows them.
    chips: { type: Array as PropType<{ label: string, icon?: string }[]>, default: () => [] },
    // The period on screen.
    defaultPeriod: { type: Object as PropType<ExportPeriod>, required: true },
})
const emit = defineEmits(['close'])
const { t } = useI18n()

const state = reactive({
    start_date: '',
    end_date: '',
    format: 'pdf' as ExportFormat,
    include_description: false,
    busy: '' as '' | 'print' | 'download',
    error: '',
})

const formatOptions = computed(() => [
    { value: 'pdf', label: t('calendar.export.formats.pdf'), help: t('calendar.export.formats.pdfHelp'), icon: 'ph:file-pdf' },
    { value: 'xlsx', label: t('calendar.export.formats.xlsx'), help: t('calendar.export.formats.xlsxHelp'), icon: 'ph:microsoft-excel-logo' },
    { value: 'ics', label: t('calendar.export.formats.ics'), help: t('calendar.export.formats.icsHelp'), icon: 'ph:calendar-plus' },
])

const periodMessage = computed(() => {
    const key = periodError({ start_date: state.start_date, end_date: state.end_date }, state.format)
    return key && key !== 'calendar.export.periodRequired' ? t(key, { days: maxDaysFor(state.format) }) : ''
})

const canExport = computed(() =>
    !state.busy && !periodError({ start_date: state.start_date, end_date: state.end_date }, state.format))

watch(() => props.isModalOpen, (open: boolean) => {
    if (!open) return
    state.start_date = props.defaultPeriod.start_date
    state.end_date = props.defaultPeriod.end_date
    state.error = ''
    state.busy = ''
}, { immediate: true })

async function run(action: 'print' | 'download') {
    if (!canExport.value) return
    state.error = ''
    state.busy = action

    // Opened at the click, before the wait, or the browser blocks it as a pop-up.
    const printWindow = action === 'print' ? window.open('', '_blank') : null
    let headers: Headers | null = null

    try {
        const blob = await myCalendarService.exportCalendar(
            exportParams(props.filters, {
                start_date: state.start_date,
                end_date: state.end_date,
                format: state.format,
                include_description: state.include_description,
            }),
            (responseHeaders: Headers) => { headers = responseHeaders },
        )
        if (!blob) throw new Error(t('calendar.export.error'))

        const period = { start_date: state.start_date, end_date: state.end_date }
        const fileName = fileNameFromDisposition((headers as Headers | null)?.get('content-disposition')) || fallbackFileName(period, state.format)
        const typed = action === 'print' ? new Blob([blob], { type: 'application/pdf' }) : blob
        const url = URL.createObjectURL(typed)

        if (printWindow) {
            printWindow.location.href = url
        } else {
            const link = document.createElement('a')
            link.href = url
            link.download = fileName
            document.body.appendChild(link)
            link.click()
            link.remove()
        }
        setTimeout(() => URL.revokeObjectURL(url), 60000)
        closeModal()
    } catch (error: any) {
        printWindow?.close()
        state.error = error?.status === 429 ? t('calendar.export.tooManyRequests') : (error?.message || t('calendar.export.error'))
    } finally {
        state.busy = ''
    }
}

function closeModal() {
    emit('close')
}
</script>
