<template>
    <div>
        <form @submit.prevent="submitForm()" id="formPlannedDelivery" data-testid="planned-delivery-form">
            <Alert type="danger" :text="props?.error?.message"
                v-if="props.error?.message && props.error.message.length > 0" />
            <div class="grid grid-cols-1 gap-y-4">
                <!-- 1. Period first: it drives the suggested amounts below. -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div class="space-y-1">
                        <FormLabel for="planned_delivery_period_start" :label="$t('citizens.medicineJournals.plannedDelivery.periodStart')" />
                        <FormDateField id="planned_delivery_period_start" name="planned_delivery_period_start"
                            :placeholder="$t('citizens.medicineJournals.plannedDelivery.periodStart')"
                            v-model="state.periodStart" />
                        <FormError v-if="state.touched && !state.periodStart"
                            :error="`${t('validation.thisFieldIsRequired')}.`" />
                        <FormError :error="props?.error?.errors?.period_start?.[0]" />
                    </div>
                    <div class="space-y-1">
                        <FormLabel for="planned_delivery_period_end" :label="$t('citizens.medicineJournals.plannedDelivery.periodEnd')" />
                        <FormDateField id="planned_delivery_period_end" name="planned_delivery_period_end"
                            :placeholder="$t('citizens.medicineJournals.plannedDelivery.periodEnd')"
                            v-model="state.periodEnd" />
                        <FormError v-if="state.touched && !state.periodEnd"
                            :error="`${t('validation.thisFieldIsRequired')}.`" />
                        <FormError v-else-if="periodEndBeforeStart"
                            :error="$t('citizens.medicineJournals.plannedDelivery.periodEndBeforeStart')" />
                        <FormError :error="props?.error?.errors?.period_end?.[0]" />
                    </div>
                </div>

                <!-- 2. Medicines with their (pre-filled) amounts -->
                <div class="space-y-2">
                    <div class="flex items-center justify-between">
                        <FormLabel for="planned_delivery_medicines" :label="$t('citizens.medicineJournals.plannedDelivery.medicines')" />
                        <button type="button" class="text-xs text-primary hover:underline" @click="toggleAll"
                            data-testid="planned-delivery-toggle-all">
                            {{ allSelected ? $t('citizens.medicineJournals.page.deselectAll') : $t('citizens.medicineJournals.page.selectAll') }}
                        </button>
                    </div>
                    <p class="text-xs text-gray-500 flex items-center gap-1">
                        <Icon name="ph:magic-wand" class="size-3.5" />
                        {{ $t('citizens.medicineJournals.plannedDelivery.suggestedHint') }}
                    </p>
                    <div class="rounded-xl border border-gray-200 divide-y divide-gray-100 max-h-80 overflow-y-auto">
                        <div v-for="medicine in selectableMedicines" :key="medicine.uuid"
                            class="flex items-center gap-3 px-3 py-2"
                            :class="isSelected(medicine.uuid) ? 'bg-primary/5' : ''"
                            :data-testid="`planned-delivery-row-${medicine.uuid}`">
                            <button type="button" class="flex items-center gap-1 flex-1 min-w-0 text-left"
                                @click="toggleMedicine(medicine.uuid)">
                                <FormCheckbox :id="`planned_delivery_med_${medicine.uuid}`" :value="isSelected(medicine.uuid)"
                                    class="pointer-events-none shrink-0" />
                                <span class="min-w-0">
                                    <span class="block text-sm font-medium text-gray-900 truncate">
                                        {{ getMedicineName(medicine) }}
                                        <span v-if="medicine.strength" class="font-normal text-gray-500">{{ medicine.strength }}{{ medicine?.mass_unit?.name ? ' ' + medicine.mass_unit.name : '' }}</span>
                                        <span v-if="medicine.is_pn_medicine" class="ml-1 text-xxs px-1.5 py-0.5 rounded bg-amber-100 text-amber-700">PN</span>
                                    </span>
                                    <span class="block text-xs text-gray-500">
                                        {{ $t('citizens.medicineJournals.plannedDelivery.stock') }}: {{ medicine.current_stocks ?? 0 }}
                                    </span>
                                </span>
                            </button>
                            <div class="w-28 shrink-0" v-if="isSelected(medicine.uuid)">
                                <FormNumberField :name="`planned_delivery_amount_${medicine.uuid}`"
                                    :placeholder="medicine.is_pn_medicine ? $t('citizens.medicineJournals.plannedDelivery.pnNoSuggestion') : $t('citizens.medicineJournals.plannedDelivery.amount')"
                                    :min="0" :modelValue="state.amounts[medicine.uuid] ?? ''"
                                    @update:modelValue="(v: string) => setAmount(medicine.uuid, v)" />
                            </div>
                            <div class="w-full basis-full" v-if="isSelected(medicine.uuid) && exceedsStock(medicine)">
                                <FormError :error="$t('citizens.medicineJournals.plannedDelivery.amountExceedsStock')" />
                            </div>
                        </div>
                    </div>
                    <FormError v-if="state.touched && selectedUuids.length === 0"
                        :error="$t('citizens.medicineJournals.plannedDelivery.selectAtLeastOne')" />
                    <FormError v-else-if="state.touched && missingAmount"
                        :error="`${t('validation.thisFieldIsRequired')}.`" />
                </div>

                <!-- 3. Who and why -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div class="space-y-1">
                        <FormLabel for="planned_delivery_recipient" :label="$t('citizens.medicineJournals.plannedDelivery.recipient')" />
                        <FormTextField id="planned_delivery_recipient" name="planned_delivery_recipient" :maxLength="255"
                            :placeholder="$t('citizens.medicineJournals.plannedDelivery.recipientPlaceholder')"
                            v-model="state.recipient" />
                        <FormError :error="props?.error?.errors?.recipient?.[0]" />
                    </div>
                    <div class="space-y-1">
                        <FormLabel for="planned_delivery_purpose" :label="$t('citizens.medicineJournals.plannedDelivery.purposeLabel')" />
                        <FormSelect id="planned_delivery_purpose" :options="purposeOptions" v-model="state.purpose"
                            :placeholder="$t('citizens.medicineJournals.plannedDelivery.purposeNone')" />
                        <FormError :error="props?.error?.errors?.purpose?.[0]" />
                    </div>
                </div>

                <div class="space-y-1">
                    <FormLabel for="planned_delivery_comment" :label="$t('citizens.medicineJournals.history.form.comment')" />
                    <FormTextArea id="planned_delivery_comment" name="planned_delivery_comment"
                        :placeholder="$t('citizens.medicineJournals.history.form.comment')"
                        v-model="state.comment" />
                    <FormError :error="props?.error?.errors?.comment?.[0]" />
                </div>
            </div>
            <div class="mt-6">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <FormButton type="button" buttonStyle="cancel" @click="emit('closeModal')">
                        {{ $t('cancel') }}
                    </FormButton>
                    <FormButton type="submit" buttonStyle="primary" class="w-full" :disabled="!canSubmit"
                        data-testid="planned-delivery-save">
                        {{ $t('save') }}
                    </FormButton>
                </div>
            </div>
        </form>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from "vue-i18n"
import { medicinePlannedDeliveryService } from '@/components/api/user/MedicinePlannedDeliveryService'
import { plannedDeliveryPurposes, defaultWeekendPeriod } from '@/utils/plannedDelivery'

const props = defineProps({
    error: {
        type: Object,
        required: false,
    },
    medicines: {
        type: Array,
        default: () => [],
    },
    preselectedMedicineUuid: {
        type: String,
        default: null,
    },
    preselectedMedicineUuids: {
        type: Array,
        default: () => [],
    },
})
const emit = defineEmits(['closeModal', 'submitForm'])
const { t } = useI18n()
const language = useI18n()

const defaults = defaultWeekendPeriod(new Date())

const state = reactive({
    selected: [] as string[],
    amounts: {} as Record<string, string>,
    // Amounts the user typed themselves - a new suggestion never overwrites them.
    edited: {} as Record<string, boolean>,
    periodStart: defaults.start,
    periodEnd: defaults.end,
    recipient: '',
    purpose: null as string | null,
    comment: '',
    touched: false,
})

function initialSelection(): string[] {
    const fromList = (props.preselectedMedicineUuids ?? []) as string[]
    if (fromList.length) return [...fromList]
    return props.preselectedMedicineUuid ? [props.preselectedMedicineUuid] : []
}

state.selected = initialSelection()

watch(() => [props.preselectedMedicineUuid, props.preselectedMedicineUuids], () => {
    state.selected = initialSelection()
})

function getMedicineName(medicine: any): string {
    const locale = language.locale.value
    if (locale === 'en') return medicine?.medicine?.en_name ?? medicine?.medicine?.dk_name ?? ''
    if (locale === 'no') return medicine?.medicine?.no_name ?? medicine?.medicine?.dk_name ?? ''
    if (locale === 'sv') return medicine?.medicine?.sv_name ?? medicine?.medicine?.dk_name ?? ''
    return medicine?.medicine?.dk_name ?? ''
}

const selectableMedicines = computed(() =>
    ((props.medicines ?? []) as any[]).filter((m: any) => !m.is_deactivated && !m.is_draft)
)

const selectedUuids = computed(() =>
    state.selected.filter((uuid) => selectableMedicines.value.some((m: any) => m.uuid === uuid))
)

const allSelected = computed(() =>
    selectableMedicines.value.length > 0 && selectedUuids.value.length === selectableMedicines.value.length
)

const purposeOptions = computed(() =>
    plannedDeliveryPurposes.map((p) => ({ value: p, label: t(`citizens.medicineJournals.plannedDelivery.purpose.${p}`) }))
)

function isSelected(uuid: string) {
    return state.selected.includes(uuid)
}

function toggleMedicine(uuid: string) {
    if (isSelected(uuid)) {
        state.selected = state.selected.filter((u) => u !== uuid)
    } else {
        state.selected = [...state.selected, uuid]
    }
}

function toggleAll() {
    state.selected = allSelected.value ? [] : selectableMedicines.value.map((m: any) => m.uuid)
}

function setAmount(uuid: string, value: string) {
    state.amounts[uuid] = value
    state.edited[uuid] = true
}

function exceedsStock(medicine: any) {
    const amount = state.amounts[medicine.uuid]
    if (amount === '' || amount === undefined || amount === null) return false
    const stock = Number(medicine?.current_stocks ?? 0)
    return Number(amount) > stock
}

const periodEndBeforeStart = computed(() => {
    if (!state.periodStart || !state.periodEnd) return false
    return state.periodEnd < state.periodStart
})

// ─── Suggested amounts ────────────────────────────────────────
let suggestTimer: ReturnType<typeof setTimeout> | null = null
let suggestRequest = 0

async function loadSuggestions() {
    const uuids = selectedUuids.value.filter((uuid) => !state.edited[uuid])
    if (!uuids.length || !state.periodStart || !state.periodEnd || periodEndBeforeStart.value) return
    const requestId = ++suggestRequest
    try {
        const response = await medicinePlannedDeliveryService.suggest({
            period_start: state.periodStart,
            period_end: state.periodEnd,
            citizen_medicine_uuids: uuids,
        })
        if (requestId !== suggestRequest) return
        for (const row of response?.data ?? []) {
            if (state.edited[row.citizen_medicine_uuid]) continue
            if (row.suggested_amount === null || row.suggested_amount === undefined) continue
            state.amounts[row.citizen_medicine_uuid] = String(row.suggested_amount)
        }
    } catch {
        // A suggestion is a convenience: the amounts can still be typed.
    }
}

function scheduleSuggestions() {
    if (suggestTimer) clearTimeout(suggestTimer)
    suggestTimer = setTimeout(loadSuggestions, 250)
}

watch(() => [state.periodStart, state.periodEnd], scheduleSuggestions)
watch(() => selectedUuids.value.join(','), scheduleSuggestions, { immediate: true })

const missingAmount = computed(() =>
    selectedUuids.value.some((uuid) => !state.amounts[uuid] || Number(state.amounts[uuid]) <= 0)
)

const anyExceedsStock = computed(() =>
    selectableMedicines.value.some((m: any) => isSelected(m.uuid) && exceedsStock(m))
)

const canSubmit = computed(() =>
    selectedUuids.value.length > 0 &&
    !missingAmount.value &&
    !!state.periodStart &&
    !!state.periodEnd &&
    !anyExceedsStock.value &&
    !periodEndBeforeStart.value
)

function submitForm() {
    state.touched = true
    if (!canSubmit.value) return
    emit('submitForm', {
        period_start: state.periodStart,
        period_end: state.periodEnd,
        recipient: state.recipient || null,
        purpose: state.purpose || null,
        comment: state.comment || null,
        items: selectedUuids.value.map((uuid) => ({
            citizen_medicine_uuid: uuid,
            amount: state.amounts[uuid],
        })),
    })
}
</script>
