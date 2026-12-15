<template>
    <!-- Roadmap #507: given medicine for chosen citizens, medicines and a period, as Excel/CSV. -->
    <Modal size="md" :title="$t('givenMedicineExport.title')" :show="props.isModalOpen" @close="closeModal" allowOverflow>
        <template #modal-body>
            <div data-testid="given-medicine-export-modal" class="space-y-4">
                <Alert type="danger" :text="state.error" v-if="state.error" />

                <p class="text-sm text-gray-600">{{ $t('givenMedicineExport.description') }}</p>

                <div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div class="space-y-1">
                            <FormLabel for="given_export_from" :label="$t('givenMedicineExport.from')" />
                            <FormDateField id="given_export_from" name="given_export_from" v-model="state.from"
                                :placeholder="$t('givenMedicineExport.from')" />
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="given_export_to" :label="$t('givenMedicineExport.to')" />
                            <FormDateField id="given_export_to" name="given_export_to" v-model="state.to"
                                :placeholder="$t('givenMedicineExport.to')" />
                        </div>
                    </div>
                    <p v-if="periodMessage" class="mt-1 text-xs text-red-600" data-testid="given-export-period-error">{{ periodMessage }}</p>
                </div>

                <div class="space-y-1" data-testid="given-export-citizens">
                    <p class="text-sm font-medium text-gray-700">{{ $t('givenMedicineExport.citizens') }}</p>
                    <FormCitizenPicker v-if="props.isModalOpen && !state.isCitizensLoading" id="given_export_citizens"
                        :options="state.citizenOptions" v-model="state.citizenUuids" />
                    <p v-if="state.isCitizensLoading" class="text-xs text-gray-400">{{ $t('givenMedicineExport.loading') }}</p>
                </div>

                <div class="space-y-1" data-testid="given-export-medicines">
                    <FormLabel for="given_export_medicines" :label="$t('givenMedicineExport.medicines')" />
                    <template v-if="onlyThisCitizen">
                        <FormSelectMultiple id="given_export_medicines" v-model="state.medicineUuids"
                            :options="state.medicineOptions" :loading="state.isMedicinesLoading" appendToBody
                            :placeholder="$t('givenMedicineExport.allMedicines')" />
                        <p class="text-xs text-gray-400">{{ $t('givenMedicineExport.medicinesHint') }}</p>
                    </template>
                    <p v-else class="text-xs text-gray-500">{{ $t('givenMedicineExport.allMedicinesSeveral') }}</p>
                </div>

                <label class="flex items-start gap-x-2 text-sm text-gray-700 cursor-pointer">
                    <input type="checkbox" v-model="state.includeNotRegistered" data-testid="given-export-not-registered"
                        class="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
                    <span>
                        {{ $t('givenMedicineExport.includeNotRegistered') }}
                        <span class="block text-xs text-gray-400">{{ $t('givenMedicineExport.includeNotRegisteredHint') }}</span>
                    </span>
                </label>

                <fieldset>
                    <legend class="text-sm font-medium text-gray-700">{{ $t('givenMedicineExport.format') }}</legend>
                    <div class="mt-1 grid grid-cols-2 gap-2" role="radiogroup">
                        <button v-for="option in formats" :key="option.value" type="button" role="radio"
                            :aria-checked="state.format === option.value" :data-testid="`given-export-format-${option.value}`"
                            class="flex items-center justify-center gap-x-1.5 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors"
                            :class="state.format === option.value ? 'bg-primary text-white border-primary' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'"
                            @click="state.format = option.value">
                            <Icon :name="option.icon" class="h-4 w-4" aria-hidden="true" />
                            {{ option.label }}
                        </button>
                    </div>
                </fieldset>

                <FormButton type="button" buttonStyle="primary" class="w-full" :disabled="!canDownload"
                    data-testid="given-export-download" @click="download">
                    <template #icon-left>
                        <Icon :name="state.isDownloading ? 'ph:spinner' : 'ph:download-simple'" class="h-4 w-4"
                            :class="state.isDownloading && 'animate-spin'" aria-hidden="true" />
                    </template>
                    {{ state.isDownloading ? $t('givenMedicineExport.downloading') : $t('givenMedicineExport.download') }}
                </FormButton>

                <p class="flex items-start gap-1.5 text-xs text-gray-400">
                    <Icon name="ph:info" class="h-4 w-4 flex-shrink-0" aria-hidden="true" />
                    {{ $t('givenMedicineExport.personalData') }}
                </p>
            </div>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import moment from 'moment'
import { useI18n } from 'vue-i18n'
import { citizenService } from '@/components/api/user/CitizenService'
import { medicineJournalService } from '@/components/api/user/MedicineJournalService'
import { medicineHistoryService } from '@/components/api/user/MedicineHistoryService'
import { filenameFrom } from '@/composables/recordsExport'
import { defaultPeriod, exportParams, periodProblem, MAX_DAYS } from '@/utils/givenMedicineExport'
import type { GivenMedicineFormat } from '@/utils/givenMedicineExport'

const props = defineProps({
    isModalOpen: { type: Boolean, required: true },
    // The citizen whose medicine page this was opened from; chosen to begin with.
    citizenUuid: { type: String, required: true },
})
const emit = defineEmits(['close'])
const { t, locale } = useI18n()

const state = reactive({
    from: '',
    to: '',
    format: 'xlsx' as GivenMedicineFormat,
    citizenUuids: [] as string[],
    medicineUuids: [] as string[],
    includeNotRegistered: true,
    citizenOptions: [] as any[],
    medicineOptions: [] as { value: string, label: string }[],
    isCitizensLoading: false,
    isMedicinesLoading: false,
    isDownloading: false,
    error: '',
})

const formats = [
    { value: 'xlsx' as GivenMedicineFormat, label: 'Excel (.xlsx)', icon: 'ph:microsoft-excel-logo' },
    { value: 'csv' as GivenMedicineFormat, label: 'CSV', icon: 'ph:file-csv' },
]
// Medicines belong to one citizen, so they can only be picked while that one is all that is chosen.
const onlyThisCitizen = computed(() => state.citizenUuids.length === 1 && state.citizenUuids[0] === props.citizenUuid)
const problem = computed(() => periodProblem(state.from, state.to))
const periodMessage = computed(() => {
    if (problem.value === 'order') return t('givenMedicineExport.toBeforeFrom')
    if (problem.value === 'tooLong') return t('givenMedicineExport.tooLong', { days: MAX_DAYS })
    return ''
})
const canDownload = computed(() => !state.isDownloading && problem.value === '' && state.citizenUuids.length > 0)

watch(() => props.isModalOpen, (isOpen: boolean) => {
    if (!isOpen) return
    const period = defaultPeriod(moment().format('YYYY-MM-DD'))
    state.from = period.from
    state.to = period.to
    state.format = 'xlsx'
    state.citizenUuids = props.citizenUuid ? [props.citizenUuid] : []
    state.medicineUuids = []
    state.includeNotRegistered = true
    state.error = ''
    state.isDownloading = false
    fetchCitizens()
    fetchMedicines()
}, { immediate: true })

async function fetchCitizens() {
    state.isCitizensLoading = true
    try {
        const response = await citizenService.getAllCitizens({})
        state.citizenOptions = (response?.data ?? [])
            // The list starts with an "all citizens" row for filters; not a citizen.
            .filter((citizen: any) => citizen?.uuid && citizen.uuid !== 'all-citizens')
            .map((citizen: any) => ({
                value: citizen.uuid,
                label: `${citizen.firstname ?? ''} ${citizen.lastname ?? ''}`.trim(),
                pinned: !!citizen?.is_pinned,
                departments: citizen?.departments ?? [],
            }))
    } catch {
        state.citizenOptions = []
    }
    state.isCitizensLoading = false
}

function medicineName(medicine: any): string {
    const names = medicine?.medicine ?? {}
    const name = locale.value === 'en' ? names.en_name
        : locale.value === 'no' ? names.no_name
            : locale.value === 'sv' ? names.sv_name
                : names.dk_name
    return name || names.dk_name || names.en_name || ''
}

async function fetchMedicines() {
    state.medicineOptions = []
    if (!props.citizenUuid) return
    state.isMedicinesLoading = true
    try {
        // Active and inactive, the way the medicine page lists them without a filter.
        const response = await medicineJournalService.getMedicines({ citizen_uuid: props.citizenUuid, page_length: 500 })
        state.medicineOptions = (response?.data ?? [])
            .filter((medicine: any) => !medicine?.is_draft)
            .map((medicine: any) => ({
                value: medicine.uuid,
                label: [medicineName(medicine), medicine?.strength].filter(Boolean).join(' ') + (medicine?.is_pn_medicine ? ' (PN)' : ''),
            }))
            .sort((a: any, b: any) => a.label.localeCompare(b.label))
    } catch {
        state.medicineOptions = []
    }
    state.isMedicinesLoading = false
}

async function download() {
    if (!canDownload.value) return
    state.error = ''
    state.isDownloading = true
    let headers: Headers | null = null
    const params = exportParams({
        format: state.format,
        from: state.from,
        to: state.to,
        citizenUuids: state.citizenUuids,
        medicineUuids: onlyThisCitizen.value ? state.medicineUuids : [],
        includeNotRegistered: state.includeNotRegistered,
    })

    try {
        const blob = await medicineHistoryService.exportGivenMedicine(params, (h: Headers) => { headers = h })
        if (!blob) {
            state.error = t('givenMedicineExport.error')
            return
        }
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = filenameFrom((headers as Headers | null)?.get('content-disposition'), `given-medicine-${state.from}-${state.to}.${state.format}`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        setTimeout(() => URL.revokeObjectURL(url), 60000)
        closeModal()
    } catch (error: any) {
        state.error = firstError(error) || t('givenMedicineExport.error')
    } finally {
        state.isDownloading = false
    }
}

function firstError(error: any): string {
    const errors = error?.errors
    if (errors && typeof errors === 'object') {
        const first = Object.values(errors)[0] as any
        if (Array.isArray(first) && first[0]) return String(first[0])
    }
    return error?.message || ''
}

function closeModal() {
    emit('close')
}
</script>
