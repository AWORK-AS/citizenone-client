<template>
    <!-- Sygeforsikringen "danmark" for one invoice: what goes, what stops it,
         and what danmark answered. -->
    <div class="mt-3 rounded-lg border border-gray-200 p-3 space-y-2" v-if="state.data || state.error">
        <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-sm font-semibold text-gray-900">
                <Icon name="ph:first-aid-kit" class="size-4 align-text-bottom text-primary" aria-hidden="true" />
                {{ $t('danmark.panel.title') }}
            </p>
            <div class="flex items-center gap-2">
                <FormButton buttonStyle="action" buttonSize="xs" @click="refresh" :disabled="state.isBusy"
                    v-if="latest?.status === 'sent' && latest.remote_uuid">
                    <Icon name="ph:arrows-clockwise" class="size-4" aria-hidden="true" />
                    {{ $t('danmark.panel.refresh') }}
                </FormButton>
                <FormButton buttonStyle="primary" buttonSize="xs" @click="submit" :disabled="state.isBusy"
                    v-if="canSend">
                    <Icon name="ph:paper-plane-tilt" class="size-4" aria-hidden="true" />
                    {{ $t(`danmark.panel.${identical.length ? 'sendAnyway' : latest ? 'sendAgain' : 'send'}`) }}
                </FormButton>
            </div>
        </div>

        <Alert type="danger" :text="state.error" v-if="state.error" />

        <template v-if="state.data">
            <p v-if="latest" class="text-sm" :class="tone(latest.status)">
                {{ $t(`danmark.panel.status.${latest.is_processed ? 'processed' : latest.status}`, { date: formatDate(latest.checked_at || latest.submitted_at) }) }}
                <span v-if="latest.credit_note" class="text-gray-500">&middot; {{ $t('danmark.panel.creditNote') }}</span>
            </p>
            <div v-if="latest?.status === 'unknown'" class="flex flex-wrap gap-2">
                <FormButton buttonStyle="action" buttonSize="xs" @click="settle(true)" :disabled="state.isBusy">
                    {{ $t('danmark.panel.settleArrived') }}
                </FormButton>
                <FormButton buttonStyle="action" buttonSize="xs" @click="settle(false)" :disabled="state.isBusy">
                    {{ $t('danmark.panel.settleNotArrived') }}
                </FormButton>
            </div>
            <ul v-if="latest?.errors?.length" class="list-disc pl-5 text-[13px] text-red-700">
                <li v-for="error in latest.errors" :key="`${error.code}-${error.field}`">
                    {{ error.message }} <span class="text-red-400 tabular-nums">({{ error.code }})</span>
                </li>
            </ul>

            <ul v-if="!isSent && state.data.problems.length" class="space-y-1 text-[13px] text-amber-900">
                <li v-for="problem in state.data.problems" :key="problem.key">
                    {{ problem.message }}
                    <button v-if="problem.key === 'danmark_missing_consent'" type="button" class="font-semibold text-primary hover:underline" @click="goToConsent">
                        {{ $t('danmark.consent.goTo') }}
                    </button>
                </li>
            </ul>

            <!-- Probably the same treatment billed twice. -->
            <div v-if="identical.length" role="status" class="rounded-md bg-amber-50 p-3 text-[13px] text-amber-900">
                <p class="font-medium">{{ $t('danmark.panel.identical') }}</p>
                <ul class="mt-1 list-disc pl-5">
                    <li v-for="item in identical" :key="`${item.invoice_number}-${item.treatment_type_number}-${item.start_date}`">
                        {{ $t('danmark.panel.identicalLine', { number: item.treatment_type_number, date: moment(item.start_date).format('DD.MM.YYYY'), invoice: item.invoice_number }) }}
                    </li>
                </ul>
            </div>

            <p v-if="!isSent && !state.data.connected" class="text-[13px] text-gray-500">{{ $t('danmark.panel.notConnected') }}</p>

            <!-- The practitioner's own ydernummer is picked; another can be chosen before sending. -->
            <div v-if="!isSent && state.data.provider_numbers?.length > 1" class="flex flex-wrap items-center gap-2 text-[13px] text-gray-600">
                <label for="danmark_provider">{{ $t('danmark.panel.provider') }}</label>
                <select id="danmark_provider" v-model="state.providerUuid"
                    class="rounded-md border border-gray-300 py-1 pl-2 pr-8 text-[13px] focus:border-primary focus:ring-primary">
                    <option v-for="number in state.data.provider_numbers" :key="number.uuid" :value="number.uuid">
                        {{ number.provider_id }}{{ number.name ? ` · ${number.name}` : '' }}
                    </option>
                </select>
            </div>
            <p v-else-if="state.data.provider && !latest" class="text-[13px] text-gray-600">
                {{ $t('danmark.panel.provider') }}
                <span class="tabular-nums">{{ state.data.provider.provider_id }}</span>
                <template v-if="state.data.provider.name"> &middot; {{ state.data.provider.name }}</template>
            </p>

            <p v-if="state.data.treatments.length && !latest" class="text-[13px] text-gray-600">
                {{ $t('danmark.panel.willSend', { count: state.data.treatments.length }) }}
                <span class="tabular-nums">{{ state.data.treatments.map((line: any) => line.treatment_type_number).join(', ') }}</span>
            </p>
            <div v-if="state.data.can_edit && state.form.lines.length" class="space-y-3 border-t border-gray-100 pt-3">
                <fieldset v-for="line in state.form.lines" :key="line.uuid" class="space-y-2">
                    <legend class="text-[13px] font-medium text-gray-900">
                        {{ line.description }}
                        <span class="font-normal text-gray-500 tabular-nums">({{ line.treatment_type_number }})</span>
                    </legend>
                    <div class="grid grid-cols-2 gap-2 lg:grid-cols-4">
                        <label class="space-y-1 text-xs text-gray-600">
                            <span>{{ $t('danmark.panel.startDate') }}</span>
                            <input type="date" v-model="line.start_date" :min="earliest" :max="today" :class="inputClass" @change="followStart(line)" />
                        </label>
                        <label class="space-y-1 text-xs text-gray-600">
                            <span>{{ $t('danmark.panel.endDate') }}</span>
                            <input type="date" v-model="line.end_date" :min="line.start_date" :max="today" :class="inputClass" />
                        </label>
                        <label class="space-y-1 text-xs text-gray-600">
                            <span>{{ $t('danmark.panel.otherPayer') }}</span>
                            <select v-model="line.other_payment_type" :class="inputClass">
                                <option :value="null">{{ $t('danmark.panel.payers.none') }}</option>
                                <option v-for="type in [2, 3, 4]" :key="type" :value="type">{{ $t(`danmark.panel.payers.${type}`) }}</option>
                            </select>
                        </label>
                        <label v-if="line.other_payment_type" class="space-y-1 text-xs text-gray-600">
                            <span>{{ $t('danmark.panel.otherAmount') }}</span>
                            <input type="number" v-model="line.other_payment_amount" min="0.01" step="0.01" :max="line.amount" :class="inputClass" />
                        </label>
                    </div>
                </fieldset>

                <div class="space-y-2">
                    <label class="flex items-center gap-2 text-[13px] text-gray-700">
                        <input type="checkbox" v-model="state.form.use_grant" :disabled="state.form.payment_by_provider"
                            class="h-4 w-4 rounded border-gray-300 text-primary" />
                        {{ $t('danmark.settings.useGrant') }}
                    </label>
                    <label class="flex items-center gap-2 text-[13px] text-gray-700">
                        <input type="checkbox" v-model="state.form.payment_by_provider" class="h-4 w-4 rounded border-gray-300 text-primary"
                            @change="state.form.payment_by_provider && (state.form.use_grant = true)" />
                        {{ $t('danmark.settings.paymentByProvider') }}
                    </label>
                    <div v-if="state.form.use_grant" class="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <label class="space-y-1 text-xs text-gray-600">
                            <span>{{ $t('danmark.panel.caseReference') }}</span>
                            <input type="text" v-model="state.form.case_reference" maxlength="60" :class="inputClass" />
                        </label>
                        <label v-if="state.form.payment_by_provider" class="space-y-1 text-xs text-gray-600">
                            <span>{{ $t('danmark.panel.fiCode') }}</span>
                            <input type="text" v-model="state.form.fi_code" maxlength="60" placeholder="+71<000000000000000+00000000<" :class="inputClass" />
                        </label>
                    </div>
                    <div v-if="state.form.use_grant && state.data.connected && hasConsent">
                        <button type="button" class="text-[13px] font-semibold text-primary hover:underline" :disabled="state.isBusy" @click="findGrants">
                            {{ $t('danmark.panel.findGrants') }}
                        </button>
                        <p v-if="state.grants && !state.grants.length" class="text-[13px] text-gray-500" role="status">{{ $t('danmark.panel.noGrants') }}</p>
                        <ul v-else-if="state.grants" class="mt-1 space-y-1">
                            <li v-for="grant in state.grants" :key="`${grant.case_reference}-${grant.name}`">
                                <button type="button" class="text-left text-[13px] text-gray-700 hover:text-primary" @click="state.form.case_reference = grant.case_reference">
                                    {{ grant.name }} &middot; {{ grant.case_reference }} &middot; {{ $t('danmark.panel.grantLeft', { count: grant.quantity }) }}
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>

                <div class="flex justify-end">
                    <FormButton buttonStyle="action" buttonSize="xs" @click="save" :disabled="state.isBusy || !isDirty">
                        {{ $t('save') }}
                    </FormButton>
                </div>
            </div>

            <p v-if="state.data.skipped_lines.length" class="text-[13px] text-gray-500">
                {{ $t('danmark.panel.skipped', { lines: state.data.skipped_lines.join(', ') }) }}
            </p>
        </template>
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { danmarkService } from '@/components/api/user/DanmarkService'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ invoiceUuid: string }>()
const emit = defineEmits(['changed'])
const { t } = useI18n()

const state = reactive({
    data: null as any,
    providerUuid: null as string | null,
    form: { payment_by_provider: false, use_grant: true, case_reference: '', fi_code: '', lines: [] as any[] },
    saved: '',
    grants: null as any[] | null,
    isBusy: false,
    error: '',
})

const inputClass = 'block w-full rounded-md border border-gray-300 py-1 px-2 text-[13px] text-gray-900 focus:border-primary focus:ring-primary disabled:bg-gray-50'
const today = moment().format('YYYY-MM-DD')
const earliest = moment().subtract(3, 'years').format('YYYY-MM-DD')

const latest = computed(() => state.data?.submissions?.[0] || null)
const isSent = computed(() => latest.value?.status === 'sent')
const identical = computed(() => state.data?.identical || [])
const isDirty = computed(() => JSON.stringify(state.form) !== state.saved)
// Unsaved changes may be what is missing, so they are saved and checked first.
const hasConsent = computed(() => !state.data?.problems?.some((problem: any) => problem.key === 'danmark_missing_consent'))
const canSend = computed(() => state.data?.connected && hasConsent.value
    && (state.data.can_submit || (state.data.can_edit && isDirty.value)))

function apply(data: any) {
    state.data = data
    if (!data?.details) return
    const { payment_by_provider, use_grant, case_reference, fi_code, lines } = data.details
    state.form = {
        payment_by_provider,
        use_grant,
        case_reference: case_reference || '',
        fi_code: fi_code || '',
        lines: lines.map((line: any) => ({ ...line })),
    }
    state.saved = JSON.stringify(state.form)
}

function goToConsent() {
    const consent = document.getElementById('danmark-consent')
    consent?.scrollIntoView({ block: 'center' })
    consent?.querySelector('button')?.focus()
}

function followStart(line: any) {
    if (!line.end_date || line.end_date < line.start_date) line.end_date = line.start_date
}

function formPayload() {
    return {
        ...state.form,
        case_reference: state.form.case_reference.trim() || null,
        fi_code: state.form.fi_code.trim() || null,
        lines: state.form.lines.map((line: any) => ({
            uuid: line.uuid,
            start_date: line.start_date,
            end_date: line.end_date,
            other_payment_type: line.other_payment_type,
            other_payment_amount: line.other_payment_type ? line.other_payment_amount : null,
        })),
    }
}

function tone(status: string): string {
    if (status === 'sent') return 'text-green-700'
    if (status === 'unknown') return 'text-amber-900'
    if (status === 'rejected' || status === 'failed') return 'text-red-700'

    return 'text-gray-600'
}

function formatDate(date: string): string {
    return date ? moment.utc(date).local().format('DD.MM.YYYY HH:mm') : ''
}

async function load() {
    try {
        apply((await danmarkService.getInvoice(props.invoiceUuid))?.data)
        state.providerUuid = state.data?.provider?.uuid || null
    } catch (error: any) {
        state.error = error?.message || ''
    }
}

async function run(action: () => Promise<any>) {
    state.isBusy = true
    state.error = ''
    try {
        apply((await action())?.data)
    } catch (error: any) {
        // A rejection still carries the updated state, so the answer shows.
        if (error?.data) apply(error.data)
        state.error = error?.message || t('danmark.panel.failed')
    } finally {
        state.isBusy = false
        emit('changed')
    }
}

const save = () => run(() => danmarkService.updateInvoice(props.invoiceUuid, formPayload()))
const submit = () => run(async () => {
    if (state.data?.can_edit && isDirty.value) {
        const saved = await danmarkService.updateInvoice(props.invoiceUuid, formPayload())
        // A copy found by the new dates is shown before it can go.
        if (!saved?.data?.can_submit || saved.data.identical?.length) return saved

        return await danmarkService.submit(props.invoiceUuid, state.providerUuid)
    }

    // The warning is on screen, so this click is the answer to it.
    return await danmarkService.submit(props.invoiceUuid, state.providerUuid, identical.value.length > 0)
})

async function findGrants() {
    state.isBusy = true
    state.error = ''
    try {
        state.grants = (await danmarkService.getGrants(props.invoiceUuid, state.providerUuid))?.data || []
    } catch (error: any) {
        state.error = error?.message || t('danmark.panel.failed')
    } finally {
        state.isBusy = false
    }
}
const settle = (received: boolean) => run(() => danmarkService.settle(props.invoiceUuid, received))
const refresh = () => run(() => danmarkService.refresh(props.invoiceUuid))

watch(() => props.invoiceUuid, load)
onMounted(load)
</script>
