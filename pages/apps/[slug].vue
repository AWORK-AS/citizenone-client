<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ app?.name || $t('apps.apps') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>{{ app?.name || $t('apps.apps') }}</template>

            <LoadingSpinner :isActive="state.isLoading">
                <Alert type="danger" :text="state.error?.message"
                    v-if="state.error?.message && state.error.message.length > 0" />
                <Alert type="danger" :text="activation.error?.message"
                    v-if="activation.error?.message && activation.error.message.length > 0" />

                <div id="app-page-checkout" class="mx-auto max-w-sm md:max-w-md"></div>

                <div v-if="app && !activation.isCheckoutOpen" class="space-y-8">
                    <!-- Cody, for someone who can buy it and has not tried it: the trial is the first
                         thing on the page, so a colleague's request (the notification and mail link
                         here) ends in one click rather than a scroll. The same trial, quote and
                         checkout as the card below; nothing here starts anything by itself. -->
                    <div v-if="showCodyTrialStrip" role="region" :aria-label="$t('cody.adoption.headline')"
                        class="flex flex-wrap items-center gap-4 rounded-2xl border border-ai bg-ai-bg p-4">
                        <ModulesUserAssistantCodyFigure :size="48" />
                        <div class="min-w-[14rem] flex-1">
                            <p class="text-base font-semibold text-gray-900">{{ $t('cody.preview.adminTitle') }}</p>
                            <p class="text-sm text-gray-600">{{ $t('cody.adoption.headlineBody') }}</p>
                            <p v-if="askedByLine" class="mt-1 text-sm font-medium text-ai-ink">{{ askedByLine }}</p>
                            <p v-if="quote" class="mt-1 text-xs text-gray-500">{{ finePrint }}</p>
                        </div>
                        <FormButton type="button" buttonStyle="primary" class="w-full justify-center md:w-auto"
                            :disabled="activation.isBusy || quoting || quoteFailed || !quote || !!activation.priceChange"
                            @click="beginTrial()">
                            {{ $t('appTrial.tryFree', { days: trialDays }) }}
                        </FormButton>
                    </div>

                    <!-- Header: what it is, who makes it, and what it costs. -->
                    <div class="flex flex-wrap items-start gap-6">
                        <div v-if="useIconTile"
                            class="brand-tile flex h-20 w-20 flex-none items-center justify-center rounded-2xl text-white shadow-sm">
                            <Icon :name="appIcon" class="h-10 w-10" />
                        </div>
                        <img v-else-if="app.logo" :src="app.logo" :alt="app.name"
                            class="h-20 w-20 flex-none rounded-2xl border border-gray-200 bg-white object-contain p-2" />

                        <div class="min-w-[15rem] flex-1">
                            <div class="flex flex-wrap items-center gap-2">
                                <h1 class="text-2xl font-semibold text-muted-800">{{ app.name }}</h1>
                                <span v-if="badge" :class="['app-badge', `app-badge-${badge.tone}`]">
                                    {{ badge.key === 'apps.badge.discount' ? $t(badge.key, { percent: price.discountPercent }) : $t(badge.key) }}
                                </span>
                            </div>
                            <p class="mt-2 max-w-2xl text-base text-gray-600">{{ app.tagline || app.description }}</p>
                            <p class="mt-2 text-xs text-gray-500">{{ byline }}</p>
                        </div>

                        <div class="w-full space-y-3 rounded-2xl border border-gray-200 bg-white p-5 md:w-64">
                            <p class="text-xl font-semibold text-muted-800">
                                <template v-if="price.isFree">{{ $t('apps.free') }}</template>
                                <template v-else>
                                    <span v-if="price.hasDiscount" class="mr-1 text-base text-muted-400 line-through">
                                        {{ formatAmount(price.amount) }}
                                    </span>
                                    {{ formatAmount(price.discountedAmount) }}
                                    <span v-if="price.unit" class="text-sm lowercase text-gray-500">/{{ price.unit }}</span>
                                </template>
                            </p>
                            <p v-if="!price.isFree" class="text-xs text-gray-500">{{ $t('excludeVat') }}</p>
                            <p v-for="note in price.notes" :key="note" class="text-xs text-muted-500">{{ note }}</p>

                            <FormButton type="button" buttonStyle="action" class="w-full justify-center"
                                v-if="app.url_field" @click="openPartner(app.url_field)">
                                {{ $t('apps.goToPartner') }}
                            </FormButton>
                            <!-- FMK in two parts: the one-time setup is bought first and opens the
                                 guide; the licences are bought once a superadmin marks it live. -->
                            <template v-else-if="fmkPending">
                                <div v-if="app.fmk_status === 'ordered' || app.fmk_status === 'awaiting_payment'" role="status"
                                    class="space-y-1 rounded-xl border border-[#2dbab2] bg-[#f0faf9] p-3 text-sm">
                                    <p class="font-semibold text-primary">{{ $t('apps.fmkOrder.orderedTitle') }}</p>
                                    <p class="text-gray-700">
                                        {{ app.fmk_status === 'ordered' ? $t('apps.fmkOrder.orderedBody') : $t('apps.fmkOrder.awaitingBody') }}
                                    </p>
                                </div>
                                <FormButton v-if="isFmkAdmin && app.fmk_status === 'ordered'" type="button" buttonStyle="primary"
                                    class="w-full justify-center" @click="navigateTo('/settings/fmk-setup')">
                                    {{ $t('apps.fmkOrder.openGuide') }}
                                </FormButton>
                                <FormButton v-else-if="isAdmin && app.fmk_status === 'awaiting_payment'" type="button" buttonStyle="primary"
                                    class="w-full justify-center" @click="navigateTo('/settings/invoices')">
                                    {{ $t('apps.fmkOrder.payInvoice') }}
                                </FormButton>
                                <template v-else-if="isAdmin && fmkSetup && app.fmk_status === 'none'">
                                    <dl class="space-y-1 border-t border-gray-100 pt-3 text-sm">
                                        <div class="flex justify-between gap-3">
                                            <dt class="text-gray-600">{{ $t('apps.fmkOrder.payNow') }}</dt>
                                            <dd class="whitespace-nowrap font-semibold tabular-nums text-muted-800">{{ formatAmount(fmkSetup.price) }}</dd>
                                        </div>
                                        <div v-if="fmkSetup.fee" class="flex justify-between gap-3 text-xs text-gray-500">
                                            <dt>{{ fmkSetup.pays_by_invoice ? $t('apps.fmkOrder.invoiceFee') : $t('apps.fmkOrder.cardFee') }}</dt>
                                            <dd class="tabular-nums">{{ formatAmount(fmkSetup.fee) }}</dd>
                                        </div>
                                    </dl>
                                    <FormButton type="button" buttonStyle="app-order-now" class="w-full justify-center"
                                        :disabled="fmkOrder.isBusy || activation.isBusy" @click="buyFmkSetup()">
                                        {{ fmkOrder.isBusy ? $t('apps.fmkOrder.ordering')
                                            : fmkSetup.pays_by_invoice ? $t('apps.fmkOrder.orderByInvoice') : $t('apps.fmkOrder.orderAndPay') }}
                                    </FormButton>
                                    <p class="text-xs text-gray-500">{{ $t('apps.fmkOrder.orderNote') }}</p>
                                </template>
                                <p v-else-if="app.fmk_status === 'none'" class="text-sm text-gray-600">{{ $t('apps.fmkOrder.adminCanOrder') }}</p>
                                <p v-if="fmkOrder.error" class="text-xs text-red-600" role="alert">{{ fmkOrder.error }}</p>
                            </template>
                            <template v-else-if="app.user_activated && destination">
                                <FormButton type="button" buttonStyle="primary" class="w-full justify-center"
                                    @click="navigateTo(destination.path)">
                                    {{ destination.open ? $t('apps.openApp') : $t('apps.goToSetup') }}
                                </FormButton>
                                <!-- Bought per licence: more can be bought here, also once the app is set up -->
                                <FormButton v-if="app.is_quantifiable" type="button" buttonStyle="action" class="w-full justify-center"
                                    @click="requestActivation(app)">
                                    {{ $t('apps.buyMoreLicenses') }}
                                </FormButton>
                            </template>
                            <FormButton type="button" buttonStyle="app-order-now" class="w-full justify-center"
                                v-else-if="app.user_activated && app.is_quantifiable" @click="requestActivation(app)">
                                {{ $t('apps.buyMoreLicenses') }}
                            </FormButton>
                            <FormButton type="button" buttonStyle="app-activated"
                                class="w-full cursor-not-allowed justify-center" v-else-if="app.user_activated" disabled>
                                {{ $t('apps.activated') }}
                            </FormButton>
                            <Tooltip v-else-if="app.plan_eligible === false" class="w-full [&>div]:w-full" wrap
                                :text="$t('apps.requiresPlanTooltip', { plan: app.required_plan })">
                                <FormButton type="button" buttonStyle="action" class="w-full justify-center"
                                    :aria-label="$t('apps.requiresPlanTooltip', { plan: app.required_plan })"
                                    @click="navigateTo('/subscription')">
                                    {{ $t('apps.upgradeToPlan', { plan: app.required_plan }) }}
                                </FormButton>
                            </Tooltip>
                            <FormButton type="button" buttonStyle="app-order-now" class="w-full justify-center" v-else
                                @click="destination?.activateInSettings ? navigateTo(destination.path) : requestActivation(app)">
                                {{ app.is_one_time_fee ? $t('apps.orderNow') : $t('apps.activate') }}
                            </FormButton>

                            <!-- Free trial. The card is saved through the same checkout a purchase
                                 uses; nothing is charged until the trial ends. -->
                            <div v-if="!fmkPending && (app.trial_enabled || trial?.source === 'superadmin') && trial" id="app-trial-offer"
                                class="space-y-2 border-t border-gray-100 pt-3 transition-shadow duration-700"
                                :class="highlightTrial ? 'rounded-lg ring-2 ring-tertiary ring-offset-4' : ''">
                                <template v-if="trial.available && isAdmin">
                                    <div v-if="offeredFrequencies.length > 1" role="radiogroup" :aria-label="$t('appTrial.frequency')"
                                        class="grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1 text-xs font-semibold">
                                        <button v-for="f in offeredFrequencies" :key="f" type="button" role="radio"
                                            :aria-checked="trialForm.frequency === f"
                                            class="rounded-md px-2 py-1.5 transition-colors"
                                            :class="trialForm.frequency === f ? 'bg-white text-primary shadow-sm' : 'text-gray-600'"
                                            @click="trialForm.frequency = f as 'monthly' | 'yearly'">
                                            {{ f === 'monthly' ? $t('appTrial.monthly') : $t('appTrial.yearly') }}
                                        </button>
                                    </div>
                                    <label v-if="app.is_quantifiable" class="flex items-center justify-between gap-2 text-sm text-gray-600">
                                        {{ $t('appTrial.seats') }}
                                        <input v-model.number="trialForm.seats" type="number" min="1" step="1"
                                            class="w-20 rounded-md border border-gray-300 px-2 py-1 text-right text-sm" />
                                    </label>
                                    <p v-if="quoting" class="text-xs text-gray-500" role="status">{{ $t('appTrial.quoting') }}</p>
                                    <p v-else-if="quoteFailed" class="text-xs text-red-600" role="alert">{{ $t('appTrial.quoteFailed') }}</p>
                                    <p v-else-if="quote" class="text-xs text-gray-500">{{ finePrint }}</p>
                                    <div v-if="activation.priceChange" role="alert"
                                        class="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                                        <p>{{ $t('appTrial.priceChanged', { amount: formatPrice(activation.priceChange.amount) }) }}</p>
                                        <FormButton type="button" buttonStyle="primary" class="w-full justify-center"
                                            @click="confirmTrialPrice()">
                                            {{ $t('appTrial.confirmPrice') }}
                                        </FormButton>
                                    </div>
                                    <FormButton v-else type="button" buttonStyle="primary" class="w-full justify-center"
                                        :disabled="activation.isBusy || quoting || quoteFailed || !quote" @click="beginTrial()">
                                        {{ $t('appTrial.tryFree', { days: trialDays }) }}
                                    </FormButton>
                                </template>

                                <div v-else-if="trial.status === 'active' || trial.status === 'converting'" role="status"
                                    class="space-y-1 rounded-lg border border-[#2dbab2] bg-white p-3 text-sm">
                                    <p class="font-semibold text-primary">{{ $t('appTrial.activeTitle') }}</p>
                                    <p class="text-gray-600">{{ $t('appTrial.freeUntil', { date: fmtDate(trial.ends_at) }) }}</p>
                                    <p v-if="trial.first_charge_at" class="text-gray-600">
                                        {{ $t('appTrial.firstCharge', { date: fmtDate(trial.first_charge_at), amount: formatPrice(trial.amount_gross) }) }}
                                    </p>
                                    <!-- Given by CitizenOne: no card, nothing is charged, access just ends. -->
                                    <p v-if="trial.source === 'superadmin'" class="text-gray-600">
                                        {{ $t('appTrial.noCardNote') }}
                                    </p>
                                    <FormButton v-if="trial.can_cancel" type="button" buttonStyle="cancel"
                                        class="mt-2 w-full justify-center" @click="confirmCancelOpen = true">
                                        {{ $t('appTrial.cancel') }}
                                    </FormButton>
                                </div>

                                <div v-else-if="trial.status === 'expired' && trial.source === 'superadmin'" role="status"
                                    class="space-y-1 rounded-lg border border-gray-200 bg-white p-3 text-sm">
                                    <p class="font-semibold text-gray-800">{{ $t('appTrial.endedTitle') }}</p>
                                    <p class="text-gray-600">{{ $t('appTrial.endedBody') }}</p>
                                </div>

                                <div v-else-if="trial.status === 'cancelled'" role="status"
                                    class="space-y-1 rounded-lg border border-gray-200 bg-white p-3 text-sm">
                                    <p class="text-gray-700">{{ $t('appTrial.cancelled', { date: fmtDate(trial.ends_at) }) }}</p>
                                    <button v-if="trial.can_cancel !== false && isAdmin" type="button"
                                        class="font-semibold text-primary underline underline-offset-2" @click="undoCancel()">
                                        {{ $t('appTrial.undo') }}
                                    </button>
                                </div>

                                <div v-else-if="trial.status === 'charge_failed'" role="alert"
                                    class="space-y-1 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                                    <p class="font-semibold">{{ $t('appTrial.chargeFailedTitle') }}</p>
                                    <p>{{ $t('appTrial.chargeFailedBody') }}</p>
                                    <button v-if="isAdmin" type="button" class="font-semibold underline underline-offset-2"
                                        @click="navigateTo('/settings/subscription')">
                                        {{ $t('appTrial.chargeFailedLink') }}
                                    </button>
                                </div>
                                <p v-if="trialError" class="text-xs text-red-600">{{ trialError }}</p>
                            </div>
                            <DialogConfirmation :isModalOpen="confirmCancelOpen" :title="$t('appTrial.cancelTitle')"
                                :message="$t('appTrial.cancelBody', { date: fmtDate(trial?.ends_at) })"
                                :confirmLabel="$t('appTrial.cancel')"
                                @close="confirmCancelOpen = false" @confirm="cancelTrial()" />

                            <ModulesUserAppsSuggestToManager :appUuid="app.uuid" :appName="app.name"
                                :priceText="suggestionPriceText" :isBuyer="isAdmin" :appActivated="!!app.user_activated"
                                :autoOpen="startOn === 'ask'" />

                            <FormButton type="button" buttonStyle="action" class="w-full justify-center"
                                @click="state.isContactOpen = true">
                                {{ $t('apps.contactUs') }}
                            </FormButton>
                        </div>
                    </div>

                    <!-- The facts a buyer in this sector asks for before anything else. -->
                    <dl class="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-gray-200 bg-gray-200 md:grid-cols-4 lg:grid-cols-6">
                        <div class="bg-white px-4 py-3" v-for="spec in specs" :key="spec.label">
                            <dt class="text-[10px] font-semibold uppercase tracking-wider text-gray-500">{{ spec.label }}</dt>
                            <dd class="mt-1 text-sm font-semibold text-muted-800">{{ spec.value }}</dd>
                        </div>
                    </dl>

                    <!-- Screenshots -->
                    <section v-if="app.screenshots?.length">
                        <h2 class="mb-3 text-lg font-semibold text-muted-800">{{ $t('apps.howItLooks') }}</h2>
                        <div class="flex gap-4 overflow-x-auto pb-2">
                            <figure v-for="shot in app.screenshots" :key="shot.uuid"
                                class="w-64 flex-none overflow-hidden rounded-xl border border-gray-200 bg-white">
                                <img :src="shot.url" :alt="shot.caption || app.name" class="h-40 w-full object-cover" />
                                <figcaption v-if="shot.caption" class="border-t border-gray-100 px-3 py-2 text-xs text-gray-500">
                                    {{ shot.caption }}
                                </figcaption>
                            </figure>
                        </div>
                    </section>

                    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <section class="rounded-2xl border border-gray-200 bg-white p-6 lg:col-span-2">
                            <h2 class="mb-3 text-lg font-semibold text-muted-800">{{ $t('apps.aboutTheApp') }}</h2>
                            <p class="whitespace-pre-line text-sm leading-relaxed text-gray-600">
                                {{ app.long_description || app.description }}
                            </p>
                        </section>

                        <div class="space-y-6">
                            <section class="rounded-2xl border border-gray-200 bg-white p-6" v-if="app.whats_new">
                                <h2 class="mb-3 text-lg font-semibold text-muted-800">
                                    {{ app.version ? $t('apps.whatsNewIn', { version: app.version }) : $t('apps.whatsNew') }}
                                </h2>
                                <p class="whitespace-pre-line text-sm leading-relaxed text-gray-600">{{ app.whats_new }}</p>
                            </section>

                            <section class="rounded-2xl border border-gray-200 bg-white p-6">
                                <h2 class="mb-3 text-lg font-semibold text-muted-800">{{ $t('apps.priceHeading') }}</h2>
                                <dl class="text-sm">
                                    <div class="flex justify-between border-b border-gray-100 py-2" v-if="!app.is_one_time_fee">
                                        <dt class="text-gray-500">{{ $t('apps.monthly') }}</dt>
                                        <dd class="font-semibold text-muted-800">{{ formatAmount(app.monthly_price) }}</dd>
                                    </div>
                                    <div class="flex justify-between border-b border-gray-100 py-2" v-if="!app.is_one_time_fee">
                                        <dt class="text-gray-500">{{ $t('apps.yearly') }}</dt>
                                        <dd class="font-semibold text-muted-800">{{ formatAmount(app.yearly_price) }}</dd>
                                    </div>
                                    <template v-if="saving">
                                        <div class="flex justify-between border-b border-gray-100 py-2">
                                            <dt class="text-gray-500">{{ $t('apps.yearlyPerMonth') }}</dt>
                                            <dd class="font-semibold text-muted-800">{{ formatAmount(saving.perMonth) }}</dd>
                                        </div>
                                        <div class="flex justify-between border-b border-gray-100 py-2">
                                            <dt class="text-gray-500">{{ $t('apps.yearlySaving') }}</dt>
                                            <dd class="font-semibold text-muted-800">
                                                {{ $t('apps.yearlySavingValue', { percent: savingPercent, amount: formatAmount(saving.amount) }) }}
                                            </dd>
                                        </div>
                                    </template>
                                    <div class="flex justify-between border-b border-gray-100 py-2" v-if="app.is_one_time_fee">
                                        <dt class="text-gray-500">{{ $t('apps.oneTime') }}</dt>
                                        <dd class="font-semibold text-muted-800">{{ formatAmount(app.price) }}</dd>
                                    </div>
                                    <div class="flex justify-between py-2">
                                        <dt class="text-gray-500">{{ $t('apps.setupFee') }}</dt>
                                        <dd class="font-semibold text-muted-800">{{ formatAmount(app.setup_fee || 0) }}</dd>
                                    </div>
                                    <div class="flex justify-between border-t border-gray-100 py-2" v-if="app.assisted_setup_price">
                                        <dt class="text-gray-500">{{ $t('apps.assistedSetupOptional') }}</dt>
                                        <dd class="font-semibold text-muted-800">{{ formatAmount(app.assisted_setup_price) }}</dd>
                                    </div>
                                </dl>
                            </section>
                        </div>
                    </div>
                </div>

                <div v-else-if="!state.isLoading && !app"
                    class="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
                    <p class="text-sm text-gray-600">{{ $t('apps.notFound') }}</p>
                    <FormButton type="button" buttonStyle="primary" class="mt-4" @click="navigateTo('/apps')">
                        {{ $t('apps.myAppsBrowse') }}
                    </FormButton>
                </div>

                <ModulesUserAppModalContactUs :isModalOpen="state.isContactOpen" :selectedApp="app ?? {}"
                    @close="state.isContactOpen = false" />
                <ModulesUserAppModalTACConfirmation :isModalOpen="activation.isTermsOpen" :selectedApp="activation.selectedApp"
                    @close="activation.isTermsOpen = false" @confirmAppActivation="confirmActivation" />
            </LoadingSpinner>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { appService } from '@/components/api/user/AppService'
import { useI18n } from 'vue-i18n'
import { appBadgeFor, useAppPrice } from '@/composables/appPrice'
import { useAppActivation } from '@/composables/appActivation'
import { formatPrice } from '@/composables/customerSpecialPrice'
import { userService } from '@/components/api/user/UserService'
import { useUserStore } from '@/store/user'
import { trialDays as trialDaysOf, suggesterSummary } from '@/composables/managerSuggestion'
import { managerSuggestionService } from '@/components/api/user/ManagerSuggestionService'
import type { Error } from '@/types'
import { appPageStart } from '@/composables/announcements'
import { yearlySaving } from '@/composables/appYearlySaving'

const runtimeConfig = useRuntimeConfig()
const route = useRoute()
const { t, locale } = useI18n()
const { appPrice, formatAmount } = useAppPrice()
const { activation, requestActivation, activate, startTrial, confirmTrialPrice } = useAppActivation({
    checkoutContainerId: 'app-page-checkout',
    onTrialStarted: async () => { await fetchApp(); await refreshUser(); loadCodyAdoption(true) },
})

const state = reactive({
    app: null as any,
    error: {} as Error,
    isLoading: false,
    isContactOpen: false,
})

const app = computed(() => state.app)
const price = computed(() => appPrice(state.app ?? {}))
// Per month and the saving of yearly billing, from the app's own prices, so they
// change with the prices in superadmin.
const saving = computed(() => yearlySaving(state.app))
const savingPercent = computed(() => saving.value
    ? new Intl.NumberFormat(locale.value === 'en' ? 'en-GB' : 'da-DK', { maximumFractionDigits: 1 }).format(saving.value.percent)
    : '')
const badge = computed(() => appBadgeFor(state.app ?? {}))
const appIcon = computed(() => appIconFor(state.app ?? {}).icon)
const useIconTile = computed(() => appIconFor(state.app ?? {}).useTile)
const destination = computed(() => appDestinationFor(state.app ?? {}))

const breadcrumbLinks = computed(() => [
    { name: 'apps.apps', translate: true, href: '/apps' },
    { name: state.app?.name ?? '', translate: false, href: route.fullPath },
])

const byline = computed(() =>
    [
        state.app?.publisher,
        state.app?.category?.name,
        state.app?.install_count > 0 ? t('apps.usedBy', { count: state.app.install_count }) : null,
    ].filter(Boolean).join(' · ')
)

/**
 * The strip under the header. Only facts that are filled in are shown: an empty
 * "Version -" tells the reader nothing and makes the app look abandoned.
 */
const specs = computed(() => {
    const app = state.app
    if (!app) return []

    return [
        app.version ? { label: t('apps.version'), value: app.version } : null,
        app.released_at ? { label: t('apps.updated'), value: formatDate(app.released_at) } : null,
        app.category?.name ? { label: t('apps.category'), value: app.category.name } : null,
        app.publisher ? { label: t('apps.publisher'), value: app.publisher } : null,
        app.data_location ? { label: t('apps.dataLocation'), value: app.data_location } : null,
        { label: t('apps.billing'), value: app.is_one_time_fee ? t('apps.oneTime') : t('apps.subscription') },
    ].filter(Boolean) as { label: string; value: string }[]
})

function formatDate(value: string) {
    const date = new Date(value)
    if (isNaN(date.getTime())) return value

    return date.toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'da-DK', {
        day: 'numeric', month: 'short', year: 'numeric',
    })
}

async function openPartner(link: string) {
    if (link) {
        await navigateTo(link, { external: true, open: { target: '_blank' } })
    }
}

const userStore = useUserStore() as any
const { can } = usePermissions()
// The backend's can_manage (adoption status) or the licence permission decides; the
// role name alone is only a fallback. The backend still enforces whatever is shown.
const isAdmin = computed(() => !!codyStatus.value?.can_manage || can('manage_licenses')
    || !!userStore.getUser?.roles?.some((role: any) => role.name === 'Admin'))
// The price as the card above shows it, for the "suggest to my manager" dialog.
const suggestionPriceText = computed(() => {
    if (price.value.isFree) return t('apps.free')
    const unit = price.value.unit ? `/${String(price.value.unit).toLowerCase()}` : ''
    return `${formatAmount(price.value.discountedAmount)}${unit} ${t('excludeVat')}`
})
// FMK before it is live for the company: only the setup is for sale (see the backend's FmkOrderService).
const fmkPending = computed(() => state.app?.generic_name === 'fmk'
    && state.app?.fmk_status !== 'live' && !state.app?.user_activated)
const fmkSetup = computed(() => state.app?.fmk_setup ?? null)
// The guide is for administrators; a role that may only buy licences cannot open it.
const isFmkAdmin = computed(() => !!userStore.getUser?.roles?.some((role: any) => role.name === 'Admin'))
const fmkOrder = reactive({ isBusy: false, error: '' })

// The setup goes through the same dialog (terms) as any purchase, as a
// one-time product without licences.
function buyFmkSetup() {
    fmkOrder.error = ''
    requestActivation({
        ...state.app,
        name: t('apps.fmkOrder.setupName'),
        price: fmkSetup.value?.price,
        is_one_time_fee: true,
        is_quantifiable: false,
        assisted_setup_price: null,
        isFmkSetup: true,
    })
}

async function confirmActivation(form: any) {
    if (activation.selectedApp?.isFmkSetup && fmkSetup.value?.pays_by_invoice) {
        await orderFmk()

        return
    }
    await activate(form)
}

async function orderFmk() {
    fmkOrder.error = ''
    fmkOrder.isBusy = true
    try {
        const response = await appService.orderFmk()
        if (state.app) state.app.fmk_status = response?.data?.fmk_status ?? 'ordered'
        if (isFmkAdmin.value) await navigateTo('/settings/fmk-setup')
    } catch (error: any) {
        fmkOrder.error = error?.message || t('apps.fmkOrder.failed')
    }
    fmkOrder.isBusy = false
}
const trial = computed(() => state.app?.trial ?? null)
// Who asked, from the backend (purchasers only). An older backend sends nothing and the line stays away.
const suggesters = ref<{ firstname: string, suggested_at: string }[]>([])
const askedByLine = computed(() => {
    const { names, more } = suggesterSummary(suggesters.value)
    if (!names.length) return ''
    return t('cody.preview.askedBy', { names: names.join(', ') + (more ? ` ${t('cody.preview.askedMore', { count: more })}` : '') })
})
const showCodyTrialStrip = computed(() => state.app?.generic_name === 'citizenone-ai'
    && isAdmin.value && !!state.app?.trial_enabled && !!trial.value?.available && !state.app?.user_activated)
watch(() => [state.app?.uuid, showCodyTrialStrip.value], async () => {
    suggesters.value = []
    if (!showCodyTrialStrip.value || !state.app?.uuid) return
    try {
        const status = await managerSuggestionService.getStatus(state.app.uuid)
        suggesters.value = status?.recent_suggesters ?? []
    } catch (_) { /* the strip works without it */ }
})
const trialDays = computed(() => trialDaysOf(trial.value?.days, state.app?.trial_days))
const quotes = computed(() => trial.value?.quotes ?? {})
// A frequency without a quote cannot be priced, so it is not offered.
const offeredFrequencies = computed(() => (['monthly', 'yearly'] as const).filter(f => !!quotes.value?.[f]))
const trialForm = reactive({ frequency: 'monthly' as 'monthly' | 'yearly', seats: 1 })
const quote = ref<any>(null)
const quoting = ref(false)
const quoteFailed = ref(false)
let quoteSeq = 0
let quoteTimer: any = null
const confirmCancelOpen = ref(false)
const trialError = ref('')

watch(trial, (value) => {
    const offered = offeredFrequencies.value
    if (value?.frequency && (!offered.length || offered.includes(value.frequency))) trialForm.frequency = value.frequency
    else if (offered.length && !offered.includes(trialForm.frequency)) trialForm.frequency = offered[0]
    if (value?.seats) trialForm.seats = Number(value.seats) || 1
}, { immediate: true })

// Re-quote whenever the choice changes. Only the latest response is used.
function requestQuote() {
    if (!state.app?.uuid || !trial.value?.available) return
    clearTimeout(quoteTimer)
    quote.value = null
    quoteFailed.value = false
    quoting.value = true
    activation.priceChange = null
    const seq = ++quoteSeq
    quoteTimer = setTimeout(async () => {
        try {
            const result = await appService.getTrialQuote(state.app.uuid, {
                frequency: trialForm.frequency,
                ...(state.app?.is_quantifiable ? { seats: Math.max(1, Number(trialForm.seats) || 1) } : {}),
            })
            if (seq !== quoteSeq) return
            quote.value = result?.amount_gross != null ? result : null
            quoteFailed.value = !quote.value
        } catch (_) {
            if (seq !== quoteSeq) return
            quoteFailed.value = true
        }
        if (seq === quoteSeq) quoting.value = false
    }, 300)
}

watch(() => [trialForm.frequency, trialForm.seats, state.app?.uuid, trial.value?.available], requestQuote, { immediate: true })

function fmtDate(value: any) {
    if (!value) return ''
    const date = new Date(value)
    return isNaN(date.getTime()) ? '' : date.toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'da-DK', { day: 'numeric', month: 'long', year: 'numeric' })
}

// For a trial that has not started, the end date is today plus the trial length.
const finePrint = computed(() => {
    const end = new Date()
    end.setDate(end.getDate() + trialDays.value)
    const amount = quote.value ? formatPrice(quote.value.amount_gross) : ''
    return t('appTrial.finePrint', {
        date: fmtDate(end),
        amount,
        period: trialForm.frequency === 'monthly' ? t('appTrial.perMonth') : t('appTrial.perYear'),
        charge: fmtDate(end),
    })
})

async function beginTrial() {
    trialError.value = ''
    await startTrial(state.app, {
        frequency: trialForm.frequency,
        ...(state.app?.is_quantifiable ? { seats: Math.max(1, Number(trialForm.seats) || 1) } : {}),
    }, quote.value?.amount_gross)
}

async function runTrialAction(action: () => Promise<any>) {
    trialError.value = ''
    try {
        await action()
        await fetchApp()
        await refreshUser()
        loadCodyAdoption(true)
    } catch (error: any) {
        trialError.value = error?.message || t('appTrial.failed')
    }
}

const cancelTrial = () => runTrialAction(() => appService.cancelTrial(state.app.uuid))
const undoCancel = () => runTrialAction(() => appService.undoCancelTrial(state.app.uuid))

const { load: loadCodyAdoption, status: codyStatus } = useCodyAdoption()

// A trial can switch an app on (Cody sets has_ai_access on the user), so re-read the user.
async function refreshUser() {
    try {
        const response = await userService.getUser()
        if (response?.data) userStore.setUser(response.data)
    } catch (_) { /* the next request picks it up */ }
}

/*
 * Reached from a "Nyt fra CitizenOne" message: open on the offer itself rather than at the
 * top of the page. `?start=trial` brings the trial card into view and marks it for a moment;
 * `?start=ask` opens the ask-my-admin dialog (see suggest-to-manager's autoOpen).
 */
const startOn = computed(() => appPageStart(route.query.start))
const highlightTrial = ref(false)
let trialFocused = false

watch(() => [startOn.value, trial.value?.available, state.app?.uuid], async () => {
    if (trialFocused || startOn.value !== 'trial' || !trial.value) return
    trialFocused = true
    await nextTick()
    document.getElementById('app-trial-offer')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    highlightTrial.value = true
    setTimeout(() => { highlightTrial.value = false }, 2500)
})

onMounted(() => {
    fetchApp()
})

async function fetchApp() {
    state.error = {}
    state.isLoading = true
    try {
        const response = await appService.getAppBySlug(String(route.params.slug))
        state.app = response?.data ?? null
    } catch (error: any) {
        state.error = error
        state.app = null
    }
    state.isLoading = false
}
</script>
