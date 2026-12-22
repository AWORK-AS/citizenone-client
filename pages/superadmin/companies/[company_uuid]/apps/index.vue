<template>
    <div>
        <NuxtLayout name="superadmin">

            <Head>
                <Title>{{ $t('superadmin.companies.companyApps.companyApps') }} - {{ runtimeConfig?.public?.appName }}
                </Title>
            </Head>

            <template #header>{{ $t('superadmin.companies.companyApps.companyApps') }}</template>

            <div class="p-1">
                <ModulesSuperadminCompanyHeader />


                <div class="mt-5 space-y-4">
                    <Alert type="danger" :text="state?.error?.message"
                        v-if="state.error?.message && state.error.message.length > 0" />
                    <div class="flex items-center justify-between gap-3">
                        <SuperadminTableSearch v-model="searchQuery" :placeholder="$t('search')"
                            @input="debouncedSearch" class="flex-1" />
                        <FormButton v-if="canManageLicenses" buttonStyle="action" @click="state.grantModalOpen = true">
                            <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('superadmin.grantLicense.grantButton') }}
                        </FormButton>
                    </div>
                    <SuperadminTable :columnHeaders="state.columnHeaders" :data="state.companyApps"
                        :isLoading="state.isTableLoading" :sortData="state.sortData"
                        :emptyMessage="$t('superadmin.companies.companyApps.noAppsFound')" emptyIcon="ph:squares-four"
                        rowKey="uuid" @sort="handleSort">
                        <template #body>
                            <tr v-for="(companyApp, index) in state.companyApps?.data" :key="index"
                                class="border-b border-surface-canvas hover:bg-surface-subtle transition-colors">
                                <td class="co-td text-[13px] text-ink">{{ companyApp?.name }}</td>
                                <td class="co-td text-[13px] text-ink">
                                    <div v-if="canManageLicenses && companyApp?.is_quantifiable && !onTrial(companyApp)" class="flex items-center gap-2">
                                        <button class="co-action-btn" :disabled="state.isAdjusting"
                                            :title="$t('superadmin.companies.companyApps.table.decrease')"
                                            @click="confirmDecrement(companyApp)">
                                            <Icon name="ph:minus" class="w-3.5 h-3.5" />
                                        </button>
                                        <span class="w-6 text-center">{{ companyApp?.quantity }}</span>
                                        <button class="co-action-btn" :disabled="state.isAdjusting"
                                            :title="$t('superadmin.companies.companyApps.table.increase')"
                                            @click="openIncrement(companyApp)">
                                            <Icon name="ph:plus" class="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                    <span v-else>{{ companyApp?.quantity }}</span>
                                </td>
                                <td class="co-td">
                                    <div class="flex items-center gap-3 flex-wrap">
                                        <span v-if="onTrial(companyApp)" class="co-badge co-badge-blue"
                                            :title="trialEndsLabel(companyApp)">
                                            <span class="w-1.5 h-1.5 rounded-full bg-info"></span>
                                            {{ $t('superadmin.companies.companyApps.trial.badge', { count: companyApp.trial.days_left }, companyApp.trial.days_left) }}
                                        </span>
                                        <span v-else-if="companyApp?.active_quantity > 0" class="co-badge co-badge-green">
                                            <span class="w-1.5 h-1.5 rounded-full bg-success"></span>
                                            {{ $t('superadmin.companies.companyApps.table.active') }}
                                        </span>
                                        <span v-else class="co-badge co-badge-red">
                                            <span class="w-1.5 h-1.5 rounded-full bg-danger"></span>
                                            {{ $t('superadmin.companies.companyApps.table.inactive') }}
                                        </span>
                                        <span v-if="trialEnded(companyApp)" class="co-badge co-badge-gray">
                                            {{ $t('superadmin.companies.companyApps.trial.ended') }}
                                        </span>
                                        <template v-if="canManageLicenses && (onTrial(companyApp) || trialEnded(companyApp))">
                                            <button class="co-action-btn" :disabled="state.isAdjusting"
                                                @click="openTrialModal(companyApp)">
                                                {{ onTrial(companyApp)
                                                    ? $t('superadmin.companies.companyApps.trial.extend')
                                                    : $t('superadmin.companies.companyApps.trial.restart') }}
                                            </button>
                                            <button v-if="onTrial(companyApp)" class="co-action-btn"
                                                :disabled="state.isAdjusting" @click="confirmEndTrial(companyApp)">
                                                {{ $t('superadmin.companies.companyApps.trial.end') }}
                                            </button>
                                        </template>
                                        <button v-if="canManageLicenses && !onTrial(companyApp)" class="co-action-btn"
                                            :disabled="state.isAdjusting" @click="confirmToggleStatus(companyApp)">
                                            {{ companyApp?.active_quantity > 0
                                                ? $t('superadmin.companies.companyApps.table.actions.deactivate')
                                                : $t('superadmin.companies.companyApps.table.actions.activate') }}
                                        </button>
                                        <button v-if="canManageLicenses && companyApp?.type === 'custom_yearly'"
                                            class="co-action-btn" :disabled="state.isAdjusting"
                                            @click="openEditTermModal(companyApp)">
                                            {{ $t('superadmin.companies.licenseOverview.editTerm.editTerm') }}
                                        </button>
                                    </div>
                                </td>
                                <td class="co-td text-[13px] text-ink" data-testid="app-period">
                                    <div class="flex items-center gap-2 flex-wrap">
                                        <span>
                                            {{ companyApp?.starts_at ? formatDate(companyApp.starts_at) : '–' }}
                                            →
                                            {{ companyApp?.ends_at ? formatDate(companyApp.ends_at) : $t('superadmin.companies.licenseDates.noEnd') }}
                                        </span>
                                        <span v-if="companyApp?.paid_via_invoice" class="co-badge co-badge-gray">
                                            {{ $t('superadmin.companies.licenseDates.paidBadge') }}
                                        </span>
                                        <button v-if="canManageLicenses && !onTrial(companyApp)" class="co-action-btn"
                                            data-testid="app-dates-btn" @click="openDatesModal(companyApp)">
                                            {{ $t('superadmin.companies.licenseDates.action') }}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        </template>
                    </SuperadminTable>
                    <Pagination :data="state.companyApps" @previous="previous" @next="next" />
                </div>
            </div>

            <ModulesSuperadminCompanyModalLicenseDates :open="state.dates.isOpen"
                :companyUuid="companyUuid as string" :target="state.dates.target"
                :seatCount="state.dates.target?.quantity" @close="state.dates.isOpen = false"
                @saved="fetchCompanyApps" />

            <ModulesSuperadminCompanyModalGrantApplicationLicense :open="state.grantModalOpen"
                :companyUuid="companyUuid as string" @close="state.grantModalOpen = false"
                @granted="fetchCompanyApps" />

            <DialogConfirmation :isModalOpen="state.incrementOpen"
                :title="$t('superadmin.companies.companyApps.table.increaseTitle', { name: state.appToIncrease?.name })"
                :message="$t('superadmin.companies.companyApps.table.increaseHelp')"
                :confirmLabel="$t('superadmin.companies.companyApps.table.increaseConfirm')"
                @close="state.incrementOpen = false" @confirm="increment">
                <template #extra>
                    <label for="app-increase-quantity" class="mt-4 block text-sm font-medium text-gray-700">
                        {{ $t('superadmin.companies.companyApps.table.quantity') }}
                    </label>
                    <input id="app-increase-quantity" type="number" min="1" max="1000" step="1"
                        class="mt-1 w-32 rounded border-gray-300 text-sm" v-model.number="state.incrementQuantity"
                        data-testid="app-increase-quantity" />
                </template>
            </DialogConfirmation>

            <DialogConfirmation :isModalOpen="state.decrementConfirmOpen"
                :message="$t('superadmin.companies.companyApps.table.decreaseConfirm', { name: state.appToAdjust?.name })"
                @close="state.decrementConfirmOpen = false" @confirm="decrement" />

            <DialogConfirmation :isModalOpen="state.toggleConfirmOpen"
                :message="state.appToToggle?.active_quantity > 0
                    ? $t('superadmin.companies.companyApps.confirmation.deactivateAppConfirmation')
                    : $t('superadmin.companies.companyApps.confirmation.activateAppConfirmation')"
                @close="state.toggleConfirmOpen = false" @confirm="toggleStatus" />

            <DialogConfirmation :isModalOpen="state.endTrialOpen"
                :message="$t('superadmin.companies.companyApps.trial.endConfirm', { name: state.appToEndTrial?.name })"
                @close="state.endTrialOpen = false" @confirm="endTrial" />

            <Modal size="sm" :title="$t('superadmin.companies.companyApps.trial.modalTitle', { name: state.trial.target?.name })"
                :show="state.trial.isOpen" @close="state.trial.isOpen = false">
                <template #modal-body>
                    <div class="space-y-4">
                        <div class="space-y-1">
                            <FormLabel for="app_trial_days"
                                :label="$t('superadmin.companies.companyApps.trial.daysFromToday')" />
                            <input id="app_trial_days" type="number" min="1" max="365" v-model.number="state.trial.days"
                                class="appearance-none block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                            <p class="text-xs text-gray-500">
                                {{ $t('superadmin.companies.companyApps.trial.daysHint') }}
                            </p>
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <FormButton buttonStyle="secondary" @click="state.trial.isOpen = false">
                                {{ $t('cancel') }}
                            </FormButton>
                            <FormButton buttonStyle="primary"
                                :disabled="state.trial.isSaving || !trialDaysValid"
                                @click="submitTrial">
                                {{ $t('save') }}
                            </FormButton>
                        </div>
                    </div>
                </template>
            </Modal>

            <Modal size="sm" :title="$t('superadmin.companies.licenseOverview.editTerm.title')"
                :show="state.editTerm.isOpen" @close="state.editTerm.isOpen = false">
                <template #modal-body>
                    <div class="space-y-4">
                        <p class="text-sm text-gray-600">
                            {{ $t('superadmin.companies.companyApps.editTerm.appliesToAllSeats', { count: state.editTerm.target?.active_quantity ?? state.editTerm.target?.quantity ?? 0 }) }}
                        </p>
                        <div class="space-y-1">
                            <FormLabel for="app_edit_term_years"
                                :label="$t('superadmin.companies.licenseOverview.addSubscription.termYears')" />
                            <input id="app_edit_term_years" type="number" min="1" max="10"
                                v-model.number="state.editTerm.termYears"
                                class="appearance-none block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                            <p class="text-xs text-gray-500">
                                {{ $t('superadmin.companies.licenseOverview.editTerm.currentTermHint', { years: state.editTerm.target?.term_years ?? 1 }) }}
                            </p>
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="app_edit_term_created_at"
                                :label="$t('superadmin.companies.licenseOverview.editTerm.startDate')" />
                            <input id="app_edit_term_created_at" type="date" v-model="state.editTerm.createdAt"
                                class="appearance-none block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                        </div>
                        <div v-if="editTermDeltaYears > 0" class="space-y-1">
                            <ModulesSuperadminCompanyLeverandorserviceLine :leverandorservice="billing ? billing.leverandorservice : null" :companyUuid="(companyUuid as string)" />
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <FormButton buttonStyle="secondary" @click="state.editTerm.isOpen = false">
                                {{ $t('cancel') }}
                            </FormButton>
                            <FormButton buttonStyle="primary"
                                :disabled="state.editTerm.isSaving || !state.editTerm.termYears || state.editTerm.termYears < 1 || state.editTerm.termYears > 10"
                                @click="submitEditTerm">
                                {{ $t('save') }}
                            </FormButton>
                        </div>
                    </div>
                </template>
            </Modal>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { companyService } from '@/components/api/superadmin/CompanyService'
import { licenseService } from '@/components/api/superadmin/LicenseService'
import { billingService } from '@/components/api/superadmin/BillingService'
import type { CompanyBilling } from '@/composables/billingMethod'
import { grantToast } from '@/composables/licenseGrant'
import { useAmountFormatter } from '@/composables/amountFormatter'
import { usePermissions } from '@/composables/usePermissions'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'

const runtimeConfig = useRuntimeConfig()
const { t } = useI18n()
const { successAlert } = useAlert()
const { formatDateToReadable } = useDatetimeFormatter()
const formatDate = (value?: string | null): string => (value ? formatDateToReadable(value) : '—')
const { formatAmount } = useAmountFormatter()
const { can } = usePermissions()
const router = useRouter()
const companyUuid = router?.currentRoute?.value?.params?.company_uuid

// Leverandørservice is the company's own setting (Betalingsmåde on the overview).
const billing = ref<CompanyBilling | null>(null)
async function loadBillingMethod() {
    try {
        billing.value = await billingService.getBillingMethod(companyUuid as string)
    } catch (_) {
        billing.value = null
    }
}
let currentTablePage = 1
let searchTimeout: any = null
const searchQuery = ref('')

const canManageLicenses = computed(() => can('manage_licenses'))


const state = reactive({
    columnHeaders: computed(() => [
        { key: 'name', name: t('superadmin.companies.companyApps.table.name'), sorter: true },
        { key: 'quantity', name: t('superadmin.companies.companyApps.table.quantity'), sorter: true },
        { key: 'status', name: t('superadmin.companies.companyApps.table.status') },
        { key: 'period', name: t('superadmin.companies.licenseDates.columnPeriod') },
    ]),
    companyApps: {} as any,
    dataFilter: {
        search: ''
    } as any,
    error: {} as Error,
    grantModalOpen: false,
    isTableLoading: false,
    isAdjusting: false,
    decrementConfirmOpen: false,
    appToAdjust: null as any,
    // "+" asks how many: one grant, so one invoice and one fee for all of them.
    incrementOpen: false,
    appToIncrease: null as any,
    incrementQuantity: 1 as number,
    toggleConfirmOpen: false,
    appToToggle: null as any,
    sortData: {
        sortField: 'id',
        sortOrder: 'descend',
    },
    // A free trial a superadmin gave with the grant: set it to N days from
    // today (also after it ended) or end it now.
    trial: {
        isOpen: false,
        isSaving: false,
        target: null as any,
        days: 14 as number,
    },
    endTrialOpen: false,
    appToEndTrial: null as any,
    // Bulk-edits every active seat this company has for one Application at
    // once - see the identical action on the license table for individual
    // AddOnDeal seats and the Deal subscription card.
    dates: {
        isOpen: false,
        target: null as any,
    },
    editTerm: {
        isOpen: false,
        isSaving: false,
        target: null as any,
        termYears: 1 as number,
        createdAt: '' as string,
    },
})

const editTermDeltaYears = computed(() =>
    Number(state.editTerm.termYears || 0) - Number(state.editTerm.target?.term_years ?? 1)
)

// A trial only a superadmin can change: given with the grant (source superadmin).
function onTrial(companyApp: any) {
    return companyApp?.trial?.can_edit === true && companyApp.trial.status === 'active'
}
// Ended with no paid seats behind it: access is gone until it is restarted or the app is bought.
function trialEnded(companyApp: any) {
    return companyApp?.trial?.can_edit === true && companyApp.trial.status !== 'active' && !(companyApp.active_quantity > 0)
}
function trialEndsLabel(companyApp: any) {
    const endsAt = companyApp?.trial?.ends_at
    return endsAt ? t('superadmin.companies.companyApps.trial.endsOn', { date: new Date(endsAt).toLocaleDateString() }) : ''
}

const trialDaysValid = computed(() => {
    const days = Number(state.trial.days)
    return Number.isInteger(days) && days >= 1 && days <= 365
})

function openTrialModal(companyApp: any) {
    state.trial.target = companyApp
    state.trial.days = Math.max(1, Number(companyApp?.trial?.days) || 14)
    state.trial.isOpen = true
}

async function submitTrial() {
    const target = state.trial.target
    if (!target?.application_uuid || !trialDaysValid.value) return
    state.trial.isSaving = true
    try {
        await licenseService.extendApplicationTrial(companyUuid as string, target.application_uuid, Number(state.trial.days))
        state.trial.isOpen = false
        successAlert(t('superadmin.companies.companyApps.trial.updated'), t('superadmin.companies.companyApps.trial.updatedBody', { name: target.name, days: Number(state.trial.days) }))
        fetchCompanyApps()
    } catch (error: any) {
        state.error = error
    }
    state.trial.isSaving = false
}

function confirmEndTrial(companyApp: any) {
    state.appToEndTrial = companyApp
    state.endTrialOpen = true
}

async function endTrial() {
    if (!state.appToEndTrial) return
    state.isAdjusting = true
    try {
        await licenseService.endApplicationTrial(companyUuid as string, state.appToEndTrial.application_uuid)
        successAlert(t('superadmin.companies.companyApps.trial.endedAlert'), state.appToEndTrial.name)
        fetchCompanyApps()
    } catch (error: any) {
        state.error = error
    }
    state.isAdjusting = false
}

onMounted(() => {
    loadBillingMethod()
    fetchCompanyApps()
})

async function fetchCompanyApps() {
    state.error = {}
    state.isTableLoading = true
    try {
        const params = {
            page: currentTablePage,
            sortField: state.sortData.sortField,
            sortOrder: state.sortData.sortOrder,
            ...state.dataFilter
        }
        const response = await companyService.getCompanyApps(companyUuid, params)
        if (response) {
            state.companyApps = response
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function previous() {
    currentTablePage--
    fetchCompanyApps()
}

function next() {
    currentTablePage++
    fetchCompanyApps()
}

function handleSort({ sort, column }: { sort: string | null; column: string | null }) {
    state.sortData.sortField = column ?? 'id'
    state.sortData.sortOrder = sort ?? 'descend'
    currentTablePage = 1
    fetchCompanyApps()
}

function debouncedSearch() {
    clearTimeout(searchTimeout)
    searchTimeout = setTimeout(() => {
        const trimmed = searchQuery.value.trim()
        state.dataFilter.search = trimmed.length ? Array(trimmed.split(/\s+/)) : null
        currentTablePage = 1
        fetchCompanyApps()
    }, 350)
}

function openIncrement(companyApp: any) {
    state.appToIncrease = companyApp
    state.incrementQuantity = 1
    state.incrementOpen = true
}

async function increment() {
    const companyApp = state.appToIncrease
    const quantity = Math.floor(Number(state.incrementQuantity))
    if (!companyApp || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000) return

    state.isAdjusting = true
    try {
        const response = await licenseService.adjustApplicationQuantity(companyUuid as string, companyApp.application_uuid, quantity)
        // Adding seats is a grant: say which invoice, how much and how it is billed.
        const toast = grantToast(response?.data)
        successAlert(t('superadmin.companies.companyApps.table.increaseSuccess'), toast
            ? `${quantity} × ${companyApp.name}. ${t(toast.key, { ...toast.params, amount: formatAmount(toast.params.amount ?? 0, 'DKK') })}`
            : `${quantity} × ${companyApp.name}`)
        fetchCompanyApps()
    } catch (error: any) {
        state.error = error
    }
    state.isAdjusting = false
}

function confirmDecrement(companyApp: any) {
    state.appToAdjust = companyApp
    state.decrementConfirmOpen = true
}

async function decrement() {
    if (!state.appToAdjust) return
    state.isAdjusting = true
    try {
        await licenseService.adjustApplicationQuantity(companyUuid as string, state.appToAdjust.application_uuid, -1)
        successAlert(t('superadmin.companies.companyApps.table.decreaseSuccess'), state.appToAdjust.name)
        fetchCompanyApps()
    } catch (error: any) {
        state.error = error
    }
    state.isAdjusting = false
}

function confirmToggleStatus(companyApp: any) {
    state.appToToggle = companyApp
    state.toggleConfirmOpen = true
}

async function toggleStatus() {
    if (!state.appToToggle) return
    state.isAdjusting = true
    try {
        const activate = !(state.appToToggle.active_quantity > 0)
        await licenseService.toggleAppStatus(companyUuid as string, state.appToToggle.application_uuid, activate)
        successAlert(
            activate
                ? t('superadmin.companies.companyApps.alert.appSuccessfullyActivated')
                : t('superadmin.companies.companyApps.alert.appSuccessfullyDeactivated'),
            state.appToToggle.name,
        )
        fetchCompanyApps()
    } catch (error: any) {
        state.error = error
    }
    state.isAdjusting = false
}

function openDatesModal(companyApp: any) {
    state.dates.target = companyApp
    state.dates.isOpen = true
}

function openEditTermModal(companyApp: any) {
    state.editTerm.target = companyApp
    state.editTerm.termYears = companyApp?.term_years ?? 1
    state.editTerm.createdAt = ''
    state.editTerm.isOpen = true
}

async function submitEditTerm() {
    const target = state.editTerm.target
    if (!target?.application_uuid || !state.editTerm.termYears || state.editTerm.termYears < 1 || state.editTerm.termYears > 10) return
    state.editTerm.isSaving = true
    try {
        const params: { term_years: number; created_at?: string; pays_via_leverandorservice?: boolean } = {
            term_years: state.editTerm.termYears,
            pays_via_leverandorservice: !!billing.value?.leverandorservice,
        }
        if (state.editTerm.createdAt) {
            params.created_at = state.editTerm.createdAt
        }
        await licenseService.updateApplicationSeatsTerm(companyUuid as string, target.application_uuid, params)
        state.editTerm.isOpen = false
        successAlert(`${t('alert.success')}!`, `${t('superadmin.companies.licenseOverview.editTerm.updated')}.`)
        fetchCompanyApps()
    } catch (error: any) {
        state.error = error
    }
    state.editTerm.isSaving = false
}
</script>