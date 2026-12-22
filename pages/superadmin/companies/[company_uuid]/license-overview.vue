<template>
    <div>
        <NuxtLayout name="superadmin">

            <Head>
                <Title>{{ $t('superadmin.accounts.accounts') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #header>{{ $t('superadmin.accounts.accounts') }}</template>

            <div class="p-1">
                <ModulesSuperadminCompanyHeader />


                <div v-if="canManageLicenses || canCreateOrder" class="flex flex-wrap items-center justify-end gap-2 mb-4">
                    <!-- An invoice customer gets one order: one invoice, one fee, one e-conomic draft.
                         A card customer's order goes out as an offer, paid by card on acceptance. -->
                    <p v-if="canCreateOrder" class="text-[12px] text-ink-muted mr-auto">
                        {{ $t(billing?.billing_method === 'invoice' ? 'superadmin.companyOrders.entryHint' : 'superadmin.companyOrders.entryHintCard') }}
                    </p>
                    <FormButton v-if="canCreateOrder" buttonStyle="primary" :disabled="state.creatingOrder"
                        @click="createOrder" data-testid="new-order">
                        <Icon name="ph:shopping-cart" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('superadmin.companyOrders.new') }}
                    </FormButton>
                    <FormButton v-if="canManageLicenses" buttonStyle="action" @click="openGrantModal">
                        <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('superadmin.companies.licenseOverview.grant.addLicenses') }}
                    </FormButton>
                </div>

                <div class="w-full">
                    <LoadingSpinner :isActive="state.isPageLoading">
                        <Alert type="danger" :text="state?.error?.message"
                            v-if="state.error?.message && state.error.message.length > 0" />
                        <div v-if="!state.isPageLoading">
                            <div class="lg:flex gap-8">
                                <div class="isolate w-full max-w-md">
                                    <h3 class="py-3 text-sm font-semibold">
                                        {{ $t('subscription.currentSubscription') }}
                                    </h3>
                                    <div v-if="state?.subscriptions?.data?.length === 0"
                                        class="bg-white ring-1 ring-gray-200 rounded-md p-8 xl:p-10">
                                        <h3 class="text-xl font-semibold leading-7">
                                            {{
                                                $t('superadmin.companies.subscriptions.noSubscription.noActiveSubscription')
                                            }}
                                        </h3>
                                        <p class="mt-4 text-sm text-gray-600 leading-6">
                                            {{
                                                $t('superadmin.companies.subscriptions.noSubscription.itLooksLikeThisCompanyDontHaveAnActiveSubscriptionAtTheMoment')
                                            }}.
                                        </p>
                                        <div v-if="canManageLicenses" class="mt-6">
                                            <FormButton buttonStyle="primary" class="w-full" @click="openAddSubscriptionModal">
                                                <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                                                {{ $t('superadmin.companies.licenseOverview.addSubscription.addSubscription') }}
                                            </FormButton>
                                        </div>
                                    </div>
                                    <div v-else class="bg-white ring-1 ring-gray-200 rounded-md p-8 xl:p-10">
                                        <div class="flex items-center justify-between gap-x-4">
                                            <h3 class="text-base font-semibold leading-7 text-tertiary">
                                                {{ state?.subscriptions?.data?.deal?.name }}
                                            </h3>
                                            <div v-if="canManageLicenses" class="flex items-center gap-x-2">
                                                <!-- Binding is the agreement's job when there is one. -->
                                                <Tooltip v-if="agreement && state?.subscriptions?.data?.type === 'custom_yearly'"
                                                    :text="$t('superadmin.companies.contract.agrManagedOnAgreementHelp')" position="top" wrap>
                                                    <NuxtLink :to="agreementsHref" class="co-action-btn">
                                                        {{ $t('superadmin.companies.licenseOverview.editTerm.editTerm') }}
                                                    </NuxtLink>
                                                </Tooltip>
                                                <button v-else-if="state?.subscriptions?.data?.type === 'custom_yearly'"
                                                    class="co-action-btn" @click="openEditTermModal(state.subscriptions.data)">
                                                    {{ $t('superadmin.companies.licenseOverview.editTerm.editTerm') }}
                                                </button>
                                                <Tooltip v-if="agreement" :text="$t('superadmin.companies.contract.agrEditSubscriptionCoveredHelp')" position="top" wrap>
                                                    <button class="co-action-btn" @click="openEditSubscriptionModal">
                                                        {{ $t('superadmin.companies.licenseOverview.editSubscription.editSubscription') }}
                                                    </button>
                                                </Tooltip>
                                                <button v-else class="co-action-btn" @click="openEditSubscriptionModal">
                                                    {{ $t('superadmin.companies.licenseOverview.editSubscription.editSubscription') }}
                                                </button>
                                            </div>
                                        </div>
                                        <p class="text-gray-600 mt-6 text-base leading-7">
                                            <span v-if="state?.subscriptions?.data?.deal?.name === 'Basis'">
                                                {{
                                                    $t('superadmin.companies.subscriptions.deal.perfectForLargerCompanies')
                                                }} 🚀
                                            </span>
                                            <span v-else>
                                                {{
                                                    $t('superadmin.companies.subscriptions.deal.goodForASmallTeam')
                                                }} 🤝
                                            </span>
                                        </p>
                                        <!-- Covered by an agreement: the agreement fixes the price, the list
                                             price only applies from renewal. -->
                                        <div v-if="agreement" class="mt-4 space-y-1.5">
                                            <p class="flex flex-wrap items-center gap-x-2 text-base font-semibold text-gray-900">
                                                <span>{{ $t('superadmin.companies.contract.agrAgreementName', { name: agreement.name }) }}</span>
                                                <Tooltip :text="$t('superadmin.companies.contract.agrAgreementChipHelp')" position="top" wrap>
                                                    <span class="co-badge co-badge-navy">{{ $t('superadmin.companies.contract.agrAgreementChip') }}</span>
                                                </Tooltip>
                                            </p>
                                            <Tooltip v-if="canViewFinancials" :text="$t('superadmin.companies.contract.agrListPriceHelp')" position="top" wrap class="!block">
                                                <p class="text-sm text-gray-500">
                                                    {{ $t('superadmin.companies.contract.agrListPrice', { price: formatAmount(listPrice, 'DKK'), unit: listPriceUnit, date: formatDate(agreement.ends_on) }) }}
                                                </p>
                                            </Tooltip>
                                            <Tooltip :text="$t('superadmin.agreements.help.renewalTerm')" position="top" wrap class="!block">
                                                <p class="text-sm text-gray-500">
                                                    {{ $t('superadmin.agreements.renewal.renewsFor', { term: agreementRenewal.months, billing: $t(`superadmin.agreements.renewal.billing.${agreementRenewal.billing}`) }) }}
                                                </p>
                                            </Tooltip>
                                            <ModulesSuperadminAgreementRenewalPlanChip v-if="agreement.renewal_plan_missing"
                                                :due="agreement.renewal_plan_due" />
                                            <div v-if="canViewFinancials && agreement.estimated_renewal_annual_value != null"
                                                class="flex flex-wrap items-center gap-2 text-sm text-gray-900">
                                                <Tooltip :text="$t('superadmin.agreements.renewal.expectedHelp')" position="top" wrap>
                                                    <span>{{ $t('superadmin.agreements.renewal.expected', { amount: formatNumber(agreement.estimated_renewal_annual_value) }) }}</span>
                                                </Tooltip>
                                                <Tooltip v-if="agreement.renewal_value_source"
                                                    :text="$t(`superadmin.agreements.renewal.sourceHelp.${agreement.renewal_value_source}`)"
                                                    position="top" wrap>
                                                    <span class="co-badge" :class="agreement.renewal_value_source === 'fallback' ? 'co-badge-gray' : 'co-badge-navy'">
                                                        {{ $t(`superadmin.agreements.renewal.sources.${agreement.renewal_value_source}`) }}
                                                    </span>
                                                </Tooltip>
                                                <Tooltip v-if="agreement.estimated_renewal_period_value != null"
                                                    :text="$t('superadmin.agreements.renewal.periodExpectedHelp')" position="top" wrap>
                                                    <span>{{ $t('superadmin.agreements.renewal.periodExpected', { amount: formatNumber(agreement.estimated_renewal_period_value) }) }}</span>
                                                </Tooltip>
                                            </div>
                                        </div>
                                        <p class="mt-4 flex items-baseline gap-x-2" v-else-if="canViewFinancials">
                                            <span class="text-3xl font-bold tracking-tight text-gray-900">
                                                {{ ['monthly', 'custom_monthly'].includes(state?.subscriptions?.data?.type) ?
                                                    formatAmount(state?.subscriptions?.data?.deal?.monthly_price ?? 0, 'DKK')
                                                    :
                                                    formatAmount(state?.subscriptions?.data?.deal?.yearly_price ?? 0, 'DKK')
                                                }}
                                            </span>
                                            <span class="text-base text-gray-500 lowercase">
                                                /{{ ['monthly', 'custom_monthly'].includes(state?.subscriptions?.data?.type) ?
                                                    $t('superadmin.companies.subscriptions.deal.month') :
                                                    $t('superadmin.companies.subscriptions.deal.year')
                                                }}
                                                {{ $t('excludeVat') }}
                                            </span>
                                        </p>
                                        <ul role="list" class="mt-8 space-y-3 text-sm leading-6 text-gray-600 sm:mt-10">
                                            <li class="flex gap-x-2">
                                                <Icon name="ph:check" class="h-6 w-5 flex-none text-primary"
                                                    aria-hidden="true" />
                                                {{ state?.subscriptions?.data?.deal?.users }}
                                                <span v-if="state?.subscriptions?.data?.deal?.users > 1">
                                                    {{ $t('superadmin.companies.subscriptions.deal.users') }}
                                                </span>
                                                <span v-else>
                                                    {{ $t('superadmin.companies.subscriptions.deal.user') }}
                                                </span>
                                            </li>
                                            <li class="flex gap-x-2">
                                                <Icon name="ph:check" class="h-6 w-5 flex-none text-primary"
                                                    aria-hidden="true" />
                                                {{ state?.subscriptions?.data?.deal?.departments }}
                                                <span v-if="state?.subscriptions?.data?.deal?.departments > 1">
                                                    {{ $t('superadmin.companies.subscriptions.deal.departments') }}
                                                </span>
                                                <span v-else>
                                                    {{ $t('superadmin.companies.subscriptions.deal.department') }}
                                                </span>
                                            </li>
                                            <li class="flex gap-x-2">
                                                <Icon name="ph:check" class="h-6 w-5 flex-none text-primary"
                                                    aria-hidden="true" />
                                                {{
                                                    $t('superadmin.companies.subscriptions.deal.unlimitedNumberOfCitizens')
                                                }}
                                            </li>
                                            <li class="flex gap-x-2">
                                                <Icon name="ph:check" class="h-6 w-5 flex-none text-primary"
                                                    aria-hidden="true" />
                                                {{ state?.subscriptions?.data?.deal?.storage_size }}
                                                {{ $t('superadmin.companies.subscriptions.deal.storageSpace') }}
                                            </li>
                                            <li class="flex gap-x-2">
                                                <Icon name="ph:check" class="h-6 w-5 flex-none text-primary"
                                                    aria-hidden="true" />
                                                <span v-if="state?.subscriptions?.data?.deal?.name === 'Pro'">
                                                    {{ $t('superadmin.companies.subscriptions.deal.telephoneSupport') }}
                                                </span>
                                                <span v-else>
                                                    {{ $t('superadmin.companies.subscriptions.deal.chatSupport') }}
                                                </span>
                                            </li>
                                            <li class="flex gap-x-2"
                                                v-if="state?.subscriptions?.data?.deal?.name === 'Pro'">
                                                <Icon name="ph:check" class="h-6 w-5 flex-none text-primary"
                                                    aria-hidden="true" />
                                                {{
                                                    $t('superadmin.companies.subscriptions.deal.automaticSynchronizationWithFMK')
                                                }}
                                            </li>
                                        </ul>

                                        <!-- Aftalen: hvornår den begyndte, hvor længe den
                                             løber, hvornår den fornyes, og hvad den er værd.
                                             Fornyelse er adskilt fra "Næste betaling" med
                                             vilje - de to datoer er ikke det samme. -->
                                        <Tooltip v-if="!agreement && runningAgreement" :text="$t('superadmin.companies.contract.agrRunningAgreementHelp')" position="top" wrap
                                            class="!block w-full">
                                            <p class="mt-6 rounded-md bg-sky-50 px-3 py-2 text-xs text-sky-900">
                                                {{ $t('superadmin.companies.contract.agrRunningAgreement', { name: runningAgreement.name, from: formatDate(runningAgreement.starts_on), to: formatDate(runningAgreement.ends_on) }) }}
                                                <NuxtLink :to="agreementsHref" class="underline font-medium ml-1">
                                                    {{ $t('superadmin.companies.contract.agrRunningAgreementLink') }}
                                                </NuxtLink>
                                            </p>
                                        </Tooltip>

                                        <dl v-if="contract || agreement"
                                            class="mt-8 border-t border-gray-200 pt-6 space-y-3 text-sm">
                                            <div v-if="!agreement" class="flex items-baseline justify-between gap-x-4">
                                                <dt class="text-gray-500">
                                                    {{ $t('superadmin.companies.contract.startedAt') }}
                                                </dt>
                                                <dd class="font-medium text-gray-900">
                                                    {{ formatDate(contract.started_at) }}
                                                </dd>
                                            </div>
                                            <div v-if="!agreement" class="flex items-baseline justify-between gap-x-4">
                                                <dt class="text-gray-500">
                                                    {{ $t('superadmin.companies.contract.term') }}
                                                </dt>
                                                <dd class="font-medium text-gray-900">
                                                    {{ $t('superadmin.companies.contract.months', { count: contract.term_months }) }}
                                                </dd>
                                            </div>
                                            <div v-if="!agreement" class="flex items-baseline justify-between gap-x-4">
                                                <dt class="text-gray-500">
                                                    {{ $t('superadmin.companies.contract.renewsAt') }}
                                                </dt>
                                                <dd class="font-medium text-gray-900">
                                                    {{ formatDate(contract.renews_at) }}
                                                </dd>
                                            </div>
                                            <template v-if="agreement">
                                                <div class="flex items-baseline justify-between gap-x-4">
                                                    <dt class="text-gray-500">{{ $t('superadmin.companies.contract.term') }}</dt>
                                                    <dd class="font-medium text-gray-900 text-right">
                                                        <Tooltip :text="$t('superadmin.companies.contract.agrAgreementPeriodHelp')" position="top" wrap>
                                                            <span>{{ $t('superadmin.companies.contract.agrAgreementPeriod', { from: formatDate(agreement.starts_on), to: formatDate(agreement.ends_on), months: agreement.term_months ?? '–' }) }}</span>
                                                        </Tooltip>
                                                    </dd>
                                                </div>
                                                <div class="flex items-baseline justify-between gap-x-4">
                                                    <dt class="text-gray-500">{{ $t('superadmin.companies.contract.renewsAt') }}</dt>
                                                    <dd class="font-medium text-gray-900 text-right">
                                                        {{ formatDate(agreement.ends_on) }}
                                                        <Tooltip v-if="agreement.notice_deadline" :text="$t('superadmin.companies.contract.agrNoticeDeadlineHelp')" position="top" wrap class="!block">
                                                            <span class="block text-xs font-normal text-gray-500">
                                                                {{ $t('superadmin.companies.contract.agrNoticeDeadline', { date: formatDate(agreement.notice_deadline) }) }}
                                                            </span>
                                                        </Tooltip>
                                                    </dd>
                                                </div>
                                            </template>
                                            <div v-if="contract && canViewFinancials"
                                                class="flex items-baseline justify-between gap-x-4 border-t border-gray-100 pt-3">
                                                <dt class="text-gray-500">
                                                    {{ $t('superadmin.companies.contract.tcv') }}
                                                </dt>
                                                <dd class="font-semibold text-gray-900">
                                                    {{ formatAmount(contract.total_contract_value, contract.currency) }}
                                                </dd>
                                            </div>
                                            <p v-if="contract && canViewFinancials" class="text-xs text-gray-400">
                                                {{ $t('superadmin.companies.contract.tcvHint') }}
                                            </p>

                                            <!-- Opsigelsen. Kun når der er en: et tomt
                                                 "Opsagt: —" på hver kunde ville gøre
                                                 den tilstand der betyder noget usynlig. -->
                                            <template v-if="contract?.is_cancelled">
                                                <div class="flex items-baseline justify-between gap-x-4 border-t border-gray-100 pt-3">
                                                    <dt class="text-amber-700">
                                                        {{ $t('superadmin.companies.contract.cancelledAt') }}
                                                    </dt>
                                                    <dd class="font-medium text-amber-700">
                                                        {{ formatDate(contract.cancelled_at) }}
                                                    </dd>
                                                </div>
                                                <div class="flex items-baseline justify-between gap-x-4">
                                                    <dt class="text-amber-700">
                                                        {{ $t('superadmin.companies.contract.endsAt') }}
                                                    </dt>
                                                    <dd class="font-medium text-amber-700">
                                                        {{ formatDate(contract.ends_at) }}
                                                    </dd>
                                                </div>
                                                <p class="text-xs text-gray-400">
                                                    {{ $t('superadmin.companies.contract.cancelledHint') }}
                                                </p>
                                            </template>

                                            <Tooltip v-if="canManageCompanies && agreement" :text="$t('superadmin.companies.contract.agrManagedOnAgreementHelp')" position="top" wrap>
                                                <NuxtLink :to="agreementsHref" class="text-xs text-primary hover:underline pt-1 inline-block">
                                                    {{ contract?.is_cancelled
                                                        ? $t('superadmin.companies.contract.editCancellation')
                                                        : $t('superadmin.companies.contract.recordCancellation') }}
                                                </NuxtLink>
                                            </Tooltip>
                                            <button v-else-if="canManageCompanies && contract" type="button" @click="openCancellation"
                                                class="text-xs text-primary hover:underline pt-1">
                                                {{ contract.is_cancelled
                                                    ? $t('superadmin.companies.contract.editCancellation')
                                                    : $t('superadmin.companies.contract.recordCancellation') }}
                                            </button>
                                        </dl>
                                    </div>
                                </div>
                                <div class="w-full">
                                    <div>
                                        <h3 class="py-3 text-sm font-semibold">
                                            {{ $t('settings.licenseOverview.licenses') }}
                                        </h3>
                                        <TabsLocal v-model="state.activeLicenseType" :tabs="[
                                            { key: 'user', label: $t('superadmin.companies.licenseOverview.userLicenses') },
                                            { key: 'department', label: $t('superadmin.companies.licenseOverview.departmentLicenses') },
                                        ]" class="mb-4" />
                                        <div class="bg-white ring-1 ring-gray-200 rounded-md p-8 xl:p-10 space-y-5">
                                            <div class="mb-5 flex items-center gap-x-5 justify-end">
                                                <div>
                                                    <span class="text-sm font-semibold">
                                                        {{ $t('settings.licenseOverview.usedLicense') }}:
                                                    </span>
                                                    {{ state.licensesCount?.data?.used ?? 0 }}
                                                </div>
                                                |
                                                <div>
                                                    <span class="text-sm font-semibold">
                                                        {{ $t('settings.licenseOverview.unusedLicense') }}:
                                                    </span>
                                                    {{ state.licensesCount?.data?.unused ?? 0 }}
                                                </div>
                                            </div>
                                            <TableSearch @search="handleSearch" />
                                            <div class="table-responsive">
                                                <Table :columnHeaders="state.columnHeaders" :data="state.licenses"
                                                    :isLoading="state.isTableLoading" :sortData="state.sortData"
                                                    @sort="sort">
                                                    <template #body
                                                        v-if="!(state.isTableLoading || (state.licenses?.data?.length === 0))">
                                                        <tr v-for="(license, index) in state.licenses?.data"
                                                            :key="index">
                                                            <td width="40%">
                                                                <span>{{ license?.license }}</span>
                                                            </td>
                                                            <td width="40%">
                                                                <span>
                                                                    {{ license?.licensed_user?.firstname }}
                                                                    {{ license?.licensed_user?.lastname }}
                                                                </span>
                                                            </td>
                                                            <td width="20%" data-testid="license-period">
                                                                <span class="text-sm">
                                                                    {{ license?.starts_at ? formatDate(license.starts_at) : '–' }}
                                                                    →
                                                                    {{ license?.ends_at ? formatDate(license.ends_at) : $t('superadmin.companies.licenseDates.noEnd') }}
                                                                </span>
                                                                <span v-if="license?.paid_via_invoice"
                                                                    class="ml-1 rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-700">
                                                                    {{ $t('superadmin.companies.licenseDates.paidBadge') }}
                                                                </span>
                                                            </td>
                                                            <td width="20%" class="text-right space-x-2">
                                                                <button v-if="canManageLicenses && license?.type !== 'free'"
                                                                    class="co-action-btn" data-testid="license-dates-btn"
                                                                    @click="openDatesModal(license)">
                                                                    {{ $t('superadmin.companies.licenseDates.action') }}
                                                                </button>
                                                                <button v-if="canManageLicenses && license?.type === 'custom_yearly'"
                                                                    class="co-action-btn"
                                                                    @click="openEditTermModal(license)">
                                                                    {{ $t('superadmin.companies.licenseOverview.editTerm.editTerm') }}
                                                                </button>
                                                                <button v-if="canManageLicenses && license?.type !== 'free'"
                                                                    class="co-action-btn-danger"
                                                                    @click="confirmRemoveLicense(license)">
                                                                    {{ $t('superadmin.companies.licenseOverview.removeLicense.remove') }}
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    </template>
                                                </Table>
                                            </div>
                                            <Pagination :data="state.licenses" @previous="previous" @next="next" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Storage -->
                            <div class="mt-8">
                                <div class="flex items-center justify-between mb-3">
                                    <h3 class="text-sm font-semibold">
                                        {{ $t('superadmin.companies.licenseOverview.storage.storage') }}
                                    </h3>
                                    <FormButton v-if="canManageLicenses" buttonStyle="action" @click="openGrantStorageModal">
                                        <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                                        {{ $t('superadmin.companies.licenseOverview.storage.grantStorage') }}
                                    </FormButton>
                                </div>
                                <div class="bg-white ring-1 ring-gray-200 rounded-md p-8 xl:p-10">
                                    <div v-if="state.storage.subscription" class="flex items-center justify-between">
                                        <div>
                                            <p class="text-base font-semibold text-tertiary">
                                                {{ state.storage.subscription.deal.name }}
                                            </p>
                                            <p class="text-sm text-gray-600 mt-1">
                                                {{ $t('superadmin.companies.licenseOverview.storage.used', {
                                                    used: formatStorageUsed(state.storage.storage_used_bytes, state.storage.storage_used_gb),
                                                    quota: state.storage.storage_quota_gb
                                                }) }}
                                            </p>
                                        </div>
                                        <button v-if="canManageLicenses" class="co-action-btn-danger"
                                            @click="state.removeStorage.isConfirmOpen = true">
                                            {{ $t('superadmin.companies.licenseOverview.storage.remove') }}
                                        </button>
                                    </div>
                                    <p v-else class="text-sm text-gray-600">
                                        {{ $t('superadmin.companies.licenseOverview.storage.none', {
                                            quota: state.storage.storage_quota_gb
                                        }) }}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </LoadingSpinner>
                </div>

                <div v-if="orderFlow && canViewFinancials" class="mt-8">
                    <ModulesSuperadminOrdersCompanyOrders :companyUuid="companyUuid" />
                </div>
            </div>

            <Modal size="sm" :title="$t('superadmin.companies.licenseOverview.grant.addLicenses')"
                :show="state.grant.isOpen" @close="state.grant.isOpen = false">
                <template #modal-body>
                    <div class="space-y-4">
                        <p class="text-sm text-gray-600">
                            {{ $t('superadmin.companies.licenseOverview.grant.description') }}
                        </p>
                        <div v-if="canCreateOrder" class="flex items-start gap-2 rounded-lg border border-line bg-accent-soft px-3 py-2 text-[13px] text-ink"
                            data-testid="grant-order-hint">
                            <Icon name="ph:shopping-cart" class="w-4 h-4 mt-px flex-shrink-0" aria-hidden="true" />
                            <div class="space-y-1">
                                <p>{{ $t('superadmin.companyOrders.grantHint') }}</p>
                                <button type="button" class="font-semibold text-secondary hover:underline" :disabled="state.creatingOrder"
                                    @click="state.grant.isOpen = false; createOrder()">
                                    {{ $t('superadmin.companyOrders.new') }}
                                </button>
                            </div>
                        </div>
                        <p class="text-sm font-semibold text-gray-900">
                            {{ state.activeLicenseType === 'department'
                                ? $t('superadmin.companies.licenseOverview.departmentLicenses')
                                : $t('superadmin.companies.licenseOverview.userLicenses') }}
                        </p>
                        <div class="space-y-1">
                            <FormLabel for="grant_quantity"
                                :label="$t('superadmin.companies.licenseOverview.grant.quantity')" />
                            <input id="grant_quantity" type="number" min="1" max="1000" v-model.number="state.grant.quantity"
                                class="appearance-none block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                        </div>
                        <div v-if="needsFrequencyPicker" class="space-y-1">
                            <FormLabel :label="$t('superadmin.companies.licenseOverview.grant.billingFrequency')" />
                            <fieldset :aria-label="$t('superadmin.companies.licenseOverview.grant.billingFrequency')">
                                <RadioGroup v-model="state.grant.frequency"
                                    class="grid grid-cols-2 gap-x-1 rounded-full p-2 text-center text-xs font-semibold leading-5 ring-1 ring-inset ring-gray-200">
                                    <RadioGroupOption as="template" v-for="option in ['monthly', 'yearly']" :key="option"
                                        :value="option" v-slot="{ checked }">
                                        <div
                                            :class="[checked ? 'bg-tertiary text-white' : 'text-gray-500', 'cursor-pointer rounded-full px-2.5 py-1']">
                                            {{ option === 'monthly'
                                                ? $t('superadmin.companies.licenseOverview.grant.monthly')
                                                : $t('superadmin.companies.licenseOverview.grant.yearly') }}
                                        </div>
                                    </RadioGroupOption>
                                </RadioGroup>
                            </fieldset>
                        </div>
                        <p v-else class="text-sm text-gray-600">
                            {{ $t('superadmin.companies.licenseOverview.grant.billingFixed', { frequency: fixedFrequencyLabel }) }}
                        </p>
                        <div class="space-y-1">
                            <FormLabel for="grant_term"
                                :label="$t('superadmin.companies.licenseOverview.grant.term.label')" />
                            <select id="grant_term" :value="state.grant.term" @change="onGrantTermChange"
                                data-testid="grant-term"
                                class="block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 bg-white focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm">
                                <option v-for="option in grantTermChoices" :key="option.value" :value="option.value">
                                    {{ $t(option.labelKey, option.params) }}
                                </option>
                            </select>
                        </div>

                        <!-- Sådan faktureres kunden: straight from the quote endpoint. -->
                        <section class="rounded-lg border px-3 py-3 text-[13px] space-y-2"
                            :class="grantNeedsReasonNow ? 'border-red-200 bg-red-50 text-red-900' : 'border-tertiary-50 bg-accent-soft text-ink'"
                            data-testid="grant-billing-box" aria-live="polite">
                            <div class="flex items-center justify-between gap-2">
                                <h3 class="font-semibold">{{ $t('superadmin.companies.licenseOverview.grant.billingBox.title') }}</h3>
                                <Icon v-if="state.grant.quoteLoading" name="ph:spinner" class="w-4 h-4 animate-spin text-accent" aria-hidden="true" />
                            </div>
                            <p v-if="state.grant.quoteError" class="text-red-700">{{ state.grant.quoteError }}</p>
                            <template v-else-if="state.grant.quote">
                                <ul class="space-y-0.5">
                                    <li v-for="line in state.grant.quote.lines" :key="line.type">
                                        <div v-if="line.paid > 0" class="flex justify-between gap-3">
                                            <span>{{ line.paid }} × {{ line.name }} à {{ formatAmount(line.unit_price, 'DKK') }}</span>
                                            <span class="tabular-nums">{{ formatAmount(line.amount, 'DKK') }}</span>
                                        </div>
                                        <div v-if="line.free > 0" class="flex justify-between gap-3 text-gray-600">
                                            <span>{{ $t('superadmin.companies.licenseOverview.grant.billingBox.included', { count: line.free }) }}</span>
                                            <span class="tabular-nums">{{ formatAmount(0, 'DKK') }}</span>
                                        </div>
                                    </li>
                                    <li v-if="state.grant.quote.fee > 0" class="flex justify-between gap-3">
                                        <span>{{ $t('superadmin.companies.licenseOverview.grant.billingBox.fee') }}</span>
                                        <span class="tabular-nums">{{ formatAmount(state.grant.quote.fee, 'DKK') }}</span>
                                    </li>
                                    <li class="flex justify-between gap-3 text-gray-600">
                                        <span>{{ $t('superadmin.companies.licenseOverview.grant.billingBox.vat') }}</span>
                                        <span class="tabular-nums">{{ formatAmount(state.grant.quote.vat, 'DKK') }}</span>
                                    </li>
                                    <li class="flex justify-between gap-3 font-semibold border-t border-current/10 pt-1">
                                        <span>{{ $t('superadmin.companies.licenseOverview.grant.billingBox.total') }}</span>
                                        <span class="tabular-nums">{{ formatAmount(state.grant.quote.total_amount, 'DKK') }}</span>
                                    </li>
                                </ul>
                                <p class="text-gray-600">
                                    {{ $t(state.grant.quote.prorated
                                        ? 'superadmin.companies.licenseOverview.grant.billingBox.periodProrated'
                                        : 'superadmin.companies.licenseOverview.grant.billingBox.period', {
                                        from: formatDate(state.grant.quote.period_from), to: formatDate(state.grant.quote.period_to) }) }}
                                </p>
                                <p class="flex items-start gap-2 font-medium" data-testid="grant-billing-sentence">
                                    <Icon :name="grantNeedsReasonNow ? 'ph:warning-circle' : 'ph:receipt'" class="w-4 h-4 mt-px flex-shrink-0" aria-hidden="true" />
                                    <span>{{ $t(grantBillingTextKey(state.grant.quote.billing), { customer: state.grant.quote.billing.customer_number ?? '—' }) }}</span>
                                </p>
                                <NuxtLink v-if="grantNeedsReasonNow" :to="`/superadmin/companies/${companyUuid}/overview`"
                                    class="underline underline-offset-2 text-xs font-medium">
                                    {{ $t('paymentDunning.grant.changeMethod') }}
                                </NuxtLink>
                            </template>
                        </section>

                        <div v-if="grantNeedsReasonNow" class="space-y-1">
                            <FormLabel for="grant_no_charge_reason"
                                :label="$t('superadmin.companies.licenseOverview.grant.noChargeReason')" />
                            <textarea id="grant_no_charge_reason" v-model="state.grant.reason" rows="3" maxlength="500" required
                                data-testid="grant-no-charge-reason"
                                class="block w-full px-4 py-2 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                            <p class="text-xs text-gray-500">{{ $t('superadmin.companies.licenseOverview.grant.noChargeReasonHint') }}</p>
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <FormButton buttonStyle="secondary" @click="state.grant.isOpen = false">
                                {{ $t('cancel') }}
                            </FormButton>
                            <FormButton buttonStyle="primary" :disabled="!grantSaveEnabled" @click="submitGrant"
                                data-testid="grant-save">
                                {{ grantSaveText }}
                            </FormButton>
                        </div>
                    </div>
                </template>
            </Modal>

            <Modal size="sm" :title="$t('superadmin.companies.licenseOverview.addSubscription.title')"
                :show="state.addSubscription.isOpen" @close="state.addSubscription.isOpen = false">
                <template #modal-body>
                    <div class="space-y-4">
                        <div class="space-y-1">
                            <FormLabel :label="$t('superadmin.companies.licenseOverview.addSubscription.plan')" />
                            <fieldset :aria-label="$t('superadmin.companies.licenseOverview.addSubscription.plan')">
                                <RadioGroup v-model="state.addSubscription.package"
                                    class="grid grid-cols-2 gap-x-1 rounded-full p-2 text-center text-xs font-semibold leading-5 ring-1 ring-inset ring-gray-200">
                                    <RadioGroupOption as="template" v-for="deal in state.addSubscription.deals"
                                        :key="deal.name" :value="deal.name" v-slot="{ checked }">
                                        <div
                                            :class="[checked ? 'bg-tertiary text-white' : 'text-gray-500', 'cursor-pointer rounded-full px-2.5 py-1']">
                                            {{ deal.name }}
                                        </div>
                                    </RadioGroupOption>
                                </RadioGroup>
                            </fieldset>
                        </div>
                        <div class="space-y-1">
                            <FormLabel :label="$t('superadmin.companies.licenseOverview.addSubscription.frequency')" />
                            <fieldset :aria-label="$t('superadmin.companies.licenseOverview.addSubscription.frequency')">
                                <RadioGroup v-model="state.addSubscription.frequency"
                                    class="grid grid-cols-2 gap-x-1 rounded-full p-2 text-center text-xs font-semibold leading-5 ring-1 ring-inset ring-gray-200">
                                    <RadioGroupOption as="template" v-for="option in ['monthly', 'yearly']" :key="option"
                                        :value="option" v-slot="{ checked }">
                                        <div
                                            :class="[checked ? 'bg-tertiary text-white' : 'text-gray-500', 'cursor-pointer rounded-full px-2.5 py-1']">
                                            {{ option === 'monthly'
                                                ? $t('superadmin.companies.licenseOverview.addSubscription.monthly')
                                                : $t('superadmin.companies.licenseOverview.addSubscription.yearly') }}
                                        </div>
                                    </RadioGroupOption>
                                </RadioGroup>
                            </fieldset>
                        </div>
                        <div class="space-y-1">
                            <FormLabel :label="$t('superadmin.companies.licenseOverview.addSubscription.billingMethod')" />
                            <fieldset :aria-label="$t('superadmin.companies.licenseOverview.addSubscription.billingMethod')">
                                <RadioGroup v-model="state.addSubscription.billingMethod" class="space-y-2">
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
                        <div v-if="state.addSubscription.billingMethod === 'manual_invoice'" class="space-y-1">
                            <ModulesSuperadminCompanyLeverandorserviceLine :leverandorservice="companyLeverandorservice" :companyUuid="(companyUuid as string)" />
                        </div>
                        <div v-if="addSubscriptionNeedsTermYears" class="space-y-1">
                            <FormLabel for="add_subscription_term_years"
                                :label="$t('superadmin.companies.licenseOverview.addSubscription.termYears')" />
                            <input id="add_subscription_term_years" type="number" min="1" max="10"
                                v-model.number="state.addSubscription.termYears"
                                class="appearance-none block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                            <p class="text-xs text-gray-500">
                                {{ $t('superadmin.companies.licenseOverview.addSubscription.termYearsHint') }}
                            </p>
                        </div>
                        <div class="rounded-lg bg-gray-50 p-3 space-y-1 text-sm">
                            <div class="flex justify-between text-gray-600">
                                <span>{{ $t('superadmin.companies.licenseOverview.addSubscription.unitPrice') }}</span>
                                <span>{{ formatAmount(addSubscriptionUnitPrice, 'DKK') }}</span>
                            </div>
                            <div class="flex justify-between text-gray-600">
                                <span>{{ $t('superadmin.companies.licenseOverview.addSubscription.tax') }}</span>
                                <span>{{ formatAmount(addSubscriptionTax, 'DKK') }}</span>
                            </div>
                            <div class="flex justify-between text-gray-600">
                                <span>{{ $t('superadmin.companies.licenseOverview.addSubscription.serviceFee') }}</span>
                                <span>{{ formatAmount(addSubscriptionServiceFee, 'DKK') }}</span>
                            </div>
                            <div class="flex justify-between font-semibold text-gray-900 pt-1 border-t border-gray-200">
                                <span>{{ $t('superadmin.companies.licenseOverview.addSubscription.total') }}</span>
                                <span>{{ formatAmount(addSubscriptionTotal, 'DKK') }}</span>
                            </div>
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <FormButton buttonStyle="secondary" @click="state.addSubscription.isOpen = false">
                                {{ $t('cancel') }}
                            </FormButton>
                            <FormButton buttonStyle="primary"
                                :disabled="state.addSubscription.isSaving || !state.addSubscription.package || (addSubscriptionNeedsTermYears && (!state.addSubscription.termYears || state.addSubscription.termYears < 1))"
                                @click="submitAddSubscription">
                                {{ $t('save') }}
                            </FormButton>
                        </div>
                    </div>
                </template>
            </Modal>

            <Modal size="sm" :title="$t('superadmin.companies.licenseOverview.editSubscription.title')"
                :show="state.editSubscription.isOpen" @close="state.editSubscription.isOpen = false">
                <template #modal-body>
                    <div class="space-y-4">
                        <div class="space-y-1">
                            <FormLabel :label="$t('superadmin.companies.licenseOverview.addSubscription.plan')" />
                            <fieldset :aria-label="$t('superadmin.companies.licenseOverview.addSubscription.plan')">
                                <RadioGroup v-model="state.editSubscription.package"
                                    class="grid grid-cols-2 gap-x-1 rounded-full p-2 text-center text-xs font-semibold leading-5 ring-1 ring-inset ring-gray-200">
                                    <RadioGroupOption as="template" v-for="deal in state.addSubscription.deals"
                                        :key="deal.name" :value="deal.name" v-slot="{ checked }">
                                        <div
                                            :class="[checked ? 'bg-tertiary text-white' : 'text-gray-500', 'cursor-pointer rounded-full px-2.5 py-1']">
                                            {{ deal.name }}
                                        </div>
                                    </RadioGroupOption>
                                </RadioGroup>
                            </fieldset>
                        </div>
                        <div class="space-y-1">
                            <FormLabel :label="$t('superadmin.companies.licenseOverview.addSubscription.frequency')" />
                            <fieldset :aria-label="$t('superadmin.companies.licenseOverview.addSubscription.frequency')">
                                <RadioGroup v-model="state.editSubscription.frequency"
                                    class="grid grid-cols-2 gap-x-1 rounded-full p-2 text-center text-xs font-semibold leading-5 ring-1 ring-inset ring-gray-200">
                                    <RadioGroupOption as="template" v-for="option in ['monthly', 'yearly']" :key="option"
                                        :value="option" v-slot="{ checked }">
                                        <div
                                            :class="[checked ? 'bg-tertiary text-white' : 'text-gray-500', 'cursor-pointer rounded-full px-2.5 py-1']">
                                            {{ option === 'monthly'
                                                ? $t('superadmin.companies.licenseOverview.addSubscription.monthly')
                                                : $t('superadmin.companies.licenseOverview.addSubscription.yearly') }}
                                        </div>
                                    </RadioGroupOption>
                                </RadioGroup>
                            </fieldset>
                        </div>
                        <div class="space-y-1">
                            <FormLabel :label="$t('superadmin.companies.licenseOverview.addSubscription.billingMethod')" />
                            <fieldset :aria-label="$t('superadmin.companies.licenseOverview.addSubscription.billingMethod')">
                                <RadioGroup v-model="state.editSubscription.billingMethod" class="space-y-2">
                                    <RadioGroupOption as="template" v-for="option in [
                                        { value: 'manual_invoice', label: $t('superadmin.companies.licenseOverview.addSubscription.manualInvoice'), description: $t('superadmin.companies.licenseOverview.addSubscription.manualInvoiceDescription') },
                                        { value: 'payment_card', label: $t('superadmin.companies.licenseOverview.addSubscription.paymentCard'), description: $t('superadmin.companies.licenseOverview.addSubscription.paymentCardDescription') },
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
                        <div v-if="state.editSubscription.billingMethod === 'manual_invoice'" class="space-y-1">
                            <ModulesSuperadminCompanyLeverandorserviceLine :leverandorservice="companyLeverandorservice" :companyUuid="(companyUuid as string)" />
                        </div>
                        <div class="rounded-lg bg-gray-50 p-3 space-y-1 text-sm">
                            <div class="flex justify-between text-gray-600">
                                <span>{{ $t('superadmin.companies.licenseOverview.addSubscription.unitPrice') }}</span>
                                <span>{{ formatAmount(editSubscriptionUnitPrice, 'DKK') }}</span>
                            </div>
                            <div class="flex justify-between text-gray-600">
                                <span>{{ $t('superadmin.companies.licenseOverview.addSubscription.tax') }}</span>
                                <span>{{ formatAmount(editSubscriptionTax, 'DKK') }}</span>
                            </div>
                            <div class="flex justify-between text-gray-600">
                                <span>{{ $t('superadmin.companies.licenseOverview.addSubscription.serviceFee') }}</span>
                                <span>{{ formatAmount(editSubscriptionServiceFee, 'DKK') }}</span>
                            </div>
                            <div v-if="editSubscriptionEstimatedCredit > 0" class="flex justify-between text-gray-600">
                                <span>{{ $t('superadmin.companies.licenseOverview.editSubscription.estimatedCredit') }}</span>
                                <span>-{{ formatAmount(editSubscriptionEstimatedCredit, 'DKK') }}</span>
                            </div>
                            <div class="flex justify-between font-semibold text-gray-900 pt-1 border-t border-gray-200">
                                <span>{{ $t('superadmin.companies.licenseOverview.addSubscription.total') }}</span>
                                <span>{{ formatAmount(editSubscriptionTotal, 'DKK') }}</span>
                            </div>
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <FormButton buttonStyle="secondary" @click="state.editSubscription.isOpen = false">
                                {{ $t('cancel') }}
                            </FormButton>
                            <FormButton buttonStyle="primary"
                                :disabled="state.editSubscription.isSaving || !state.editSubscription.package"
                                @click="submitEditSubscription">
                                {{ $t('save') }}
                            </FormButton>
                        </div>
                    </div>
                </template>
            </Modal>

            <ModulesSuperadminCompanyModalLicenseDates :open="state.dates.isOpen"
                :companyUuid="(companyUuid as string)" :target="state.dates.target"
                @close="state.dates.isOpen = false" @saved="onDatesSaved" />

            <Modal size="sm" :title="$t('superadmin.companies.licenseOverview.editTerm.title')"
                :show="state.editTerm.isOpen" @close="state.editTerm.isOpen = false">
                <template #modal-body>
                    <div class="space-y-4">
                        <div class="space-y-1">
                            <FormLabel for="edit_term_years"
                                :label="$t('superadmin.companies.licenseOverview.addSubscription.termYears')" />
                            <input id="edit_term_years" type="number" min="1" max="10"
                                v-model.number="state.editTerm.termYears"
                                class="appearance-none block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                            <p class="text-xs text-gray-500">
                                {{ $t('superadmin.companies.licenseOverview.editTerm.currentTermHint', { years: state.editTerm.target?.term_years ?? 1 }) }}
                            </p>
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="edit_term_created_at"
                                :label="$t('superadmin.companies.licenseOverview.editTerm.startDate')" />
                            <input id="edit_term_created_at" type="date" v-model="state.editTerm.createdAt"
                                class="appearance-none block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                        </div>
                        <div v-if="editTermDeltaYears > 0" class="space-y-1">
                            <ModulesSuperadminCompanyLeverandorserviceLine :leverandorservice="companyLeverandorservice" :companyUuid="(companyUuid as string)" />
                        </div>
                        <div v-if="editTermDeltaYears !== 0" class="rounded-lg bg-gray-50 p-3 space-y-1 text-sm">
                            <div v-if="editTermDeltaYears > 0" class="flex justify-between text-gray-600">
                                <span>{{ $t('superadmin.companies.licenseOverview.editTerm.additionalYears', { years: editTermDeltaYears }) }}</span>
                                <span>{{ formatAmount(editTermUnitAmount, 'DKK') }}</span>
                            </div>
                            <div v-if="editTermDeltaYears > 0" class="flex justify-between text-gray-600">
                                <span>{{ $t('superadmin.companies.licenseOverview.addSubscription.tax') }}</span>
                                <span>{{ formatAmount(editTermUnitAmount * 0.25, 'DKK') }}</span>
                            </div>
                            <div v-if="editTermDeltaYears > 0" class="flex justify-between text-gray-600">
                                <span>{{ $t('superadmin.companies.licenseOverview.addSubscription.serviceFee') }}</span>
                                <span>{{ formatAmount(editTermServiceFee, 'DKK') }}</span>
                            </div>
                            <div v-if="editTermDeltaYears < 0" class="flex justify-between text-gray-600">
                                <span>{{ $t('superadmin.companies.licenseOverview.editTerm.fewerYears', { years: -editTermDeltaYears }) }}</span>
                            </div>
                            <div class="flex justify-between font-semibold text-gray-900 pt-1 border-t border-gray-200">
                                <span>{{ editTermDeltaYears > 0 ? $t('superadmin.companies.licenseOverview.addSubscription.total') : $t('superadmin.companies.licenseOverview.editTerm.credit') }}</span>
                                <span>{{ formatAmount(editTermTotal, 'DKK') }}</span>
                            </div>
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

            <Modal size="sm" :title="$t('superadmin.companies.contract.cancellationTitle')"
                :show="state.cancellation.isOpen" @close="state.cancellation.isOpen = false">
                <template #modal-body>
                    <div class="space-y-4">
                        <p class="text-xs text-gray-500">
                            {{ $t('superadmin.companies.contract.cancellationHelp') }}
                        </p>
                        <div class="space-y-1">
                            <FormLabel for="cancelled_at"
                                :label="$t('superadmin.companies.contract.cancelledAt')" />
                            <input id="cancelled_at" type="date" v-model="state.cancellation.cancelledAt"
                                class="appearance-none block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="ends_at" :label="$t('superadmin.companies.contract.endsAt')" />
                            <input id="ends_at" type="date" v-model="state.cancellation.endsAt"
                                :min="state.cancellation.cancelledAt || undefined"
                                class="appearance-none block w-full px-4 h-11 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-primary-700 focus:border-primary-700 sm:text-sm" />
                            <p class="text-xs text-gray-500">
                                {{ $t('superadmin.companies.contract.endsAtHint') }}
                            </p>
                        </div>
                        <div class="flex justify-between items-center gap-3 pt-2">
                            <button v-if="contract?.is_cancelled" type="button" @click="submitCancellation(true)"
                                :disabled="state.cancellation.isSaving"
                                class="text-xs text-red-600 hover:underline disabled:opacity-50">
                                {{ $t('superadmin.companies.contract.clearCancellation') }}
                            </button>
                            <span v-else></span>
                            <div class="flex gap-3">
                                <FormButton buttonStyle="secondary" @click="state.cancellation.isOpen = false">
                                    {{ $t('cancel') }}
                                </FormButton>
                                <FormButton buttonStyle="primary"
                                    :disabled="state.cancellation.isSaving || !state.cancellation.endsAt"
                                    @click="submitCancellation(false)">
                                    {{ $t('save') }}
                                </FormButton>
                            </div>
                        </div>
                    </div>
                </template>
            </Modal>

            <DialogConfirmation :isModalOpen="state.removeLicense.isConfirmOpen"
                :message="$t('superadmin.companies.licenseOverview.removeLicense.confirm', { license: state.removeLicense.target?.license, user: removeLicenseTargetUserName })"
                @close="state.removeLicense.isConfirmOpen = false" @confirm="submitRemoveLicense" />

            <Modal size="sm" :title="$t('superadmin.companies.licenseOverview.storage.grantStorage')"
                :show="state.grantStorage.isOpen" @close="state.grantStorage.isOpen = false">
                <template #modal-body>
                    <div class="space-y-4">
                        <p class="text-sm text-gray-600">
                            {{ $t('superadmin.companies.licenseOverview.storage.description') }}
                        </p>
                        <div class="space-y-1">
                            <FormLabel :label="$t('superadmin.companies.licenseOverview.storage.packageLabel')" />
                            <FormSelect :options="grantStoragePackageOptions" v-model="state.grantStorage.addOnDealUuid" />
                        </div>
                        <div v-if="needsFrequencyPicker" class="space-y-1">
                            <FormLabel :label="$t('superadmin.companies.licenseOverview.grant.billingFrequency')" />
                            <fieldset :aria-label="$t('superadmin.companies.licenseOverview.grant.billingFrequency')">
                                <RadioGroup v-model="state.grantStorage.frequency"
                                    class="grid grid-cols-2 gap-x-1 rounded-full p-2 text-center text-xs font-semibold leading-5 ring-1 ring-inset ring-gray-200">
                                    <RadioGroupOption as="template" v-for="option in ['monthly', 'yearly']" :key="option"
                                        :value="option" v-slot="{ checked }">
                                        <div
                                            :class="[checked ? 'bg-tertiary text-white' : 'text-gray-500', 'cursor-pointer rounded-full px-2.5 py-1']">
                                            {{ option === 'monthly'
                                                ? $t('superadmin.companies.licenseOverview.grant.monthly')
                                                : $t('superadmin.companies.licenseOverview.grant.yearly') }}
                                        </div>
                                    </RadioGroupOption>
                                </RadioGroup>
                            </fieldset>
                        </div>
                        <p v-else class="text-sm text-gray-600">
                            {{ $t('superadmin.companies.licenseOverview.grant.billingFixed', { frequency: fixedFrequencyLabel }) }}
                        </p>
                        <div class="space-y-1">
                            <ModulesSuperadminCompanyLeverandorserviceLine :leverandorservice="companyLeverandorservice" :companyUuid="(companyUuid as string)" />
                        </div>
                        <div class="flex justify-end gap-3 pt-2">
                            <FormButton buttonStyle="secondary" @click="state.grantStorage.isOpen = false">
                                {{ $t('cancel') }}
                            </FormButton>
                            <FormButton buttonStyle="primary"
                                :disabled="state.grantStorage.isSaving || !state.grantStorage.addOnDealUuid || (needsFrequencyPicker && !state.grantStorage.frequency)"
                                @click="submitGrantStorage">
                                {{ $t('save') }}
                            </FormButton>
                        </div>
                    </div>
                </template>
            </Modal>

            <DialogConfirmation :isModalOpen="state.removeStorage.isConfirmOpen"
                :message="$t('superadmin.companies.licenseOverview.storage.confirmRemove', { package: state.storage.subscription?.deal?.name })"
                @close="state.removeStorage.isConfirmOpen = false" @confirm="submitRemoveStorage" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { licenseService } from '@/components/api/superadmin/LicenseService'
import { storagePackageService } from '@/components/api/superadmin/StoragePackageService'
import { billingService } from '@/components/api/superadmin/BillingService'
import { companyOrderService } from '@/components/api/superadmin/CompanyOrderService'
import { offersOrderFlow } from '@/composables/superadminOrder'
import { errorMessageKey, type CompanyBilling } from '@/composables/billingMethod'
import {
    CREATE_AGREEMENT,
    grantBillingTextKey,
    grantCanSave,
    grantNeedsReason,
    grantSaveLabel,
    grantTermOptions,
    grantToast,
    isGrantTerm,
    type GrantQuote,
} from '@/composables/licenseGrant'
import { useAmountFormatter } from '@/composables/amountFormatter'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { usePermissions } from '@/composables/usePermissions'
import { renewalSummary, subscriptionAgreementView } from '@/composables/agreements'
import { useI18n } from 'vue-i18n'
import { useStorageFormat } from '@/composables/useStorageFormat'
import { RadioGroup, RadioGroupOption } from '@headlessui/vue'
import type { Error } from '@/types'

const runtimeConfig = useRuntimeConfig()
const { formatAmount } = useAmountFormatter()
const { can } = usePermissions()
const { successAlert, errorAlert } = useAlert()
const { t } = useI18n()
const { formatStorageUsed } = useStorageFormat()
const router = useRouter()
const companyUuid = router?.currentRoute?.value?.params?.company_uuid

const { formatDateToReadable } = useDatetimeFormatter()

const canManageLicenses = computed(() => can('manage_licenses'))
const canViewFinancials = computed(() => can('view_financials'))

function formatDate(value?: string | null): string {
    return value ? formatDateToReadable(value) : '—'
}

let currentTablePage = 1

const state = reactive({
    creatingOrder: false,
    activeLicenseType: 'user' as 'user' | 'department',
    columnHeaders: [
        { name: 'superadmin.companies.licenseOverview.table.license', isTranslateName: true, sorter: true, key: 'license' },
        { name: 'superadmin.companies.licenseOverview.table.user', isTranslateName: true, },
        { name: 'superadmin.companies.licenseDates.columnPeriod', isTranslateName: true, },
        { name: '', isTranslateName: false, },
    ],
    dates: {
        isOpen: false,
        target: null as any,
    },
    cancellation: {
        isOpen: false,
        cancelledAt: '',
        endsAt: '',
        isSaving: false,
    },
    dataFilter: {
        search: ''
    },
    error: {} as Error,
    isPageLoading: false,
    isTableLoading: false,
    licenses: [] as any,
    licensesCount: [] as any,
    sortData: {
        sortField: 'id',
        sortOrder: 'descend',
    },
    subscriptions: [] as any,
    grant: {
        isOpen: false,
        isSaving: false,
        quantity: 1 as number,
        frequency: 'monthly' as 'monthly' | 'yearly',
        // 'agreement:{uuid}' or 'years:{1-4}'; empty until the first quote says the default.
        term: '' as string,
        reason: '' as string,
        quote: null as GrantQuote | null,
        quoteLoading: false,
        quoteError: '' as string,
    },
    addSubscription: {
        isOpen: false,
        isSaving: false,
        isLoadingDeals: false,
        deals: [] as any[],
        package: '' as string,
        frequency: 'monthly' as 'monthly' | 'yearly',
        billingMethod: 'manual_invoice' as 'manual_invoice' | 'payment_card' | 'assigned_payment_card',
        termYears: 1 as number,
    },
    editSubscription: {
        isOpen: false,
        isSaving: false,
        package: '' as string,
        frequency: 'monthly' as 'monthly' | 'yearly',
        billingMethod: 'manual_invoice' as 'manual_invoice' | 'payment_card',
    },
    // Extend/reduce the contract length of an already-granted manual yearly
    // license seat or Deal subscription. `target` is whichever row's "Edit
    // term" button was clicked - it just needs uuid/term_years/created_at/deal.
    editTerm: {
        isOpen: false,
        isSaving: false,
        target: null as any,
        termYears: 1 as number,
        createdAt: '' as string,
    },
    removeLicense: {
        isConfirmOpen: false,
        isSaving: false,
        target: null as any,
    },
    storage: {
        subscription: null as any,
        storage_used_gb: 0,
        storage_used_bytes: null as number | null,
        storage_quota_gb: 0,
    },
    grantStorage: {
        isOpen: false,
        isSaving: false,
        isLoadingPackages: false,
        packages: [] as any[],
        addOnDealUuid: '' as string,
        frequency: 'monthly' as 'monthly' | 'yearly',
    },
    removeStorage: {
        isConfirmOpen: false,
        isSaving: false,
    },
})

// Aftalen bag abonnementet. API'et regner den, så tallet på skærmen er det
// samme tal som alle andre steder - og TCV er ikke noget klienten selv gætter
// sig til ud fra en pris den kan se.
const contract = computed(() => state.subscriptions?.data?.contract ?? null)

// Superadmin-only blocks on the subscriptions response; absent on an older API.
const agreementView = computed(() => subscriptionAgreementView(state.subscriptions?.data))

// What "Tilføj licenser" will do depends on how the company pays. The method is a
// company setting; the dialog only reflects it. `null` until it has loaded, so a
// failed load says so instead of promising a card charge.
const billing = ref<CompanyBilling | null>(null)

// Leverandørservice is the company's own setting (Betalingsmåde). It is still sent as
// `pays_via_leverandorservice` so the API keeps working unchanged; the value is the company's.
const companyLeverandorservice = computed(() => !!billing.value?.leverandorservice)

async function loadBillingMethod() {
    billing.value = null
    try {
        billing.value = await billingService.getBillingMethod(companyUuid as string)
    } catch (_) {
        billing.value = null
    }
}
const agreement = computed(() => agreementView.value.agreement)
const agreementRenewal = computed(() => renewalSummary(agreement.value ?? {}))
const runningAgreement = computed(() => agreementView.value.runningAgreements[0] ?? null)
const agreementsHref = `/superadmin/companies/${companyUuid}/agreements`
const isMonthlyType = computed(() => ['monthly', 'custom_monthly'].includes(state.subscriptions?.data?.type))
const listPrice = computed(() => isMonthlyType.value
    ? state.subscriptions?.data?.deal?.monthly_price ?? 0
    : state.subscriptions?.data?.deal?.yearly_price ?? 0)
const listPriceUnit = computed(() => (isMonthlyType.value
    ? t('superadmin.companies.subscriptions.deal.month')
    : t('superadmin.companies.subscriptions.deal.year')).toLowerCase())
const formatNumber = (value: unknown) =>
    new Intl.NumberFormat('da-DK', { maximumFractionDigits: 0 }).format(Number(value) || 0)

const canManageCompanies = computed(() => can('manage_companies'))

// Invoice customers build one order (several lines, one invoice, one fee) instead
// of a grant per product; card customers keep the one-off dialog.
const orderFlow = computed(() => offersOrderFlow(billing.value?.billing_method))
const canCreateOrder = computed(() => orderFlow.value && can('manage_financials'))

async function createOrder() {
    if (state.creatingOrder) return
    state.creatingOrder = true
    try {
        const response = await companyOrderService.create(companyUuid as string)
        await navigateTo(`/superadmin/companies/${companyUuid}/orders/${response?.data?.uuid}`)
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companyOrders.saveFailed'))
    }
    state.creatingOrder = false
}

const grantStoragePackageOptions = computed(() =>
    state.grantStorage.packages.map((pkg: any) => ({
        value: pkg.uuid,
        label: `${pkg.name} (${formatAmount(pkg.monthly_price, 'DKK')}/${t('superadmin.companies.licenseOverview.grant.monthly')})`,
    }))
)

const addSubscriptionSelectedDeal = computed(() =>
    state.addSubscription.deals.find((deal: any) => deal.name === state.addSubscription.package)
)
// A multi-year contract term only makes sense for a one-off manual invoice
// billed yearly - a card-recurring subscription is charged per cycle by
// Nexi, so "3 years upfront via card" isn't supported (mirrors the backend's
// addDealSubscription()/grantLicenses()/grantApplicationLicense() guard).
const addSubscriptionNeedsTermYears = computed(() =>
    state.addSubscription.frequency === 'yearly' && state.addSubscription.billingMethod === 'manual_invoice'
)
const addSubscriptionEffectiveTermYears = computed(() =>
    addSubscriptionNeedsTermYears.value ? Math.max(1, Number(state.addSubscription.termYears) || 1) : 1
)
const addSubscriptionUnitPrice = computed(() => {
    const deal = addSubscriptionSelectedDeal.value
    if (!deal) return 0
    const yearlyPrice = state.addSubscription.frequency === 'yearly' ? Number(deal.yearly_price ?? 0) : Number(deal.monthly_price ?? 0)
    return yearlyPrice * addSubscriptionEffectiveTermYears.value
})
const addSubscriptionTax = computed(() => addSubscriptionUnitPrice.value * 0.25)
const addSubscriptionServiceFee = computed(() =>
    state.addSubscription.billingMethod !== 'manual_invoice' ? 4.75
    : companyLeverandorservice.value ? 0 : 295
)
const addSubscriptionTotal = computed(() => addSubscriptionUnitPrice.value * 1.25 + addSubscriptionServiceFee.value)

// What fraction of the current billing period is still unused, rolling
// forward from the subscription's start date in monthly/yearly steps until
// it brackets "now" - mirrors ProrationCalculator on the backend. This is
// only ever a preview: the manual-invoice path recomputes it authoritatively
// server-side, and the card-billed path (payment_card) is the one value this
// estimate actually gets sent for, matching changePlan's existing contract.
function remainingFraction(subscriptionStart: Date, frequency: string, now: Date): number {
    const isYearly = frequency.includes('year')
    const step = (date: Date) => {
        const next = new Date(date)
        if (isYearly) next.setFullYear(next.getFullYear() + 1)
        else next.setMonth(next.getMonth() + 1)
        return next
    }
    let periodStart = new Date(subscriptionStart)
    while (step(periodStart).getTime() <= now.getTime()) {
        periodStart = step(periodStart)
    }
    const periodEnd = step(periodStart)
    return (periodEnd.getTime() - now.getTime()) / (periodEnd.getTime() - periodStart.getTime())
}

const editSubscriptionSelectedDeal = computed(() =>
    state.addSubscription.deals.find((deal: any) => deal.name === state.editSubscription.package)
)
const editSubscriptionUnitPrice = computed(() => {
    const deal = editSubscriptionSelectedDeal.value
    if (!deal) return 0
    return state.editSubscription.frequency === 'yearly' ? Number(deal.yearly_price ?? 0) : Number(deal.monthly_price ?? 0)
})
const editSubscriptionTax = computed(() => editSubscriptionUnitPrice.value * 0.25)
const editSubscriptionServiceFee = computed(() =>
    state.editSubscription.billingMethod !== 'manual_invoice' ? 4.75
    : companyLeverandorservice.value ? 0 : 295
)
const editSubscriptionEstimatedCredit = computed(() => {
    const current = state.subscriptions?.data
    if (!current?.created_at || !current?.type || !current?.deal) return 0
    const oldUnitPrice = current.type.includes('year') ? Number(current.deal.yearly_price ?? 0) : Number(current.deal.monthly_price ?? 0)
    if (!oldUnitPrice) return 0
    const fraction = remainingFraction(new Date(current.created_at), current.type, new Date())
    return Math.round(Math.max(0, fraction) * oldUnitPrice * 100) / 100
})
const editSubscriptionTotal = computed(() =>
    Math.max(0, editSubscriptionUnitPrice.value * 1.25 + editSubscriptionServiceFee.value - editSubscriptionEstimatedCredit.value)
)

// Positive = extending the term (invoice the difference), negative =
// reducing it (credit note), zero = no price/date-only change.
const editTermDeltaYears = computed(() =>
    Number(state.editTerm.termYears || 0) - Number(state.editTerm.target?.term_years ?? 1)
)
// Same lookup as the backend: AddOnDeal's new_yearly_price supersedes
// yearly_price when set; Application/Deal only ever have yearly_price.
const editTermPerYearPrice = computed(() => {
    const deal = state.editTerm.target?.deal
    if (!deal) return 0
    return Number(deal.new_yearly_price ?? deal.yearly_price ?? 0)
})
const editTermUnitAmount = computed(() => editTermPerYearPrice.value * Math.abs(editTermDeltaYears.value))
const editTermServiceFee = computed(() => (companyLeverandorservice.value ? 0 : 295))
const editTermTotal = computed(() => {
    if (editTermDeltaYears.value > 0) {
        return (editTermUnitAmount.value * 1.25) + editTermServiceFee.value
    }
    if (editTermDeltaYears.value < 0) {
        return editTermUnitAmount.value
    }
    return 0
})

// The company's active Deal subscription (monthly/yearly/custom_monthly/custom_yearly)
// determines the license's billing frequency automatically; only a missing or
// free subscription leaves it ambiguous enough to need the picker.
const needsFrequencyPicker = computed(() =>
    !['monthly', 'yearly', 'custom_monthly', 'custom_yearly'].includes(state.subscriptions?.data?.type)
)

const fixedFrequencyLabel = computed(() => {
    const dealType = state.subscriptions?.data?.type
    return dealType?.includes('yearly')
        ? t('superadmin.companies.licenseOverview.grant.yearly')
        : t('superadmin.companies.licenseOverview.grant.monthly')
})

// grantLicenses() always persists a manual-invoice frequency (custom_monthly/
// custom_yearly), regardless of whether the frequency came from the picker
// above or from the company's existing deal - so a term-years field only
// needs to check "yearly", not billing method (there is none to pick here).
const grantIsYearly = computed(() =>
    needsFrequencyPicker.value ? state.grant.frequency === 'yearly' : !!state.subscriptions?.data?.type?.includes('yearly')
)

watch(() => state.activeLicenseType, () => {
    currentTablePage = 1
    fetchLicenses()
    fetchLicensesCount()
})

// Term choices: each running agreement (pro rata), 1-4 years (yearly only), "Opret aftale…".
const grantTermChoices = computed(() => grantTermOptions({
    agreements: state.grant.quote?.agreements ?? [],
    yearly: grantIsYearly.value,
    formatDate: (date: string) => formatDate(date),
}))

const grantNeedsReasonNow = computed(() => grantNeedsReason(state.grant.quote?.billing))

const grantSaveEnabled = computed(() => grantCanSave({
    quantity: state.grant.quantity,
    quote: state.grant.quote,
    quoteLoading: state.grant.quoteLoading,
    reason: state.grant.reason,
    term: state.grant.term,
    saving: state.grant.isSaving,
}) && !(needsFrequencyPicker.value && !state.grant.frequency))

const grantSaveText = computed(() => {
    const label = grantSaveLabel(state.grant.quote)
    return label.withAmount
        ? t(label.key, { amount: formatAmount(state.grant.quote?.total_amount ?? 0, 'DKK') })
        : t(label.key)
})

let grantQuoteTimer: ReturnType<typeof setTimeout> | null = null
let grantQuoteRequest = 0

function grantParams() {
    const params: Record<string, string | number> = {
        quantity: state.grant.quantity,
        type: state.activeLicenseType,
    }
    if (needsFrequencyPicker.value) params.frequency = state.grant.frequency
    if (isGrantTerm(state.grant.term)) params.term = state.grant.term
    return params
}

async function fetchGrantQuote() {
    const quantity = Number(state.grant.quantity)
    if (!state.grant.isOpen || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
        state.grant.quote = null
        return
    }
    const request = ++grantQuoteRequest
    state.grant.quoteLoading = true
    state.grant.quoteError = ''
    try {
        const response = await licenseService.quoteGrantLicenses(companyUuid as string, grantParams())
        if (request !== grantQuoteRequest) return
        const quote: GrantQuote | null = response?.data ?? null
        state.grant.quote = quote
        // The first quote names the default: the agreement when licences follow it, else 1 year.
        if (quote && !isGrantTerm(state.grant.term)) state.grant.term = quote.term
        // A monthly grant has no years: fall back to the one option there is.
        if (!grantTermChoices.value.some(option => option.value === state.grant.term)) state.grant.term = 'years:1'
    } catch (error: any) {
        if (request !== grantQuoteRequest) return
        state.grant.quote = null
        state.grant.quoteError = error?.message ?? t('superadmin.companies.licenseOverview.grant.billingBox.failed')
    } finally {
        if (request === grantQuoteRequest) state.grant.quoteLoading = false
    }
}

function scheduleGrantQuote() {
    if (grantQuoteTimer) clearTimeout(grantQuoteTimer)
    state.grant.quoteLoading = true
    grantQuoteTimer = setTimeout(fetchGrantQuote, 300)
}

watch(() => [state.grant.quantity, state.grant.frequency, state.grant.term], () => {
    if (state.grant.isOpen) scheduleGrantQuote()
})

function onGrantTermChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value
    if (value === CREATE_AGREEMENT) {
        state.grant.isOpen = false
        router.push(agreementsHref)
        return
    }
    state.grant.term = value
}

function openGrantModal() {
    state.grant.quantity = 1
    state.grant.frequency = 'monthly'
    state.grant.term = ''
    state.grant.reason = ''
    state.grant.quote = null
    state.grant.quoteError = ''
    state.grant.isOpen = true
    loadBillingMethod()
    scheduleGrantQuote()
}

async function submitGrant() {
    if (!grantSaveEnabled.value) return
    state.grant.isSaving = true
    try {
        // Leverandorservice is a company setting now (Betalingsmaade), not a choice per grant.
        const params: Record<string, string | number> = grantParams()
        if (grantNeedsReasonNow.value) params.no_charge_reason = state.grant.reason.trim()
        const response = await licenseService.grantLicenses(companyUuid as string, params)
        state.grant.isOpen = false
        // Invoice number, amount and how the customer is billed, from the response.
        const toast = grantToast(response?.data)
        successAlert(`${t('alert.success')}!`, toast
            ? t(toast.key, { ...toast.params, amount: formatAmount(toast.params.amount ?? 0, 'DKK') })
            : `${t('superadmin.companies.licenseOverview.grant.granted')}.`)
        for (const invoice of (response?.data?.invoices ?? [])) {
            if (invoice.agreement_add_on) {
                successAlert(`${t('alert.success')}!`, t('paymentDunning.grant.agreementAddOnHint'))
            }
        }
        fetchLicenses()
        fetchLicensesCount()
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companies.licenseOverview.grant.failed'))
    }
    state.grant.isSaving = false
}

async function openAddSubscriptionModal() {
    state.addSubscription.frequency = 'monthly'
    state.addSubscription.billingMethod = 'manual_invoice'
    state.addSubscription.termYears = 1
    state.addSubscription.isOpen = true

    if (state.addSubscription.deals.length === 0) {
        state.addSubscription.isLoadingDeals = true
        try {
            const response = await licenseService.getDeals()
            state.addSubscription.deals = response?.data ?? []
            state.addSubscription.package = state.addSubscription.deals[0]?.name ?? ''
        } catch (error: any) {
            errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companies.licenseOverview.addSubscription.failed'))
        }
        state.addSubscription.isLoadingDeals = false
    } else {
        state.addSubscription.package = state.addSubscription.deals[0]?.name ?? ''
    }
}

async function submitAddSubscription() {
    if (!state.addSubscription.package) return
    if (addSubscriptionNeedsTermYears.value && (!state.addSubscription.termYears || state.addSubscription.termYears < 1)) return
    state.addSubscription.isSaving = true
    try {
        await licenseService.addDealSubscription(companyUuid as string, {
            package: state.addSubscription.package,
            frequency: state.addSubscription.frequency,
            billing_method: state.addSubscription.billingMethod,
            pays_via_leverandorservice: companyLeverandorservice.value,
            ...(addSubscriptionNeedsTermYears.value ? { term_years: state.addSubscription.termYears } : {}),
        })
        state.addSubscription.isOpen = false
        successAlert(`${t('alert.success')}!`, `${t('superadmin.companies.licenseOverview.addSubscription.added')}.`)
        fetchSubscription()
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companies.licenseOverview.addSubscription.failed'))
    }
    state.addSubscription.isSaving = false
}

async function openEditSubscriptionModal() {
    const current = state.subscriptions?.data
    state.editSubscription.package = current?.deal?.name ?? ''
    state.editSubscription.frequency = current?.type?.includes('year') ? 'yearly' : 'monthly'
    state.editSubscription.billingMethod = current?.type?.startsWith('custom') ? 'manual_invoice' : 'payment_card'
    state.editSubscription.isOpen = true

    if (state.addSubscription.deals.length === 0) {
        state.addSubscription.isLoadingDeals = true
        try {
            const response = await licenseService.getDeals()
            state.addSubscription.deals = response?.data ?? []
        } catch (error: any) {
            errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companies.licenseOverview.addSubscription.failed'))
        }
        state.addSubscription.isLoadingDeals = false
    }
}

async function submitEditSubscription() {
    if (!state.editSubscription.package) return
    state.editSubscription.isSaving = true
    try {
        const params: any = {
            package: state.editSubscription.package,
            frequency: state.editSubscription.frequency,
            billing_method: state.editSubscription.billingMethod,
        }
        if (state.editSubscription.billingMethod === 'payment_card') {
            params.credit_amount = editSubscriptionEstimatedCredit.value
        } else {
            params.pays_via_leverandorservice = companyLeverandorservice.value
        }
        await licenseService.updateDealSubscription(companyUuid as string, params)
        state.editSubscription.isOpen = false
        successAlert(`${t('alert.success')}!`, `${t('superadmin.companies.licenseOverview.editSubscription.updated')}.`)
        fetchSubscription()
    } catch (error: any) {
        // plan_change_invoice_company: the company pays by invoice, so a card plan change is refused.
        const key = errorMessageKey(error)
        errorAlert(t('alert.warning'), key ? t(key) : (error?.message ?? t('superadmin.companies.licenseOverview.editSubscription.failed')))
    }
    state.editSubscription.isSaving = false
}

function openDatesModal(license: any) {
    state.dates.target = license
    state.dates.isOpen = true
}

function onDatesSaved() {
    fetchLicenses()
}

function openEditTermModal(license: any) {
    state.editTerm.target = license
    state.editTerm.termYears = license?.term_years ?? 1
    // Slice rather than round-trip through Date() - a timezone shift there
    // could silently move the date a day off from what's actually stored.
    state.editTerm.createdAt = license?.created_at ? String(license.created_at).slice(0, 10) : ''
    state.editTerm.isOpen = true
}

/**
 * Åbner opsigelsen med de datoer der allerede står, så en rettelse er en
 * rettelse og ikke en genindtastning.
 */
function openCancellation() {
    state.cancellation.cancelledAt = contract.value?.cancelled_at ?? ''
    state.cancellation.endsAt = contract.value?.ends_at ?? ''
    state.cancellation.isOpen = true
}

async function submitCancellation(clear: boolean) {
    state.cancellation.isSaving = true
    try {
        await licenseService.updateContractCancellation(companyUuid as string, {
            contract_cancelled_at: clear ? null : (state.cancellation.cancelledAt || null),
            contract_ends_at: clear ? null : (state.cancellation.endsAt || null),
        })
        state.cancellation.isOpen = false
        successAlert(`${t('alert.success')}!`, `${t('superadmin.companies.contract.cancellationSaved')}.`)
        fetchSubscription()
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companies.contract.cancellationFailed'))
    }
    state.cancellation.isSaving = false
}

async function submitEditTerm() {
    const target = state.editTerm.target
    if (!target?.uuid || !state.editTerm.termYears || state.editTerm.termYears < 1 || state.editTerm.termYears > 10) return
    state.editTerm.isSaving = true
    try {
        const params: { term_years: number; created_at?: string; pays_via_leverandorservice?: boolean } = {
            term_years: state.editTerm.termYears,
            pays_via_leverandorservice: companyLeverandorservice.value,
        }
        const originalDate = target.created_at ? String(target.created_at).slice(0, 10) : ''
        if (state.editTerm.createdAt && state.editTerm.createdAt !== originalDate) {
            params.created_at = state.editTerm.createdAt
        }
        await licenseService.updateSubscriptionTerm(companyUuid as string, target.uuid, params)
        state.editTerm.isOpen = false
        successAlert(`${t('alert.success')}!`, `${t('superadmin.companies.licenseOverview.editTerm.updated')}.`)
        fetchLicenses()
        fetchLicensesCount()
        fetchSubscription()
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companies.licenseOverview.editTerm.failed'))
    }
    state.editTerm.isSaving = false
}

function confirmRemoveLicense(license: any) {
    state.removeLicense.target = license
    state.removeLicense.isConfirmOpen = true
}

const removeLicenseTargetUserName = computed(() => {
    const user = state.removeLicense.target?.licensed_user
    return user?.firstname
        ? t('superadmin.companies.licenseOverview.removeLicense.assignedTo', { name: `${user.firstname} ${user.lastname}` })
        : t('superadmin.companies.licenseOverview.removeLicense.noOne')
})

async function submitRemoveLicense() {
    if (!state.removeLicense.target?.uuid) return
    state.removeLicense.isSaving = true
    try {
        await licenseService.removeLicense(companyUuid as string, state.removeLicense.target.uuid)
        state.removeLicense.isConfirmOpen = false
        successAlert(`${t('alert.success')}!`, `${t('superadmin.companies.licenseOverview.removeLicense.removed')}.`)
        fetchLicenses()
        fetchLicensesCount()
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companies.licenseOverview.removeLicense.failed'))
    }
    state.removeLicense.isSaving = false
}

onMounted(() => {
    loadBillingMethod()
    fetchSubscription()
    fetchLicenses()
    fetchLicensesCount()
    fetchCompanyStorage()
})

async function fetchCompanyStorage() {
    try {
        const response = await licenseService.getCompanyStorage(companyUuid as string)
        if (response) {
            state.storage.subscription = response.subscription ?? null
            state.storage.storage_used_gb = response.storage_used_gb ?? 0
            state.storage.storage_used_bytes = response.storage_used_bytes ?? null
            state.storage.storage_quota_gb = response.storage_quota_gb ?? 0
        }
    } catch (error: any) {
        state.error = error
    }
}

async function openGrantStorageModal() {
    state.grantStorage.addOnDealUuid = ''
    state.grantStorage.frequency = 'monthly'
    state.grantStorage.isOpen = true

    if (state.grantStorage.packages.length === 0) {
        state.grantStorage.isLoadingPackages = true
        try {
            const response = await storagePackageService.getStoragePackages()
            state.grantStorage.packages = response?.data ?? []
        } catch (error: any) {
            errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companies.licenseOverview.storage.grantFailed'))
        }
        state.grantStorage.isLoadingPackages = false
    }
}

async function submitGrantStorage() {
    if (!state.grantStorage.addOnDealUuid) return
    if (needsFrequencyPicker.value && !state.grantStorage.frequency) return
    state.grantStorage.isSaving = true
    try {
        const params: { add_on_deal_uuid: string, frequency?: 'monthly' | 'yearly', pays_via_leverandorservice: boolean } = {
            add_on_deal_uuid: state.grantStorage.addOnDealUuid,
            pays_via_leverandorservice: companyLeverandorservice.value,
        }
        if (needsFrequencyPicker.value) {
            params.frequency = state.grantStorage.frequency
        }
        await licenseService.grantStorage(companyUuid as string, params)
        state.grantStorage.isOpen = false
        successAlert(`${t('alert.success')}!`, `${t('superadmin.companies.licenseOverview.storage.granted')}.`)
        fetchCompanyStorage()
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companies.licenseOverview.storage.grantFailed'))
    }
    state.grantStorage.isSaving = false
}

async function submitRemoveStorage() {
    state.removeStorage.isSaving = true
    try {
        await licenseService.removeStorage(companyUuid as string)
        state.removeStorage.isConfirmOpen = false
        successAlert(`${t('alert.success')}!`, `${t('superadmin.companies.licenseOverview.storage.removed')}.`)
        fetchCompanyStorage()
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companies.licenseOverview.storage.removeFailed'))
    }
    state.removeStorage.isSaving = false
}

async function fetchSubscription() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await licenseService.getSubscription(companyUuid)
        if (response) {
            state.subscriptions = response
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function fetchLicensesCount() {
    state.error = {}
    state.isTableLoading = true
    try {
        const response = await licenseService.getLicensesCount(companyUuid, state.activeLicenseType)
        if (response) {
            state.licensesCount = response
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

async function fetchLicenses() {
    state.error = {}
    state.isTableLoading = true
    try {
        const params = {
            page: currentTablePage,
            sortField: state.sortData.sortField,
            sortOrder: state.sortData.sortOrder,
            type: state.activeLicenseType,
            ...state.dataFilter
        }
        const response = await licenseService.getLicenses(companyUuid, params)
        if (response) {
            state.licenses = response
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function previous() {
    currentTablePage--
    fetchLicenses()
}

function next() {
    currentTablePage++
    fetchLicenses()
}

function sort(sortingData: any) {
    currentTablePage = 1
    state.sortData = {
        sortField: sortingData.column,
        sortOrder: sortingData.sort,
    }
    fetchLicenses()
}

function handleSearch(value: any) {
    currentTablePage = 1
    state.dataFilter.search = value?.[0] == '' ? [] : value
    fetchLicenses()
}
</script>