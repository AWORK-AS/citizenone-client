<template>
    <div>
        <NuxtLayout name="superadmin">

            <Head>
                <Title>{{ $t('superadmin.companies.companies') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #header>
                <span v-if="state.company?.name" class="font-semibold">{{ state.company.name }}</span>
                <span v-else>{{ $t('superadmin.companies.companies') }}</span>
            </template>

            <div>
                <ModulesSuperadminCompanyHeader>
                    <template #actions>
                        <button
                            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 transition-colors"
                            @click="impersonateCompany">
                            <Icon name="ph:user-switch" class="w-4 h-4" />
                            Log ind som kunde
                        </button>
                        <button v-if="state.company?.billing_method === 'card' && can('manage_financials')"
                            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 transition-colors"
                            @click="sendCardUpdateLink">
                            <Icon name="ph:envelope" class="w-4 h-4" />
                            Send kortlink
                        </button>
                    </template>
                </ModulesSuperadminCompanyHeader>

                <LoadingSpinner :isActive="state.isPageLoading">
                    <Alert type="danger" :text="state?.error?.message"
                        v-if="state.error?.message && state.error.message.length > 0" />

                    <div v-if="!state.isPageLoading && state.company" class="space-y-6">

                        <!-- Industry defaults. Only changes what the company can see, and the
                             previous state is kept so it can be undone. -->
                        <div class="bg-white rounded-xl border border-gray-200 p-6">
                            <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                                <div>
                                    <h3 class="text-base font-bold text-gray-900">Brancheopsætning</h3>
                                    <p class="text-sm text-gray-500 mt-1 max-w-2xl">
                                        Sætter firmaets sider, modulvalg, feltopsætning og ord til branchens standard.
                                        Rører ingen borgere, journaler eller vagtplaner - kun hvad der er synligt.
                                    </p>
                                    <p v-if="state.industryDefaults?.applied_at" class="text-sm text-gray-600 mt-2">
                                        Anvendt {{ formatDateToReadable(state.industryDefaults.applied_at) }}
                                    </p>
                                    <p v-else class="text-sm text-gray-400 mt-2">Ikke anvendt endnu</p>
                                </div>
                                <div class="flex items-center gap-2 flex-shrink-0">
                                    <FormButton v-if="state.industryDefaults?.can_revert" type="button" buttonStyle="cancel"
                                        :disabled="state.isApplyingDefaults" @click="revertIndustryDefaults">
                                        Fortryd
                                    </FormButton>
                                    <FormButton type="button" buttonStyle="primary"
                                        :disabled="state.isApplyingDefaults" @click="confirmApplyDefaults">
                                        Anvend branchens standard
                                    </FormButton>
                                </div>
                            </div>
                        </div>

                        <!-- FMK: the setup is sold first ("Bestil FMK" raises its invoice) and the
                             customer follows the guide. "FMK klar" lets the customer buy licences
                             and mails the company's admins. -->
                        <div class="bg-white rounded-xl border border-gray-200 p-6">
                            <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                                <div>
                                    <h3 class="text-base font-bold text-gray-900">FMK</h3>
                                    <p v-if="state.fmk?.status === 'live'" class="text-sm text-gray-600 mt-1">
                                        Live siden {{ formatDate(state.fmk.live_at) }}
                                    </p>
                                    <p v-else-if="state.fmk?.status === 'ordered'" class="text-sm text-gray-600 mt-1">
                                        Bestilt {{ formatDate(state.fmk.ordered_at) }}<template v-if="state.fmk.ordered_by"> af {{ state.fmk.ordered_by }}</template>
                                    </p>
                                    <p v-else-if="state.fmk?.status === 'awaiting_payment'" class="text-sm text-gray-600 mt-1">
                                        Bestilt. Venter på, at kunden betaler opsætningen<template v-if="state.fmk.setup_invoice_number"> (faktura {{ state.fmk.setup_invoice_number }})</template>
                                    </p>
                                    <p v-else class="text-sm text-gray-400 mt-1">Ikke bestilt</p>
                                    <p v-if="['ordered', 'live'].includes(state.fmk?.status)" class="text-sm text-gray-600 mt-1">
                                        {{ fmkProgressText(state.fmk) }}
                                    </p>
                                    <p v-if="state.fmk?.status === 'ordered' && !state.fmk.setup_charged" class="text-sm text-gray-600 mt-1">
                                        Ældre bestilling: kunden betaler opsætningen sammen med de første licenser.
                                    </p>
                                    <p v-if="fmkMailed" class="mt-1 flex items-start gap-1.5 text-sm"
                                        :class="fmkMailed.warning ? 'text-amber-700' : 'text-gray-600'">
                                        <Icon :name="fmkMailed.warning ? 'ph:warning' : 'ph:envelope-simple'" class="mt-0.5 h-4 w-4 flex-none" />
                                        <span>{{ fmkMailed.text }}</span>
                                    </p>
                                </div>
                                <div class="flex flex-shrink-0 flex-wrap gap-2">
                                    <FormButton v-if="canOrderFmk" type="button" buttonStyle="action"
                                        :disabled="state.isOrderingFmk" @click="state.modal.isFmkOrderOpen = true">
                                        {{ state.fmk.status === 'live' ? 'Fakturér opsætning' : 'Bestil FMK' }}
                                    </FormButton>
                                    <FormButton v-if="state.fmk && state.fmk.status !== 'live' && can('manage_companies')"
                                        type="button" buttonStyle="primary"
                                        :disabled="state.isMarkingFmkLive" @click="state.modal.isFmkLiveOpen = true">
                                        FMK klar
                                    </FormButton>
                                </div>
                            </div>
                        </div>

                        <DialogConfirmation :isModalOpen="state.modal.isFmkOrderOpen"
                            title="Bestil FMK"
                            :message="fmkOrderMessage"
                            @close="state.modal.isFmkOrderOpen = false" @confirm="orderFmkSetup" />

                        <DialogConfirmation :isModalOpen="state.modal.isFmkLiveOpen"
                            title="FMK klar"
                            message="Er FMK-integrationen sat op og testet for denne virksomhed? Kunden kan derefter købe licenser til FMK, og virksomhedens administratorer får en mail om, at FMK er klar."
                            @close="state.modal.isFmkLiveOpen = false" @confirm="markFmkLive" />

                        <DialogConfirmation :isModalOpen="state.modal.isApplyDefaultsOpen"
                            title="Anvend branchens standard"
                            :message="`Firmaets sider, modulvalg, feltopsætning og ord sættes til standarden for branchen. Ingen data slettes, og du kan fortryde bagefter.`"
                            @close="state.modal.isApplyDefaultsOpen = false" @confirm="applyIndustryDefaults" />

                        <!-- Stats row -->
                        <div class="grid grid-cols-2 md:grid-cols-5 gap-4">
                            <div class="bg-white rounded-xl border border-gray-200 p-4">
                                <p class="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Slutbrugere</p>
                                <p class="text-2xl font-bold text-gray-900">
                                    {{ state.company?.is_active ? (state.userCount ?? '—') : '—' }}
                                </p>
                                <p class="text-xs text-gray-400 mt-0.5">aktive brugere</p>
                            </div>
                            <div class="bg-white rounded-xl border border-gray-200 p-4">
                                <p class="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Licenser brugt</p>
                                <p class="text-2xl font-bold text-gray-900">
                                    {{ state.licensesCount?.data?.used ?? 0 }}
                                    <span class="text-base font-normal text-gray-400">/ {{ state.licensesCount?.data?.total ?? 0 }}</span>
                                </p>
                                <div class="mt-2 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                    <div class="h-full bg-primary rounded-full"
                                        :style="{ width: licencePercent + '%' }"></div>
                                </div>
                            </div>
                            <div class="bg-white rounded-xl border border-gray-200 p-4">
                                <p class="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Ubrugte licenser</p>
                                <p class="text-2xl font-bold text-gray-900">{{ state.licensesCount?.data?.unused ?? 0 }}</p>
                                <p class="text-xs text-gray-400 mt-0.5">tilgængelige</p>
                            </div>
                            <div class="bg-white rounded-xl border border-gray-200 p-4">
                                <p class="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Aktive apps</p>
                                <p class="text-2xl font-bold text-gray-900">{{ state.apps.length }}</p>
                                <p class="text-xs text-gray-400 mt-0.5">moduler aktiveret</p>
                            </div>
                            <SuperadminCompanyStorageStat :companyUuid="(companyUuid as string)" />
                        </div>

                        <SuperadminCompanyStorageBreakdown :companyUuid="(companyUuid as string)" />

                        <!-- Details + apps row -->
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">

                            <!-- Company info -->
                            <div class="bg-white rounded-xl border border-gray-200 p-5">
                                <h3 class="text-sm font-semibold text-gray-700 mb-4">Virksomhedsoplysninger</h3>
                                <div class="space-y-3">
                                    <div v-if="state.company?.email" class="flex items-center gap-3 text-sm">
                                        <Icon name="ph:envelope" class="w-4 h-4 text-gray-400 flex-shrink-0" />
                                        <span class="text-gray-600">{{ state.company.email }}</span>
                                    </div>
                                    <div v-if="state.company?.phone" class="flex items-center gap-3 text-sm">
                                        <Icon name="ph:phone" class="w-4 h-4 text-gray-400 flex-shrink-0" />
                                        <span class="text-gray-600">{{ state.company.phone }}</span>
                                    </div>
                                    <div v-if="state.company?.cvr" class="flex items-center gap-3 text-sm">
                                        <Icon name="ph:identification-card" class="w-4 h-4 text-gray-400 flex-shrink-0" />
                                        <span class="text-gray-600">CVR: {{ state.company.cvr }}</span>
                                    </div>
                                    <div v-if="state.company?.website" class="flex items-center gap-3 text-sm">
                                        <Icon name="ph:globe" class="w-4 h-4 text-gray-400 flex-shrink-0" />
                                        <a :href="state.company.website" target="_blank"
                                            class="text-primary hover:underline truncate">{{ state.company.website }}</a>
                                    </div>
                                    <div v-if="state.company?.subscription?.expires_at" class="flex items-center gap-3 text-sm">
                                        <Icon name="ph:calendar" class="w-4 h-4 text-gray-400 flex-shrink-0" />
                                        <span class="text-gray-600">
                                            Udløber:
                                            <span :class="isExpiringSoon ? 'text-orange-600 font-medium' : ''">
                                                {{ formatDate(state.company.subscription.expires_at) }}
                                            </span>
                                            <span v-if="isExpiringSoon" class="ml-1 text-xs bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full font-medium">
                                                Udløber snart
                                            </span>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <!-- Enabled apps / modules -->
                            <div class="bg-white rounded-xl border border-gray-200 p-5">
                                <h3 class="text-sm font-semibold text-gray-700 mb-4">Aktiverede apps / moduler</h3>
                                <div v-if="state.isAppsLoading" class="flex justify-center py-4">
                                    <Icon name="ph:spinner" class="w-5 h-5 text-gray-400 animate-spin" />
                                </div>
                                <div v-else-if="!state.apps.length" class="text-sm text-gray-400 py-2">
                                    Ingen apps aktiveret
                                </div>
                                <div v-else class="space-y-2">
                                    <div v-for="(app, i) in state.apps" :key="i"
                                        class="flex items-center justify-between py-2 border-b border-gray-50 last:border-b-0">
                                        <div class="flex items-center gap-2.5">
                                            <div class="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                                                <Icon name="ph:squares-four" class="w-4 h-4 text-primary" />
                                            </div>
                                            <span class="text-sm font-medium text-gray-700">{{ app?.name }}</span>
                                        </div>
                                        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                                            <span class="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                                            Aktiv
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Subscription card -->
                        <div v-if="state.subscription" class="bg-white rounded-xl border border-gray-200 p-5">
                            <h3 class="text-sm font-semibold text-gray-700 mb-4">{{ $t('subscription.currentSubscription') }}</h3>
                            <div class="flex flex-wrap items-center gap-6">
                                <div>
                                    <p class="text-xs text-gray-500">Plan</p>
                                    <p class="font-semibold text-gray-900 mt-0.5">{{ state.subscription?.data?.deal?.name || '—' }}</p>
                                </div>
                                <div>
                                    <p class="text-xs text-gray-500">Pris</p>
                                    <Tooltip v-if="subscriptionAgreement" :text="$t('superadmin.companies.contract.agrAgreementChipHelp')"
                                        position="top" wrap>
                                        <p class="font-semibold text-gray-900 mt-0.5">
                                            {{ $t('superadmin.companies.contract.agrAgreementName', { name: subscriptionAgreement.name }) }}
                                        </p>
                                    </Tooltip>
                                    <p v-else class="font-semibold text-gray-900 mt-0.5">
                                        {{ ['monthly', 'custom_monthly'].includes(state.subscription?.data?.type)
                                            ? formatAmount(state.subscription?.data?.deal?.monthly_price ?? 0, 'DKK')
                                            : formatAmount(state.subscription?.data?.deal?.yearly_price ?? 0, 'DKK') }}
                                        / {{ ['monthly', 'custom_monthly'].includes(state.subscription?.data?.type) ? 'md.' : 'år' }}
                                    </p>
                                </div>
                                <div>
                                    <p class="text-xs text-gray-500">Brugere inkluderet</p>
                                    <p class="font-semibold text-gray-900 mt-0.5">{{ state.subscription?.data?.deal?.users ?? '—' }}</p>
                                </div>
                                <div>
                                    <p class="text-xs text-gray-500">Lager</p>
                                    <p class="font-semibold text-gray-900 mt-0.5">{{ state.subscription?.data?.deal?.storage_size ?? '—' }}</p>
                                </div>
                            </div>
                        </div>


                        <ModulesSuperadminCompanyBillingMethod :companyUuid="(companyUuid as string)"
                            :underAgreement="!!subscriptionAgreement" />


                    </div>
                </LoadingSpinner>
            </div>

            <ModulesSuperadminSupportAccessRequestDialog :isOpen="supportAccess.isOpen"
                :accountUuid="supportAccess.accountUuid" :accountName="supportAccess.accountName"
                @close="supportAccess.isOpen = false" @requested="supportAccess.isOpen = false" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { companyService } from '@/components/api/superadmin/CompanyService'
import { fmkMailedText, fmkProgressText } from '@/composables/fmkSetup'
import { licenseService } from '@/components/api/superadmin/LicenseService'
import { industryService } from '@/components/api/superadmin/IndustryService'
import { useAmountFormatter } from '@/composables/amountFormatter'
import { subscriptionAgreementView } from '@/composables/agreements'
import { useAlert } from '@/composables/alert'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { useI18n } from 'vue-i18n'
import { usePermissions } from '@/composables/usePermissions'
import type { Error } from '@/types'

const runtimeConfig = useRuntimeConfig()
const { formatAmount } = useAmountFormatter()
const { successAlert, errorAlert } = useAlert()

// Asking the customer for access, when they have not approved it yet.
const supportAccess = reactive({ isOpen: false, accountUuid: null as string | null, accountName: '' })
const { formatDateToReadable } = useDatetimeFormatter()
const { t } = useI18n()
const router = useRouter()
const companyUuid = router?.currentRoute?.value?.params?.company_uuid

const subscriptionAgreement = computed(() => subscriptionAgreementView(state.subscription?.data).agreement)

const { can } = usePermissions()

const state = reactive({
    company: null as any,
    industryDefaults: null as any,
    isApplyingDefaults: false,
    modal: { isApplyDefaultsOpen: false, isFmkLiveOpen: false, isFmkOrderOpen: false },
    fmk: null as null | { status: 'none' | 'ordered' | 'live', ordered_at: string | null, ordered_by: string | null, live_at: string | null },
    isMarkingFmkLive: false,
    isOrderingFmk: false,
    subscription: null as any,
    licensesCount: null as any,
    apps: [] as any[],
    userCount: null as any,
    error: {} as Error,
    isPageLoading: false,
    isAppsLoading: false,
})

const licencePercent = computed(() => {
    const used = state.licensesCount?.data?.used ?? 0
    const total = state.licensesCount?.data?.total ?? 0
    if (!total) return 0
    return Math.min(100, Math.round((used / total) * 100))
})

const isExpiringSoon = computed(() => {
    const exp = state.company?.subscription?.expires_at
    if (!exp) return false
    const diff = new Date(exp).getTime() - Date.now()
    return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000 // within 30 days
})

function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString('da-DK', { day: 'numeric', month: 'long', year: 'numeric' })
}

onMounted(() => {
    fetchAll()
})

async function fetchAll() {
    state.error = {}
    state.isPageLoading = true
    await Promise.allSettled([
        fetchCompany(),
        fetchSubscription(),
        fetchLicensesCount(),
        fetchApps(),
        fetchIndustryDefaults(),
        fetchFmkStatus(),
    ])
    state.isPageLoading = false
}

async function fetchIndustryDefaults() {
    try {
        const response = await industryService.getCompanyIndustryDefaults(companyUuid)
        state.industryDefaults = response?.data ?? null
    } catch (error: any) {
        // A company whose industry has no defaults is not an error worth a banner.
        state.industryDefaults = null
    }
}

async function fetchFmkStatus() {
    try {
        const response = await companyService.getFmkStatus(companyUuid)
        state.fmk = response?.data ?? null
    } catch (_) {
        state.fmk = null
    }
}

// Nothing is invoiced yet, and it is not an older order (those pay with the first licences).
const fmkMailed = computed(() => fmkMailedText(state.fmk as any))

const canOrderFmk = computed(() => !!state.fmk && !state.fmk.setup_charged
    && ['none', 'live'].includes(state.fmk.status) && can('manage_licenses'))

const fmkOrderMessage = computed(() => state.fmk?.pays_by_invoice
    ? 'Kunden faktureres for opsætningen af FMK med det samme: opsætningsprisen plus fakturagebyr og moms. Administratorerne får en mail med guiden. Licenserne pr. medarbejder købes først, når FMK er klar.'
    : 'Kunden betaler med kort. Der oprettes en ubetalt faktura for opsætningen, og administratorerne får en mail om at betale den. Guiden åbner, når den er betalt. Licenserne pr. medarbejder købes først, når FMK er klar.')

async function orderFmkSetup() {
    state.modal.isFmkOrderOpen = false
    state.error = {}
    state.isOrderingFmk = true
    try {
        const response = await companyService.orderFmkSetup(companyUuid)
        if (response?.data) {
            state.fmk = response.data
            const mailed = response.data.customer_mailed_to ?? []
            successAlert(`${t('alert.success')}!`, mailed.length
                ? `FMK er bestilt. Mail sendt til ${mailed.join(', ')}`
                : 'FMK er bestilt, men kunden har ingen administrator med en e-mailadresse. Kontakt kunden.')
        }
    } catch (error: any) {
        state.error = error
    }
    state.isOrderingFmk = false
}

async function markFmkLive() {
    state.modal.isFmkLiveOpen = false
    state.error = {}
    state.isMarkingFmkLive = true
    try {
        const response = await companyService.markFmkLive(companyUuid)
        if (response?.data) {
            state.fmk = response.data
            successAlert(`${t('alert.success')}!`, 'FMK er markeret klar, og administratorerne har fået besked')
        }
    } catch (error: any) {
        state.error = error
    }
    state.isMarkingFmkLive = false
}

function confirmApplyDefaults() {
    state.modal.isApplyDefaultsOpen = true
}

async function applyIndustryDefaults() {
    state.error = {}
    state.isApplyingDefaults = true
    try {
        const response = await industryService.applyCompanyIndustryDefaults(companyUuid)
        if (response) {
            successAlert(`${t('alert.success')}!`, 'Brancheopsætningen er anvendt')
            await fetchIndustryDefaults()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isApplyingDefaults = false
}

async function revertIndustryDefaults() {
    state.error = {}
    state.isApplyingDefaults = true
    try {
        const response = await industryService.revertCompanyIndustryDefaults(companyUuid)
        if (response) {
            successAlert(`${t('alert.success')}!`, 'Brancheopsætningen er fortrudt')
            await fetchIndustryDefaults()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isApplyingDefaults = false
}

async function fetchCompany() {
    try {
        const response = await companyService.getCompany(companyUuid)
        if (response) state.company = response?.data ?? response
    } catch (error: any) { state.error = error }
}

async function fetchSubscription() {
    try {
        const response = await licenseService.getSubscription(companyUuid)
        if (response) state.subscription = response
    } catch (_) { /* no subscription is fine */ }
}

async function fetchLicensesCount() {
    try {
        const response = await licenseService.getLicensesCount(companyUuid)
        if (response) state.licensesCount = response
    } catch (_) { }
}

async function fetchApps() {
    state.isAppsLoading = true
    try {
        const response = await companyService.getCompanyApps(companyUuid, { page: 1 })
        if (response) state.apps = response?.data ?? []
    } catch (_) { state.apps = [] }
    state.isAppsLoading = false
}

async function impersonateCompany() {
    try {
        const response = await companyService.impersonateCompany(companyUuid)
        if (response?.impersonation_token) {
            const appUrl = runtimeConfig.public.appUserUrl || '/'
            window.open(`${appUrl}?impersonate_token=${response.impersonation_token}`, '_blank')
        }
    } catch (error: any) {
        // Without the customer's approval the answer names the admin that was
        // tried: open the request for that account. It used to open an empty
        // tab, which left nowhere to send the request from.
        if (error?.code === 'support_access_required' && error?.account?.uuid) {
            supportAccess.accountUuid = error.account.uuid
            supportAccess.accountName = [error.account.firstname, error.account.lastname].filter(Boolean).join(' ')
            supportAccess.isOpen = true
        } else {
            errorAlert(t('alert.warning'), error?.message ?? '')
        }
    }
}

async function sendCardUpdateLink() {
    try {
        await companyService.sendCardUpdateLink(companyUuid)
        successAlert('Sendt!', 'Kortupdate-link er sendt til kunden.')
    } catch (_) { }
}

</script>
