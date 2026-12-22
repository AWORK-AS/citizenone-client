<template>
    <Modal size="sm" :title="$t('superadmin.companies.licenseDates.title')" :show="open" @close="emit('close')">
        <template #modal-body>
            <div class="space-y-4" data-testid="license-dates-modal">
                <p v-if="seatCount" class="text-sm text-gray-600">
                    {{ $t('superadmin.companies.licenseDates.appliesToAllSeats', { count: seatCount }) }}
                </p>
                <div class="space-y-1">
                    <FormLabel for="license_dates_starts_at" :label="$t('superadmin.companies.licenseDates.startsAt')" />
                    <input id="license_dates_starts_at" type="date" v-model="form.startsAt" data-testid="license-dates-starts-at"
                        class="appearance-none block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                </div>
                <div class="space-y-1">
                    <FormLabel for="license_dates_ends_at" :label="$t('superadmin.companies.licenseDates.endsAt')" />
                    <input id="license_dates_ends_at" type="date" v-model="form.endsAt" data-testid="license-dates-ends-at"
                        class="appearance-none block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                    <p class="text-xs text-gray-500">{{ $t('superadmin.companies.licenseDates.endsAtHint') }}</p>
                    <p v-if="endBeforeStart" class="text-xs text-red-600">
                        {{ $t('superadmin.companies.licenseDates.endBeforeStart') }}
                    </p>
                </div>
                <label class="flex items-center gap-2 text-sm text-gray-900">
                    <input type="checkbox" v-model="form.paidViaInvoice" data-testid="license-dates-paid-via-invoice"
                        class="rounded border-gray-300 text-primary-700 focus:ring-primary-700" />
                    {{ $t('superadmin.companies.licenseDates.paidViaInvoice') }}
                </label>
                <div class="flex justify-end gap-3 pt-2">
                    <FormButton buttonStyle="secondary" @click="emit('close')">
                        {{ $t('cancel') }}
                    </FormButton>
                    <FormButton buttonStyle="primary" :disabled="isSaving || endBeforeStart"
                        data-testid="license-dates-save" @click="submit">
                        {{ $t('save') }}
                    </FormButton>
                </div>
            </div>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import { licenseService } from '@/components/api/superadmin/LicenseService'
import { useAlert } from '@/composables/alert'
import { useI18n } from 'vue-i18n'

// Roadmap #308. `target` is a license row (has uuid) or an aggregated app row
// (has application_uuid); both carry starts_at / ends_at / paid_via_invoice.
const props = defineProps<{
    open: boolean
    companyUuid: string
    target: any | null
    seatCount?: number
}>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'saved'): void }>()

const { t } = useI18n()
const { successAlert, errorAlert } = useAlert()

const form = reactive({ startsAt: '', endsAt: '', paidViaInvoice: false })
const isSaving = ref(false)

// Slice rather than round-trip through Date() so a timezone shift can't move the day.
const toDate = (value: any): string => (value ? String(value).slice(0, 10) : '')

watch(() => [props.open, props.target], () => {
    if (!props.open) return
    form.startsAt = toDate(props.target?.starts_at)
    form.endsAt = toDate(props.target?.ends_at)
    form.paidViaInvoice = !!props.target?.paid_via_invoice
}, { immediate: true })

const endBeforeStart = computed(() => !!form.startsAt && !!form.endsAt && form.endsAt < form.startsAt)

async function submit() {
    if (!props.target || endBeforeStart.value) return
    const params = {
        starts_at: form.startsAt || null,
        ends_at: form.endsAt || null,
        paid_via_invoice: form.paidViaInvoice,
    }
    isSaving.value = true
    try {
        if (props.target.application_uuid) {
            await licenseService.updateApplicationSeatsDates(props.companyUuid, props.target.application_uuid, params)
        } else {
            await licenseService.updateSubscriptionDates(props.companyUuid, props.target.uuid, params)
        }
        successAlert(`${t('alert.success')}!`, `${t('superadmin.companies.licenseDates.updated')}.`)
        emit('saved')
        emit('close')
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companies.licenseDates.failed'))
    }
    isSaving.value = false
}
</script>
