<template>
    <div>
        <Modal size="lg" :title="$t('citizens.medicineJournals.newPlannedDeliveries')" :show="props.isModalOpen"
            @close="closeModal">
            <template #modal-body>
                <LoadingSpinner :isActive="state.isLoading">
                    <div class="space-y-3" data-testid="planned-deliveries-list">
                        <div v-if="!state.isLoading && !sortedDeliveries.length"
                            class="border-2 border-dashed border-gray-200 rounded-xl flex items-center justify-center py-10 text-sm text-gray-400">
                            {{ $t('citizens.medicineJournals.plannedDelivery.noDeliveries') }}
                        </div>

                        <div v-for="delivery in sortedDeliveries" :key="delivery.uuid"
                            class="rounded-xl border border-gray-200 overflow-hidden"
                            :data-testid="`planned-delivery-${delivery.uuid}`">
                            <!-- Header -->
                            <div class="flex flex-wrap items-start justify-between gap-2 px-4 py-3 bg-gray-50 border-b border-gray-100">
                                <div class="min-w-0">
                                    <div class="flex items-center gap-2 flex-wrap">
                                        <p class="text-sm font-semibold text-gray-900">{{ getMedicineName(delivery) }}</p>
                                        <span :class="['text-xxs px-2 py-0.5 rounded-full font-medium', phaseClass(delivery)]">
                                            {{ $t(`citizens.medicineJournals.plannedDelivery.${phase(delivery)}`) }}
                                        </span>
                                        <span v-if="delivery.purpose"
                                            class="text-xxs px-2 py-0.5 rounded-full font-medium bg-purple-100 text-purple-700">
                                            {{ $t(`citizens.medicineJournals.plannedDelivery.purpose.${delivery.purpose}`) }}
                                        </span>
                                    </div>
                                    <p class="text-xs text-gray-600 mt-0.5">
                                        {{ formatDateToReadable(delivery.period_start) }} – {{ formatDateToReadable(delivery.period_end) }}
                                        <template v-if="delivery.recipient">
                                            · {{ $t('citizens.medicineJournals.plannedDelivery.recipient') }}: <span class="font-medium">{{ delivery.recipient }}</span>
                                        </template>
                                    </p>
                                </div>
                                <div class="flex items-center gap-2 shrink-0">
                                    <button v-if="canAdjust" type="button" @click="startAdjust(delivery)"
                                        class="text-xs flex items-center gap-1 px-2 py-1 rounded-md border border-gray-200 text-gray-600 hover:bg-white hover:text-primary"
                                        :data-testid="`planned-delivery-adjust-${delivery.uuid}`">
                                        <Icon name="ph:pencil-simple" class="size-3.5" />
                                        {{ $t('citizens.medicineJournals.plannedDelivery.adjust') }}
                                    </button>
                                    <button type="button" @click="toggleHistory(delivery.uuid)"
                                        class="text-xs flex items-center gap-1 px-2 py-1 rounded-md border border-gray-200 text-gray-600 hover:bg-white hover:text-primary"
                                        :data-testid="`planned-delivery-history-${delivery.uuid}`">
                                        <Icon name="ph:clock-counter-clockwise" class="size-3.5" />
                                        {{ $t('citizens.medicineJournals.plannedDelivery.history') }}
                                        <span class="text-gray-400">({{ delivery.adjustments?.length ?? 0 }})</span>
                                    </button>
                                </div>
                            </div>

                            <!-- Amounts -->
                            <div class="grid grid-cols-3 gap-2 px-4 py-3 text-center">
                                <div>
                                    <p class="text-xxs uppercase tracking-wide text-gray-400">{{ $t('citizens.medicineJournals.plannedDelivery.delivered') }}</p>
                                    <p class="text-sm font-semibold text-gray-800">{{ fmt(delivery.amount) }}</p>
                                </div>
                                <div>
                                    <p class="text-xxs uppercase tracking-wide text-gray-400">{{ $t('citizens.medicineJournals.plannedDelivery.returned') }}</p>
                                    <p class="text-sm font-semibold" :class="delivery.returned_amount > 0 ? 'text-green-700' : 'text-gray-400'">
                                        {{ fmt(delivery.returned_amount) }}
                                    </p>
                                </div>
                                <div>
                                    <p class="text-xxs uppercase tracking-wide text-gray-400">{{ $t('citizens.medicineJournals.plannedDelivery.net') }}</p>
                                    <p class="text-sm font-semibold text-gray-800" data-testid="planned-delivery-net">{{ fmt(delivery.net_amount) }}</p>
                                </div>
                            </div>
                            <p v-if="delivery.comment" class="px-4 pb-3 -mt-1 text-xs text-gray-500 italic">"{{ delivery.comment }}"</p>

                            <!-- Adjust form -->
                            <form v-if="state.adjusting === delivery.uuid" @submit.prevent="saveAdjustment(delivery)"
                                class="border-t border-gray-100 bg-primary/5 px-4 py-4 space-y-3"
                                data-testid="planned-delivery-adjust-form">
                                <p class="text-sm font-semibold text-gray-800">{{ $t('citizens.medicineJournals.plannedDelivery.adjustTitle') }}</p>
                                <Alert type="danger" :text="state.error?.message" v-if="state.error?.message" />
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div class="space-y-1">
                                        <FormLabel for="adjust_period_end" :label="$t('citizens.medicineJournals.plannedDelivery.returnedEarly')" />
                                        <FormDateField id="adjust_period_end" name="adjust_period_end" v-model="state.form.periodEnd" />
                                        <p class="text-xxs text-gray-500">{{ $t('citizens.medicineJournals.plannedDelivery.returnedEarlyHint') }}</p>
                                        <FormError v-if="state.form.periodEnd && state.form.periodEnd < delivery.period_start"
                                            :error="$t('citizens.medicineJournals.plannedDelivery.periodEndBeforeStart')" />
                                        <FormError :error="state.error?.errors?.period_end?.[0]" />
                                    </div>
                                    <div class="space-y-1">
                                        <FormLabel for="adjust_returned_amount" :label="$t('citizens.medicineJournals.plannedDelivery.returnedAmount')" />
                                        <FormNumberField name="adjust_returned_amount" :min="0" v-model="state.form.returnedAmount" />
                                        <p class="text-xxs text-gray-500">{{ $t('citizens.medicineJournals.plannedDelivery.returnedAmountHint') }}</p>
                                        <FormError v-if="returnedExceeds(delivery)"
                                            :error="$t('citizens.medicineJournals.plannedDelivery.returnedExceedsAmount')" />
                                        <FormError :error="state.error?.errors?.returned_amount?.[0]" />
                                    </div>
                                    <div class="space-y-1">
                                        <FormLabel for="adjust_recipient" :label="$t('citizens.medicineJournals.plannedDelivery.recipient')" />
                                        <FormTextField id="adjust_recipient" name="adjust_recipient" :maxLength="255" v-model="state.form.recipient" />
                                    </div>
                                    <div class="space-y-1">
                                        <FormLabel for="adjust_purpose" :label="$t('citizens.medicineJournals.plannedDelivery.purposeLabel')" />
                                        <FormSelect id="adjust_purpose" :options="purposeOptions" v-model="state.form.purpose"
                                            :placeholder="$t('citizens.medicineJournals.plannedDelivery.purposeNone')" />
                                    </div>
                                </div>
                                <div class="space-y-1">
                                    <FormLabel for="adjust_comment" :label="$t('citizens.medicineJournals.plannedDelivery.adjustComment')" />
                                    <FormTextArea id="adjust_comment" name="adjust_comment" v-model="state.form.comment" />
                                </div>
                                <div class="grid grid-cols-2 gap-3">
                                    <FormButton type="button" buttonStyle="cancel" @click="state.adjusting = null">
                                        {{ $t('cancel') }}
                                    </FormButton>
                                    <FormButton type="submit" buttonStyle="primary" :disabled="!canSaveAdjustment(delivery)"
                                        data-testid="planned-delivery-adjust-save">
                                        {{ $t('save') }}
                                    </FormButton>
                                </div>
                            </form>

                            <!-- Audit log -->
                            <div v-if="state.openHistory.includes(delivery.uuid)"
                                class="border-t border-gray-100 px-4 py-3 space-y-3" data-testid="planned-delivery-audit">
                                <div v-for="entry in delivery.adjustments" :key="entry.uuid" class="flex gap-3">
                                    <div :class="['mt-1 size-2 rounded-full shrink-0', entry.action === 'created' ? 'bg-purple-500' : 'bg-amber-500']"></div>
                                    <div class="min-w-0 flex-1">
                                        <p class="text-xs text-gray-800">
                                            <span class="font-semibold">
                                                {{ entry.action === 'created'
                                                    ? $t('citizens.medicineJournals.plannedDelivery.createdAction')
                                                    : $t('citizens.medicineJournals.plannedDelivery.adjustedAction') }}
                                            </span>
                                            <span class="text-gray-500">
                                                · {{ formatDateTimeToReadable(entry.created_at) }}
                                                <template v-if="entry.user">
                                                    {{ $t('citizens.medicineJournals.plannedDelivery.by') }} {{ entry.user.firstname }} {{ entry.user.lastname }}
                                                </template>
                                            </span>
                                        </p>
                                        <ul class="mt-1 space-y-0.5">
                                            <li v-for="(change, field) in visibleChanges(entry)" :key="field" class="text-xs text-gray-600">
                                                {{ $t(`citizens.medicineJournals.plannedDelivery.field.${field}`) }}:
                                                <template v-if="entry.action === 'adjusted'">
                                                    <span class="line-through text-gray-400">{{ formatValue(String(field), change.old) }}</span>
                                                    →
                                                </template>
                                                <span class="font-medium text-gray-800">{{ formatValue(String(field), change.new) }}</span>
                                            </li>
                                        </ul>
                                        <p v-if="entry.comment" class="text-xs text-gray-500 italic mt-1">"{{ entry.comment }}"</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </LoadingSpinner>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import { medicinePlannedDeliveryService } from '@/components/api/user/MedicinePlannedDeliveryService'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { useNumberFormatter } from '@/composables/numberFormatter'
import { usePermissions } from '@/composables/usePermissions'
import { useAlert } from '@/composables/alert'
import { useI18n } from "vue-i18n"
import {
    plannedDeliveryAdjustmentPayload,
    plannedDeliveryPhase,
    plannedDeliveryPurposes,
    sortPlannedDeliveries,
} from '@/utils/plannedDelivery'

const props = defineProps({
    isModalOpen: { type: Boolean, required: true },
    citizenUuid: { type: String, required: true },
})
const emit = defineEmits(['close', 'refreshMedicines'])

const { t } = useI18n()
const language = useI18n()
const { formatDateToReadable, formatDateTimeToReadable } = useDatetimeFormatter()
const { formatNumber } = useNumberFormatter()
const { isAtLeast, can } = usePermissions()
const { successAlert } = useAlert()

const state = reactive({
    deliveries: [] as any[],
    isLoading: false,
    adjusting: null as string | null,
    openHistory: [] as string[],
    error: {} as any,
    form: {
        recipient: '',
        purpose: null as string | null,
        periodEnd: '',
        returnedAmount: '0',
        comment: '',
    },
})

const canAdjust = computed(() => isAtLeast('Admin') || can('create_citizen_medicine') || can('update_citizen_medicine'))

function todayIso() {
    const d = new Date()
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const sortedDeliveries = computed(() => sortPlannedDeliveries(state.deliveries, todayIso()))

const purposeOptions = computed(() =>
    plannedDeliveryPurposes.map((p) => ({ value: p, label: t(`citizens.medicineJournals.plannedDelivery.purpose.${p}`) }))
)

function phase(delivery: any) {
    return plannedDeliveryPhase(delivery, todayIso())
}

function phaseClass(delivery: any) {
    const p = phase(delivery)
    if (p === 'active') return 'bg-green-100 text-green-700'
    if (p === 'upcoming') return 'bg-blue-100 text-blue-700'
    return 'bg-gray-100 text-gray-600'
}

function getMedicineName(delivery: any): string {
    const medicine = delivery?.citizen_medicine?.medicine
    const locale = language.locale.value
    const name = locale === 'en' ? medicine?.en_name
        : locale === 'no' ? medicine?.no_name
            : locale === 'sv' ? medicine?.sv_name
                : medicine?.dk_name
    const strength = delivery?.citizen_medicine?.strength
    return `${name ?? medicine?.dk_name ?? ''}${strength ? ' ' + strength : ''}`
}

function fmt(value: any) {
    return formatNumber(language.locale.value, value ?? 0)
}

function formatValue(field: string, value: any): string {
    if (value === null || value === undefined || value === '') return '–'
    if (field === 'purpose') return t(`citizens.medicineJournals.plannedDelivery.purpose.${value}`)
    if (field === 'period_start' || field === 'period_end') return formatDateToReadable(value)
    if (field === 'amount' || field === 'returned_amount') return fmt(value)
    return String(value)
}

// MySQL's JSON column does not keep key order, so fields are shown in a fixed
// order. The 'created' row lists every initial field; empty ones are noise there.
const AUDIT_FIELD_ORDER = ['amount', 'period_start', 'period_end', 'recipient', 'purpose', 'returned_amount']

function visibleChanges(entry: any) {
    const changes = entry?.changes ?? {}
    return Object.fromEntries(
        AUDIT_FIELD_ORDER
            .filter((field) => field in changes)
            .filter((field) => entry.action !== 'created' || (changes[field]?.new !== null && changes[field]?.new !== ''))
            .map((field) => [field, changes[field]])
    )
}

async function fetchDeliveries() {
    state.isLoading = true
    try {
        const response = await medicinePlannedDeliveryService.listForCitizen(props.citizenUuid)
        state.deliveries = response?.data ?? []
    } catch {
        state.deliveries = []
    }
    state.isLoading = false
}

watch(() => props.isModalOpen, (open) => {
    if (open) {
        state.adjusting = null
        state.openHistory = []
        fetchDeliveries()
    }
}, { immediate: true })

function toggleHistory(uuid: string) {
    state.openHistory = state.openHistory.includes(uuid)
        ? state.openHistory.filter((u) => u !== uuid)
        : [...state.openHistory, uuid]
}

function startAdjust(delivery: any) {
    state.error = {}
    state.adjusting = delivery.uuid
    state.form = {
        recipient: delivery.recipient ?? '',
        purpose: delivery.purpose ?? null,
        periodEnd: delivery.period_end,
        returnedAmount: String(delivery.returned_amount ?? 0),
        comment: '',
    }
}

function returnedExceeds(delivery: any) {
    return Number(state.form.returnedAmount || 0) > Number(delivery.amount)
}

function adjustmentPayload(delivery: any) {
    return plannedDeliveryAdjustmentPayload(delivery, state.form)
}

function canSaveAdjustment(delivery: any) {
    return Object.keys(adjustmentPayload(delivery)).length > 0
        && !returnedExceeds(delivery)
        && !(state.form.periodEnd && state.form.periodEnd < delivery.period_start)
}

async function saveAdjustment(delivery: any) {
    if (!canSaveAdjustment(delivery)) return
    state.error = {}
    state.isLoading = true
    try {
        const response = await medicinePlannedDeliveryService.adjust(delivery.uuid, adjustmentPayload(delivery))
        if (response?.data) {
            const index = state.deliveries.findIndex((d) => d.uuid === delivery.uuid)
            if (index !== -1) state.deliveries[index] = response.data
            state.adjusting = null
            if (!state.openHistory.includes(delivery.uuid)) state.openHistory = [...state.openHistory, delivery.uuid]
            emit('refreshMedicines')
            successAlert(`${t('alert.success')}!`, `${t('citizens.medicineJournals.plannedDelivery.alert.successfullyAdjusted')}.`)
        }
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}

function closeModal() {
    state.adjusting = null
    emit('close')
}
</script>
