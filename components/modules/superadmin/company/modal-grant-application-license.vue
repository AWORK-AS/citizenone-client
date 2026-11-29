<template>
    <Teleport to="body">
        <Transition enter-active-class="transition-opacity duration-300" enter-from-class="opacity-0"
            enter-to-class="opacity-100" leave-active-class="transition-opacity duration-200"
            leave-from-class="opacity-100" leave-to-class="opacity-0">
            <div v-if="props.open" class="fixed inset-0 bg-black/30 z-40" />
        </Transition>
        <Transition enter-active-class="transition-transform duration-300 ease-out"
            enter-from-class="translate-x-full" enter-to-class="translate-x-0"
            leave-active-class="transition-transform duration-200 ease-in" leave-from-class="translate-x-0"
            leave-to-class="translate-x-full">
            <div v-if="props.open"
                class="fixed inset-y-0 right-0 z-50 w-full max-w-[440px] bg-white shadow-2xl flex flex-col">

                <!-- Header -->
                <div class="flex items-start justify-between px-6 py-5 border-b border-line">
                    <div>
                        <h2 class="text-[16px] font-semibold text-ink">
                            {{ $t('superadmin.grantLicense.title') }}
                        </h2>
                        <p v-if="props.companyUuid && props.companyName" class="text-[12px] text-ink-muted mt-0.5">
                            {{ props.companyName }}
                        </p>
                        <p v-if="props.preselectedApplicationUuid && preselectedAppName"
                            class="text-[12px] text-ink-muted mt-0.5">
                            {{ preselectedAppName }}
                        </p>
                    </div>
                    <button @click="close"
                        class="w-8 h-8 rounded-lg flex items-center justify-center text-ink-muted hover:bg-surface-canvas transition-colors">
                        <Icon name="ph:x" class="w-4 h-4" />
                    </button>
                </div>

                <!-- Body -->
                <div class="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                    <Alert type="danger" :text="state.error?.message"
                        v-if="state.error?.message && state.error.message.length > 0" />

                    <!-- Company picker (only when not pre-scoped to a company) -->
                    <div v-if="!props.companyUuid">
                        <label class="co-label">
                            {{ $t('superadmin.grantLicense.companyLabel') }} <span class="text-red-500">*</span>
                        </label>
                        <div class="relative">
                            <Icon name="ph:magnifying-glass"
                                class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
                            <input v-model="state.companySearch" type="text"
                                :placeholder="$t('superadmin.grantLicense.searchCompanyPlaceholder')"
                                class="co-input !pl-8" @input="searchCompanies" />
                        </div>
                        <div v-if="state.companyResults.length"
                            class="mt-1 border border-line rounded-lg bg-white shadow max-h-36 overflow-y-auto">
                            <button v-for="c in state.companyResults" :key="c.uuid" type="button"
                                class="w-full text-left px-3 py-2 hover:bg-surface-canvas flex items-center gap-2 transition-colors text-[13px]"
                                @click="selectCompany(c)">
                                {{ c.name }}
                            </button>
                        </div>
                        <div v-if="state.selectedCompany"
                            class="mt-2 flex items-center gap-2 px-3 py-2 bg-tertiary-soft rounded-lg">
                            <span class="text-[12px] font-medium text-tertiary flex-1">
                                {{ state.selectedCompany.name }}
                            </span>
                            <button type="button" @click="state.selectedCompany = null; state.companySearch = ''"
                                class="text-tertiary/50 hover:text-tertiary">
                                <Icon name="ph:x" class="w-3 h-3" />
                            </button>
                        </div>
                    </div>

                    <!-- Application picker (hidden when pre-selected from an app row) -->
                    <div v-if="!props.preselectedApplicationUuid">
                        <label class="co-label">
                            {{ $t('superadmin.grantLicense.appLabel') }} <span class="text-red-500">*</span>
                        </label>
                        <div class="relative mb-2">
                            <Icon name="ph:magnifying-glass"
                                class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
                            <input v-model="state.appSearch" type="text"
                                :placeholder="$t('superadmin.grantLicense.searchAppPlaceholder')"
                                class="co-input !pl-8" />
                        </div>
                        <div class="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-0.5">
                            <button v-for="a in filteredApps" :key="a.uuid ?? a.id" type="button"
                                @click="selectApp(a)" :disabled="!isAppPickable(a)"
                                class="text-left border rounded-xl p-3 transition-colors relative"
                                :class="[
                                    state.form.application_uuid === (a.uuid ?? a.id) ? 'border-accent bg-accent-soft' : 'border-line hover:bg-surface-subtle',
                                    !isAppPickable(a) && 'opacity-50 cursor-not-allowed hover:bg-transparent'
                                ]">
                                <Icon v-if="state.form.application_uuid === (a.uuid ?? a.id)" name="ph:check-circle"
                                    class="w-4 h-4 text-tertiary absolute top-2 right-2" />
                                <span v-else-if="isAlreadyActivated(a)"
                                    class="absolute top-2 right-2 co-badge co-badge-green text-[9px] !px-1.5 !py-0">
                                    {{ $t('superadmin.grantLicense.alreadyActivated') }}
                                </span>
                                <div class="w-8 h-8 rounded-lg flex items-center justify-center mb-2 overflow-hidden"
                                    :style="`background:${appColor(a.name)}20`">
                                    <img v-if="a.image || a.logo" :src="a.image || a.logo"
                                        class="w-6 h-6 object-contain rounded" />
                                    <span v-else class="text-[11px] font-bold" :style="`color:${appColor(a.name)}`">
                                        {{ (a.name || '?').charAt(0).toUpperCase() }}
                                    </span>
                                </div>
                                <p class="text-[12px] font-semibold text-ink truncate pr-4">{{ a.name }}</p>
                                <p class="text-[11px] text-ink-muted mt-0.5">{{ appPriceLabel(a) }}</p>
                            </button>
                            <p v-if="!filteredApps.length" class="col-span-2 text-[12px] text-ink-muted py-4 text-center">
                                {{ $t('superadmin.grantLicense.noAppsFound') }}
                            </p>
                        </div>
                        <p v-if="state.errors.application" class="co-error">
                            {{ state.errors.application }}
                        </p>
                    </div>

                    <!-- Seat summary (only for apps sold as multiple seats - a single-toggle
                         app like Mail/OneDrive has no "seats used" concept) -->
                    <div v-if="effectiveCompanyUuid && state.form.application_uuid && state.seatCounts && selectedApp?.is_quantifiable"
                        class="text-[12px] text-ink-body bg-surface-subtle border border-line rounded-lg px-3 py-2">
                        {{ $t('superadmin.grantLicense.seatSummary', {
                            used: state.seatCounts.used, total: state.seatCounts.total
                        }) }}
                    </div>

                    <!-- Quantity (only for apps sold as multiple seats - a single-toggle
                         app like Mail/OneDrive has nothing to count, so it's implicitly 1) -->
                    <div v-if="!selectedApp || selectedApp.is_quantifiable">
                        <label class="co-label">
                            {{ $t('superadmin.grantLicense.quantityLabel') }}
                        </label>
                        <input v-model.number="state.form.quantity" type="number" min="0" placeholder="0"
                            class="co-input" />
                        <p class="text-[11px] text-ink-muted mt-1">
                            {{ $t('superadmin.grantLicense.quantityHint') }}
                        </p>
                        <p v-if="state.errors.quantity" class="co-error">
                            {{ state.errors.quantity }}
                        </p>
                    </div>

                    <!-- Free trial: no card, no invoice. Access stops when the days run out and
                         the customer carries on by buying the app. -->
                    <div v-if="trialSupported" class="border border-line rounded-xl p-4">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-[13px] font-medium text-ink">
                                    {{ $t('superadmin.grantLicense.trialToggle') }}
                                </p>
                                <p class="text-[11px] text-ink-muted mt-0.5">
                                    {{ $t('superadmin.grantLicense.trialToggleHint') }}
                                </p>
                            </div>
                            <button type="button" @click="toggleTrial"
                                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ml-4"
                                :class="state.form.trialEnabled ? 'bg-accent' : 'bg-line-strong'">
                                <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                                    :class="state.form.trialEnabled ? 'translate-x-6' : 'translate-x-1'"></span>
                            </button>
                        </div>

                        <div v-if="state.form.trialEnabled" class="mt-3">
                            <label for="grant_app_trial_days" class="co-label">
                                {{ $t('superadmin.grantLicense.trialDays') }}
                            </label>
                            <input id="grant_app_trial_days" v-model.number="state.form.trialDays" type="number"
                                min="1" max="365" class="co-input" />
                            <p class="text-[11px] text-ink-muted mt-1">
                                {{ selectedApp?.trial_per_user
                                    ? $t('superadmin.grantLicense.trialDaysHintPerUser')
                                    : $t('superadmin.grantLicense.trialDaysHint') }}
                            </p>
                            <p v-if="state.errors.trial" class="co-error">
                                {{ state.errors.trial }}
                            </p>
                        </div>
                    </div>

                    <template v-if="!trialActive">
                    <!-- Billing frequency (only for paid, recurring apps) -->
                    <div v-if="needsFrequencyPicker">
                        <label class="co-label">
                            {{ $t('superadmin.grantLicense.billingFrequency') }}
                        </label>
                        <fieldset :aria-label="$t('superadmin.grantLicense.billingFrequency')">
                            <RadioGroup v-model="state.form.frequency"
                                class="grid grid-cols-2 gap-x-1 rounded-full p-2 text-center text-xs font-semibold leading-5 ring-1 ring-inset ring-gray-200">
                                <RadioGroupOption as="template" v-for="option in ['monthly', 'yearly']" :key="option"
                                    :value="option" v-slot="{ checked }">
                                    <div
                                        :class="[checked ? 'bg-tertiary text-white' : 'text-gray-500', 'cursor-pointer rounded-full px-2.5 py-1']">
                                        {{ option === 'monthly'
                                            ? $t('superadmin.grantLicense.monthly')
                                            : $t('superadmin.grantLicense.yearly') }}
                                    </div>
                                </RadioGroupOption>
                            </RadioGroup>
                        </fieldset>
                        <p v-if="state.errors.frequency" class="co-error">
                            {{ state.errors.frequency }}
                        </p>
                    </div>
                    <p v-else-if="fixedFrequencyLabel" class="text-[12px] text-ink-body">
                        {{ $t('superadmin.grantLicense.billingFixed', { frequency: fixedFrequencyLabel }) }}
                    </p>

                    <!-- Included in the customer's agreement: grants the app without
                         raising an invoice. Only shown for paid apps, since a free app
                         is never invoiced anyway. -->
                    <div v-if="canBeIncludedInAgreement">
                        <div class="w-fit flex items-center cursor-pointer"
                            @click="state.form.isIncludedInAgreement = !state.form.isIncludedInAgreement">
                            <FormCheckbox :value="state.form.isIncludedInAgreement" />
                            {{ $t('superadmin.grantLicense.includedInAgreement') }}
                        </div>
                        <p class="text-[11px] text-ink-muted mt-1">
                            {{ $t('superadmin.grantLicense.includedInAgreementHint') }}
                        </p>
                    </div>

                    <div v-if="!state.form.isIncludedInAgreement" class="space-y-1">
                        <label class="co-label">
                            {{ $t('superadmin.companies.licenseOverview.addSubscription.billingMethod') }}
                        </label>
                        <p class="text-[11px] text-ink-muted">
                            {{ billingMethodLocked ? $t('paymentDunning.grantApp.methodFromCompany') : $t('paymentDunning.grantApp.methodDefaultHelp') }}
                        </p>
                        <fieldset :aria-label="$t('superadmin.companies.licenseOverview.addSubscription.billingMethod')">
                            <RadioGroup v-model="state.form.billingMethod" class="space-y-2" :disabled="billingMethodLocked">
                                <RadioGroupOption as="template" v-for="option in [
                                    { value: 'manual_invoice', label: $t('superadmin.companies.licenseOverview.addSubscription.manualInvoice'), description: $t('superadmin.companies.licenseOverview.addSubscription.manualInvoiceDescription') },
                                    { value: 'payment_card', label: $t('superadmin.companies.licenseOverview.addSubscription.paymentCard'), description: $t('superadmin.companies.licenseOverview.addSubscription.paymentCardDescription') },
                                    { value: 'assigned_payment_card', label: $t('superadmin.companies.licenseOverview.addSubscription.assignedPaymentCard'), description: $t('superadmin.companies.licenseOverview.addSubscription.assignedPaymentCardDescription') },
                                ]" :key="option.value" :value="option.value" v-slot="{ checked }">
                                    <div
                                        :class="[checked ? 'ring-2 ring-tertiary' : 'ring-1 ring-gray-200', 'cursor-pointer rounded-lg p-3']">
                                        <p class="text-sm font-semibold text-gray-900">{{ option.label }}</p>
                                        <p class="text-xs text-gray-500 mt-0.5">{{ option.description }}</p>
                                    </div>
                                </RadioGroupOption>
                            </RadioGroup>
                        </fieldset>
                    </div>

                    <div v-if="!state.form.isIncludedInAgreement && state.form.billingMethod === 'manual_invoice'">
                        <ModulesSuperadminCompanyLeverandorserviceLine
                            :leverandorservice="companyBilling ? companyBilling.leverandorservice : null"
                            :companyUuid="effectiveCompanyUuid ?? ''" />
                    </div>

                    <!-- Multi-year contract term - only meaningful for a one-off manual
                         invoice billed yearly (see needsTermYears below). -->
                    <div v-if="needsTermYears">
                        <label for="grant_app_license_term_years" class="co-label">
                            {{ $t('superadmin.companies.licenseOverview.addSubscription.termYears') }}
                        </label>
                        <input id="grant_app_license_term_years" v-model.number="state.form.termYears" type="number" min="1" max="10" class="co-input" />
                        <p class="text-[11px] text-ink-muted mt-1">
                            {{ $t('superadmin.companies.licenseOverview.addSubscription.termYearsHint') }}
                        </p>
                    </div>

                    </template>

                    <!-- Assign directly to a user (only for apps sold as multiple seats -
                         a single-toggle app like Mail/OneDrive is a company-wide grant,
                         not a per-user seat, so there's nothing to assign) -->
                    <div v-if="!selectedApp || selectedApp.is_quantifiable" class="border border-line rounded-xl p-4">
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-[13px] font-medium text-ink">
                                    {{ $t('superadmin.grantLicense.assignToggle') }}
                                </p>
                                <p class="text-[11px] text-ink-muted mt-0.5">
                                    {{ $t('superadmin.grantLicense.assignToggleHint') }}
                                </p>
                            </div>
                            <button type="button" @click="toggleAssign"
                                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors flex-shrink-0 ml-4"
                                :class="state.assignEnabled ? 'bg-accent' : 'bg-line-strong'">
                                <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                                    :class="state.assignEnabled ? 'translate-x-6' : 'translate-x-1'"></span>
                            </button>
                        </div>

                        <div v-if="state.assignEnabled" class="mt-3">
                            <div class="relative">
                                <Icon name="ph:magnifying-glass"
                                    class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted" />
                                <input v-model="state.userSearch" type="text"
                                   :disabled="!effectiveCompanyUuid"
                                    :placeholder="$t('superadmin.grantLicense.searchUserPlaceholder')"
                                    class="co-input !pl-8" @input="searchUsers" />
                            </div>
                            <p v-if="!effectiveCompanyUuid" class="text-[11px] text-ink-muted mt-1">
                                {{ $t('superadmin.grantLicense.selectCompanyFirst') }}
                            </p>
                            <div v-if="state.userResults.length"
                                class="mt-1 border border-line rounded-lg bg-white shadow max-h-36 overflow-y-auto">
                                <button v-for="u in state.userResults" :key="u.uuid" type="button"
                                    class="w-full text-left px-3 py-2 hover:bg-surface-canvas flex items-center gap-2 transition-colors text-[13px]"
                                    @click="selectUser(u)">
                                    {{ u.firstname }} {{ u.lastname }} <span class="text-ink-muted">— {{ u.email
                                    }}</span>
                                </button>
                            </div>
                            <div v-if="state.selectedUser"
                                class="mt-2 flex items-center gap-2 px-3 py-2 bg-tertiary-soft rounded-lg">
                                <span class="text-[12px] font-medium text-tertiary flex-1">
                                    {{ state.selectedUser.firstname }} {{ state.selectedUser.lastname }}
                                </span>
                                <button type="button" @click="state.selectedUser = null; state.userSearch = ''"
                                    class="text-tertiary/50 hover:text-tertiary">
                                    <Icon name="ph:x" class="w-3 h-3" />
                                </button>
                            </div>
                            <p v-if="state.errors.user" class="co-error">
                                {{ state.errors.user }}
                            </p>
                        </div>
                    </div>
                </div>

                <!-- Footer -->
                <div class="flex items-center gap-3 px-6 py-4 border-t border-line">
                    <button @click="close"
                        class="flex-1 py-2.5 rounded-lg text-sm font-medium text-ink-body bg-white border border-line hover:bg-surface-canvas transition-colors">
                        {{ $t('cancel') }}
                    </button>
                    <button @click="submit"
                        class="flex-1 py-2.5 rounded-lg text-sm font-semibold text-white shadow-sm bg-tertiary"
                        :disabled="state.isSaving">
                        <span v-if="state.isSaving" class="flex items-center justify-center gap-2">
                            <Icon name="ph:spinner" class="w-4 h-4 animate-spin" />
                            {{ $t('superadmin.grantLicense.saving') }}
                        </span>
                        <span v-else>
                            {{ trialActive ? $t('superadmin.grantLicense.trialSubmit') : $t('superadmin.grantLicense.submit') }}
                        </span>
                    </button>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup lang="ts">
import { SA_COLORS, SA_SERIES } from '@/utils/superadminPalette'
import { billingService } from '@/components/api/superadmin/BillingService'
import type { CompanyBilling } from '@/composables/billingMethod'
import { appService } from '@/components/api/superadmin/AppService'
import { licenseService } from '@/components/api/superadmin/LicenseService'
import { companyService } from '@/components/api/superadmin/CompanyService'
import { accountService } from '@/components/api/superadmin/AccountService'
import { useAlert } from '@/composables/alert'
import { useI18n } from 'vue-i18n'
import { RadioGroup, RadioGroupOption } from '@headlessui/vue'
import type { Error } from '@/types'

const props = defineProps({
    open: {
        type: Boolean,
        default: false,
    },
    companyUuid: {
        type: String,
        required: false,
    },
    companyName: {
        type: String,
        required: false,
    },
    preselectedApplicationUuid: {
        type: String,
        required: false,
    },
})

const emit = defineEmits(['close', 'granted'])

const { successAlert, errorAlert } = useAlert()
const { t } = useI18n()

let companySearchTimeout: any = null
let userSearchTimeout: any = null

const APP_COLORS = [...SA_SERIES, SA_COLORS.danger]
const appColor = (name: string) => APP_COLORS[(name?.charCodeAt(0) ?? 0) % APP_COLORS.length]

function appPriceLabel(app: any) {
    if (app.is_one_time_fee) {
        return app.price > 0 ? `kr. ${app.price}` : t('superadmin.grantLicense.free')
    }
    if (app.monthly_price > 0) return `kr. ${app.monthly_price}/mo`
    if (app.yearly_price > 0) return `kr. ${app.yearly_price}/yr`
    return t('superadmin.grantLicense.free')
}

const state = reactive({
    appSearch: '',
    apps: [] as any[],
    assignEnabled: false,
    companyResults: [] as any[],
    companySearch: '',
    error: {} as Error,
    errors: { application: '', quantity: '', user: '', frequency: '', trial: '' },
    form: {
        application_uuid: '',
        quantity: 1 as number,
        frequency: 'monthly' as 'monthly' | 'yearly',
        billingMethod: 'manual_invoice' as 'manual_invoice' | 'payment_card' | 'assigned_payment_card',
        isIncludedInAgreement: false,
        termYears: 1 as number,
        trialEnabled: false,
        trialDays: 14 as number,
    },
    isSaving: false,
    seatCounts: null as null | { total: number; used: number; available: number },
    companyApps: [] as any[],
    selectedCompany: null as any,
    selectedUser: null as any,
    subscription: null as any,
    userResults: [] as any[],
    userSearch: '',
})

const effectiveCompanyUuid = computed(() => props.companyUuid ?? state.selectedCompany?.uuid ?? null)

// The grant follows how the company pays (Betalingsmåde). An invoice company is locked to
// manual invoice - the API forces it - while a card company starts on the card option and
// may pick another per grant, which the API still honours.
const companyBilling = ref<CompanyBilling | null>(null)
const billingMethodLocked = computed(() => companyBilling.value?.billing_method === 'invoice')

function applyDefaultMethod() {
    if (!companyBilling.value) return
    state.form.billingMethod = companyBilling.value.billing_method === 'invoice' ? 'manual_invoice' : 'payment_card'
}

watch(effectiveCompanyUuid, async (uuid) => {
    companyBilling.value = null
    if (!uuid) return

    try {
        const loaded = await billingService.getBillingMethod(uuid as string)
        if (effectiveCompanyUuid.value !== uuid) return
        companyBilling.value = loaded
        applyDefaultMethod()
    } catch (_) {
        companyBilling.value = null
    }
}, { immediate: true })
const preselectedAppName = computed(() =>
    state.apps.find((a) => (a.uuid ?? a.id) === props.preselectedApplicationUuid)?.name ?? null
)
const filteredApps = computed(() => {
    const term = state.appSearch.trim().toLowerCase()
    if (!term) return state.apps
    return state.apps.filter((a) => (a.name ?? '').toLowerCase().includes(term))
})

const selectedApp = computed(() =>
    state.apps.find((a) => (a.uuid ?? a.id) === state.form.application_uuid) ?? null
)

// Apps already granted to this company - shown as a badge in the picker so the
// superadmin doesn't accidentally re-grant a single-toggle (non-quantifiable)
// app that's already active; quantifiable apps (AI/Secure Mail/Booking/...)
// stay selectable since buying more seats is a normal, expected action.
function activeQuantityFor(app: any) {
    const uuid = app.uuid ?? app.id
    return state.companyApps.find((c) => c.application_uuid === uuid)?.active_quantity ?? 0
}
function isAlreadyActivated(app: any) {
    return activeQuantityFor(app) > 0
}
function isAppPickable(app: any) {
    return app.is_quantifiable || !isAlreadyActivated(app)
}

// A free app is never invoiced, so "included in agreement" would be meaningless
// there. For a paid app it is the way a customer who was promised the app as
// part of their deal gets access without being billed for it.
const canBeIncludedInAgreement = computed(() => !!selectedApp.value && !selectedApp.value.is_free)

// Billing only matters when new seats are actually being purchased - quantity=0
// means "assign an existing already-paid seat to this user", not a new
// purchase, so there's no billing decision to make at all. Free apps and
// one-time-fee apps have no monthly/yearly billing concept either way; paid
// recurring apps auto-derive the frequency from the company's active Deal
// subscription when one exists, same as the Extra User/Department license grant.
const needsFrequencyPicker = computed(() => {
    if (state.form.isIncludedInAgreement) return false
    if (!selectedApp.value || !state.form.quantity || selectedApp.value.is_free || selectedApp.value.is_one_time_fee) return false
    const dealType = state.subscription?.data?.type
    return !['monthly', 'yearly', 'custom_monthly', 'custom_yearly'].includes(dealType)
})

const fixedFrequencyLabel = computed(() => {
    if (state.form.isIncludedInAgreement) return null
    if (!selectedApp.value || !state.form.quantity || selectedApp.value.is_free || selectedApp.value.is_one_time_fee) return null
    const dealType = state.subscription?.data?.type
    return dealType?.includes('yearly')
        ? t('superadmin.grantLicense.yearly')
        : t('superadmin.grantLicense.monthly')
})

// A multi-year term only applies to a genuinely new, one-off manual-invoice
// yearly grant - never included-in-agreement (unbilled), never free/one-time
// apps, and never a real card-recurring subscription (Nexi charges those per
// cycle, so "3 years upfront" doesn't apply - mirrors the backend guard in
// CompanyRepository::grantApplicationLicense()).
const needsTermYears = computed(() => {
    if (state.form.isIncludedInAgreement || state.form.billingMethod !== 'manual_invoice') return false
    if (!selectedApp.value || !state.form.quantity || selectedApp.value.is_free || selectedApp.value.is_one_time_fee) return false
    const dealType = state.subscription?.data?.type
    const isYearly = needsFrequencyPicker.value ? state.form.frequency === 'yearly' : !!dealType?.includes('yearly')
    return isYearly
})

// A free trial is for an app we can hand out for a while (not third-party, one-off, free
// or a pooled unit app: the API says which with trial_supported), that the company does
// not already have, and that is not being given as part of an agreement.
const trialSupported = computed(() =>
    !!effectiveCompanyUuid.value
    && !!selectedApp.value?.trial_supported
    && !isAlreadyActivated(selectedApp.value)
    && !state.form.isIncludedInAgreement
)
const trialActive = computed(() => trialSupported.value && state.form.trialEnabled)

watch(trialSupported, (supported) => {
    if (!supported) state.form.trialEnabled = false
})

function toggleTrial() {
    state.form.trialEnabled = !state.form.trialEnabled
    if (state.form.trialEnabled) {
        state.form.trialDays = Number(selectedApp.value?.trial_days) || 14
    }
}

function selectApp(app: any) {
    if (!isAppPickable(app)) return
    state.form.application_uuid = app.uuid ?? app.id
    state.form.quantity = app.is_quantifiable ? state.form.quantity : 1
    if (!app.is_quantifiable) {
        state.assignEnabled = false
        state.selectedUser = null
        state.userSearch = ''
    }
    fetchSeatCounts()
}

watch(() => props.open, (open: boolean) => {
    if (open) {
        state.form = { application_uuid: props.preselectedApplicationUuid ?? '', quantity: 1, frequency: 'monthly', billingMethod: 'manual_invoice', isIncludedInAgreement: false, termYears: 1, trialEnabled: false, trialDays: 14 }
        applyDefaultMethod()
        state.appSearch = ''
        state.assignEnabled = false
        state.errors = { application: '', quantity: '', user: '', frequency: '', trial: '' }
        state.error = {}
        state.selectedUser = null
        state.userSearch = ''
        state.userResults = []
        state.selectedCompany = null
        state.companySearch = ''
        state.companyResults = []
        state.seatCounts = null
        state.subscription = null
        state.companyApps = []
        fetchApps().then(fetchSeatCounts)
        fetchSubscription()
        fetchCompanyApps()
    }
})

async function fetchApps() {
    try {
        // This picker needs every app (including free/one-time-fee ones), not a
        // paginated page - the default page size (10) would silently hide apps.
        const response = await appService.getApplications({ per_page: 1000 })
        state.apps = Array.isArray(response) ? response : (response?.data ?? [])
    } catch (_) {
        state.apps = []
    }
}

async function fetchSeatCounts() {
    state.seatCounts = null
    if (!effectiveCompanyUuid.value || !state.form.application_uuid) return
    try {
        const response = await licenseService.getAppSeatCounts(effectiveCompanyUuid.value, state.form.application_uuid)
        state.seatCounts = response?.data ?? null
    } catch (_) {
        state.seatCounts = null
    }
}

async function fetchSubscription() {
    state.subscription = null
    if (!effectiveCompanyUuid.value) return
    try {
        state.subscription = await licenseService.getSubscription(effectiveCompanyUuid.value)
    } catch (_) {
        state.subscription = null
    }
}

async function fetchCompanyApps() {
    state.companyApps = []
    if (!effectiveCompanyUuid.value) return
    try {
        const response = await companyService.getCompanyApps(effectiveCompanyUuid.value, { per_page: 1000 })
        state.companyApps = response?.data ?? []
    } catch (_) {
        state.companyApps = []
    }
}

watch(effectiveCompanyUuid, () => {
    fetchSeatCounts()
    fetchSubscription()
    fetchCompanyApps()
    state.selectedUser = null
    state.userSearch = ''
    state.userResults = []
})

function searchCompanies() {
    clearTimeout(companySearchTimeout)
    if (!state.companySearch.trim()) { state.companyResults = []; return }
    companySearchTimeout = setTimeout(async () => {
        try {
            const response = await companyService.getCompanies({ search: state.companySearch, page: 1 })
            state.companyResults = response?.data?.slice(0, 8) ?? []
        } catch (_) { }
    }, 300)
}

function selectCompany(company: any) {
    state.selectedCompany = company
    state.companySearch = company.name
    state.companyResults = []
}

function searchUsers() {
    clearTimeout(userSearchTimeout)
    if (!state.userSearch.trim() || !effectiveCompanyUuid.value) { state.userResults = []; return }
    userSearchTimeout = setTimeout(async () => {
        try {
            const trimmed = state.userSearch.trim()
            const response = await accountService.getAccounts({
                company_uuid: effectiveCompanyUuid.value,
                search: [trimmed],
                page: 1,
            })
            state.userResults = response?.data?.slice(0, 8) ?? []
        } catch (_) { }
    }, 300)
}

function selectUser(user: any) {
    state.selectedUser = user
    state.userSearch = `${user.firstname} ${user.lastname}`
    state.userResults = []
}

function toggleAssign() {
    state.assignEnabled = !state.assignEnabled
    if (!state.assignEnabled) {
        state.selectedUser = null
        state.userSearch = ''
        state.userResults = []
    }
}

function close() {
    emit('close')
}

function validate() {
    state.errors = { application: '', quantity: '', user: '', frequency: '', trial: '' }
    let valid = true
    if (!effectiveCompanyUuid.value) valid = false
    if (!state.form.application_uuid) {
        state.errors.application = t('superadmin.grantLicense.errorSelectApp')
        valid = false
    }
    if (state.form.quantity < 0) {
        state.errors.quantity = t('superadmin.grantLicense.errorQuantity')
        valid = false
    }
    if (state.form.quantity === 0 && !state.selectedUser) {
        state.errors.quantity = t('superadmin.grantLicense.errorQuantityOrAssign')
        valid = false
    }
    if (state.assignEnabled && !state.selectedUser) {
        state.errors.user = t('superadmin.grantLicense.errorSelectUser')
        valid = false
    }
    if (trialActive.value) {
        const days = Number(state.form.trialDays)
        if (!Number.isInteger(days) || days < 1 || days > 365) {
            state.errors.trial = t('superadmin.grantLicense.errorTrialDays')
            valid = false
        }
    }
    if (!trialActive.value && needsFrequencyPicker.value && !state.form.frequency) {
        state.errors.frequency = t('superadmin.grantLicense.errorSelectFrequency')
        valid = false
    }
    if (!trialActive.value && needsTermYears.value && (!state.form.termYears || state.form.termYears < 1)) {
        valid = false
    }
    return valid
}

async function submit() {
    if (!validate()) return
    state.isSaving = true
    state.error = {}
    try {
        if (trialActive.value) {
            // No card, no invoice: only what the trial needs.
            await licenseService.grantApplicationLicense(effectiveCompanyUuid.value as string, {
                application_uuid: state.form.application_uuid,
                quantity: state.form.quantity,
                assign_to_user_uuid: state.selectedUser?.uuid ?? null,
                trial_days: Number(state.form.trialDays),
            })
            successAlert(
                t('superadmin.grantLicense.trialSuccessTitle'),
                t('superadmin.grantLicense.trialSuccessBody', { days: Number(state.form.trialDays) }),
            )
            emit('granted')
            close()
            state.isSaving = false
            return
        }

        await licenseService.grantApplicationLicense(effectiveCompanyUuid.value as string, {
            application_uuid: state.form.application_uuid,
            quantity: state.form.quantity,
            assign_to_user_uuid: state.selectedUser?.uuid ?? null,
            billing_method: state.form.isIncludedInAgreement ? 'manual_invoice' : state.form.billingMethod,
            // The company's own setting (Betalingsmåde); sent so the API stays unchanged.
            pays_via_leverandorservice: (state.form.isIncludedInAgreement || state.form.billingMethod !== 'manual_invoice') ? false : !!companyBilling.value?.leverandorservice,
            is_included_in_agreement: state.form.isIncludedInAgreement,
            ...(needsFrequencyPicker.value ? { frequency: state.form.frequency } : {}),
            ...(needsTermYears.value ? { term_years: state.form.termYears } : {}),
        })
        successAlert(t('superadmin.grantLicense.successTitle'), t('superadmin.grantLicense.successBody'))
        emit('granted')
        close()
    } catch (error: any) {
        state.error = error
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.grantLicense.errorGeneric'))
    }
    state.isSaving = false
}

onMounted(() => {
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && props.open) close() })
})
</script>

<style scoped>
.co-label {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: theme('colors.ink.DEFAULT');
    margin-bottom: 5px
}

.co-input {
    width: 100%;
    padding: 9px 13px;
    font-size: 14px;
    color: theme('colors.ink.DEFAULT');
    background: white;
    border: 1px solid theme('colors.line.strong');
    border-radius: 10px;
    outline: none;
    transition: border-color 0.15s, box-shadow 0.15s
}

.co-input:focus {
    border-color: theme('colors.accent.DEFAULT');
    box-shadow: 0 0 0 3px rgba(66, 174, 217, 0.12)
}

.co-input::placeholder {
    color: theme('colors.ink.subtle')
}

.co-error {
    font-size: 11px;
    color: theme('colors.danger.DEFAULT');
    margin-top: 4px
}
</style>
