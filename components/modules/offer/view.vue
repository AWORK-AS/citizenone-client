<template>
    <div>
        <!-- Where it stands: above both columns, so the offer and the seller start level -->
        <div class="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-muted" data-testid="offer-standing">
            <ModulesSuperadminStatusPill :variant="offer.status === 'sent' ? 'warning' : offerStatusVariant(offer.status)"
                :label="$t(offerStatusKey(offer.status))" :pulse="offer.status === 'sent'" data-testid="offer-status" />
            <span>{{ $t('offers.sentOn', { date: formatDate(offer.sent_at) }) }}</span>
            <span v-if="offer.status === 'sent'">
                {{ $t('offers.expiresOn', { date: formatDate(offer.expires_at), days: daysLeft(offer.expires_at) }) }}
            </span>
        </div>
    <div :class="dock === 'xl' ? 'xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-5' : 'lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-5'"
        data-testid="offer-view">
    <div class="flex flex-col gap-4 min-w-0">
        <!-- Who it is from: here on a phone; beside the offer, above the messages, on a wide screen -->
        <ModulesOfferSeller :offer="offer" write :class="dock === 'xl' ? 'xl:hidden' : 'lg:hidden'" @write="thread?.focus()" />

        <Alert v-if="preview" type="info" :text="$t('offers.previewBanner')" data-testid="offer-preview-banner" />
        <Alert v-if="offer.status === 'expired'" type="warning" :text="$t('offers.expired')" />
        <Alert v-if="offer.changed" type="warning" :text="$t('offers.changed')" />
        <Alert v-if="offer.status === 'declined'" type="danger"
            :text="$t('offers.declinedInfo', { date: formatDate(offer.declined_at), reason: offer.decline_reason || '—' })" />

        <!-- What is offered -->
        <section v-if="offer.quote" class="bg-white border border-line rounded-xl shadow-sm" data-testid="offer-quote">
            <div class="px-5 py-4 border-b border-line">
                <div class="flex flex-wrap items-start justify-between gap-2">
                    <h2 class="text-[13px] font-semibold text-ink">{{ $t('offers.quoteTitle', { company: offer.company?.name || '' }) }}</h2>
                    <!-- The offer as a PDF, to keep or pass on before answering; once accepted, the receipt below -->
                    <FormButton v-if="!preview && !offer.acceptance" buttonStyle="link" class="!px-0 !py-0 text-[12px]" :disabled="busy"
                        @click="emit('receipt')" data-testid="offer-download">
                        <Icon name="ph:file-pdf" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('offers.download') }}
                    </FormButton>
                </div>
                <p v-if="intro" class="text-[12px] text-ink-muted" data-testid="offer-intro">{{ intro }}</p>
                <p v-if="offer.company?.cvr" class="text-[12px] text-ink-muted">{{ $t('offers.cvr', { cvr: offer.company.cvr }) }}</p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-[13px]">
                    <thead>
                        <tr class="text-left text-[11px] uppercase tracking-wide text-ink-muted">
                            <th class="px-5 py-2 font-semibold">{{ $t('offers.col.product') }}</th>
                            <th class="hidden sm:table-cell px-3 py-2 font-semibold text-right">{{ $t('offers.col.quantity') }}</th>
                            <th class="hidden sm:table-cell px-3 py-2 font-semibold text-right">{{ $t('offers.col.unitPrice') }}</th>
                            <th class="px-5 py-2 font-semibold text-right">{{ $t('offers.col.amount') }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="line in offer.quote.lines" :key="line.uuid" class="border-t border-surface-canvas">
                            <td class="px-5 py-2.5">
                                <p class="font-medium text-ink">{{ line.name }}</p>
                                <p v-if="line.free" class="text-[11px] text-ink-muted">{{ $t('offers.included', { count: line.free }) }}</p>
                                <p v-if="line.period_to" class="text-[11px] text-ink-muted"><span class="whitespace-nowrap">{{ formatDate(line.period_from) }} –</span> <span class="whitespace-nowrap">{{ formatDate(line.period_to) }}</span></p>
                                <!-- On a phone, quantity and unit price sit under the name instead of in their own columns -->
                                <p class="sm:hidden text-[12px] text-ink-muted tabular-nums">{{ line.quantity }} × {{ dkk(line.unit_price) }}<template v-if="line.discount_percent > 0 && line.paid > 0"> (−{{ percent(line.discount_percent) }} %)</template></p>
                            </td>
                            <td class="hidden sm:table-cell px-3 py-2.5 text-right tabular-nums">{{ line.quantity }}</td>
                            <td class="hidden sm:table-cell px-3 py-2.5 text-right tabular-nums whitespace-nowrap">
                                <template v-if="line.discount_percent > 0 && line.paid > 0">
                                    <span class="block text-[11px] text-ink-muted line-through">{{ dkk(line.list_unit_price) }}</span>
                                    <span class="block">
                                        <span class="text-[11px] font-semibold text-info-ink">−{{ percent(line.discount_percent) }} %</span>
                                        {{ dkk(line.unit_price) }}
                                    </span>
                                </template>
                                <template v-else>{{ dkk(line.unit_price) }}</template>
                            </td>
                            <td class="px-5 py-2.5 text-right tabular-nums whitespace-nowrap align-top sm:align-middle">{{ dkk(line.amount) }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <ul class="px-5 py-4 border-t border-line space-y-1 text-[13px] sm:ml-auto sm:max-w-sm">
                <li v-if="offer.quote.plan_credit > 0" class="flex justify-between gap-3" data-testid="offer-plan-credit">
                    <span class="text-ink-body">{{ $t('offers.planCredit') }}</span>
                    <span class="tabular-nums">−{{ dkk(offer.quote.plan_credit) }}</span>
                </li>
                <li v-if="offer.quote.fee > 0" class="flex justify-between gap-3">
                    <span class="text-ink-body">{{ $t(offer.pays_by_card ? 'offers.cardFee' : 'offers.fee') }}</span>
                    <span class="tabular-nums">{{ dkk(offer.quote.fee) }}</span>
                </li>
                <li v-if="offer.quote.discount_total > 0" class="flex justify-between gap-3 text-ink-body">
                    <span>{{ $t('offers.discount') }}</span>
                    <span class="tabular-nums">−{{ dkk(offer.quote.discount_total) }}</span>
                </li>
                <li class="flex justify-between gap-3 text-ink-body">
                    <span>{{ $t('offers.exVat') }}</span>
                    <span class="tabular-nums">{{ dkk(offer.quote.total_excl_vat) }}</span>
                </li>
                <li class="flex justify-between gap-3 text-ink-muted">
                    <span>{{ $t('offers.vat') }}</span>
                    <span class="tabular-nums">{{ dkk(offer.quote.vat) }}</span>
                </li>
                <li class="flex justify-between gap-3 pt-2 border-t border-line font-semibold text-ink">
                    <span>{{ $t('offers.total') }}</span>
                    <span class="tabular-nums" data-testid="offer-total">{{ dkk(offer.quote.total_amount) }}</span>
                </li>
                <li class="flex justify-between gap-3 pt-1 text-[12px] text-ink-body" data-testid="offer-payment">
                    <span>{{ $t('offers.payment.label') }}</span>
                    <span class="text-right">{{ paymentLabel }}</span>
                </li>
                <li v-if="startDay" class="flex justify-between gap-3 text-[12px] text-ink-body" data-testid="offer-start">
                    <span>{{ $t('offers.payment.start') }}</span>
                    <span class="text-right">{{ startDay }}</span>
                </li>
            </ul>
            <p v-if="offer.quote.prorated && offer.status === 'sent'" class="px-5 pb-4 text-[12px] text-ink-muted">
                {{ $t('offers.prorated') }}
            </p>
        </section>

        <ModulesOfferChanges v-if="offer.previous" :previous="offer.previous" />

        <!-- Accepted: who, when, the receipt -->
        <section v-if="offer.acceptance" class="rounded-xl border border-success-line bg-success-soft p-5 text-success-ink" data-testid="offer-acceptance">
            <p class="font-semibold flex items-center gap-2">
                <Icon name="ph:seal-check" class="w-5 h-5" aria-hidden="true" />
                {{ $t('offers.acceptedBy', { name: offer.acceptance.name, date: formatDate(offer.acceptance.accepted_at) }) }}
            </p>
            <p class="text-[12px] mt-1">{{ offer.acceptance.email }} · {{ $t(`offers.role.${offer.acceptance.role}`) }}</p>
            <p v-if="offer.acceptance.method === 'mitid_erhverv'" class="text-[12px] mt-1" data-testid="offer-acceptance-mitid">
                {{ $t('offers.mitid.confirmed', { cvr: offer.acceptance.mitid_cvr || '' }) }}
            </p>
            <template v-if="offer.status !== 'awaiting_payment'">
                <p class="text-[12px] mt-2" data-testid="offer-accepted-next">{{ offer.status === 'scheduled'
                    ? $t(paymentMethod === 'card' ? 'offers.payment.scheduledDoneCard' : 'offers.payment.scheduledDone', { date: startDay })
                    : (paymentMethod === 'card' ? $t('offers.payment.cardDone') : $t('offers.acceptedNext')) }}</p>
                <!-- What to do now: licences for apps are a pool the administrator hands out -->
                <p class="text-[12px] mt-2 text-ink" data-testid="offer-next-steps">
                    <span class="font-semibold">{{ $t('offers.nextSteps.title') }}:</span> {{ $t('offers.nextSteps.body') }}
                    <NuxtLink v-if="!offer.recipient || offer.recipient.type !== 'signatory'" to="/employees" class="font-semibold text-secondary hover:underline">{{ $t('offers.nextSteps.link') }}</NuxtLink>
                </p>
            </template>
            <FormButton buttonStyle="action" class="mt-3" :disabled="busy" @click="emit('receipt')" data-testid="offer-receipt">
                <Icon name="ph:file-pdf" class="h-4 w-4" aria-hidden="true" />
                {{ $t('offers.receipt') }}
            </FormButton>
        </section>

        <!-- Accepted by a card company: pay in Nexi's checkout; the licences start once it is paid -->
        <section v-if="offer.status === 'awaiting_payment'" class="bg-white border border-line rounded-xl shadow-sm p-5 space-y-4" data-testid="offer-pay">
            <div>
                <h2 class="text-[15px] font-semibold text-ink flex items-center gap-2">
                    <Icon name="ph:credit-card" class="w-5 h-5" aria-hidden="true" />
                    {{ $t('offers.payTitle') }}
                </h2>
                <p class="text-[13px] text-ink-body mt-1">{{ $t('offers.payText', { amount: dkk(offer.payment_amount) }) }}</p>
            </div>
            <Alert v-if="paymentError" type="danger" :text="paymentError" />
            <div v-show="paymentOpen" id="offer-pay-checkout" data-testid="offer-pay-checkout"></div>
            <div v-if="offer.can_pay && !paymentOpen" class="flex justify-end">
                <FormButton buttonStyle="primary" :disabled="paymentBusy" @click="emit('pay')" data-testid="offer-pay-start">
                    <Icon name="ph:lock-simple" class="h-4 w-4" aria-hidden="true" />
                    {{ paymentBusy ? $t('offers.payStarting') : $t('offers.payButton') }}
                </FormButton>
            </div>
        </section>

        <!-- Accept -->
        <!-- In a preview: shown as the customer will see it, nothing can be pressed -->
        <section v-if="(offer.can_accept || preview) && !offer.changed" class="bg-white border border-line rounded-xl shadow-sm p-5" data-testid="offer-accept">
            <fieldset :disabled="preview" class="space-y-4 min-w-0" :class="preview && 'opacity-80'">
            <div>
                <h2 class="text-[15px] font-semibold text-ink">{{ $t('offers.acceptTitle') }}</h2>
                <p class="text-[13px] text-ink-body mt-1">
                    {{ $t('offers.acceptOnBehalf', { name: offer.viewer?.name || offer.viewer?.email || '', company: offer.company?.name || '' }) }}
                </p>
                <!-- How it is paid: by card in the payment window right after accepting, or an invoice (Enterprise) -->
                <p class="text-[13px] text-ink-body mt-1" data-testid="offer-setup-card">
                    {{ paymentMethod === 'card'
                        ? (startDay ? $t('offers.payment.cardStartExplain', { date: startDay }) : $t('offers.payment.cardExplain'))
                        : $t(`offers.payment.${offer.payment?.installments ? 'invoiceInstallments' : 'invoice'}${startDay ? 'Start' : ''}Explain`, { count: offer.payment?.installments || '', date: startDay }) }}
                </p>
            </div>

            <label class="flex items-start gap-2 text-[13px] text-ink-body">
                <input type="checkbox" v-model="acceptTerms" class="mt-0.5 rounded border-line text-accent focus:ring-accent" data-testid="offer-terms" />
                <span>
                    {{ $t('offers.terms') }}
                    <a :href="offer.terms_url" target="_blank" rel="noopener" class="text-secondary hover:underline">{{ $t('offers.termsLink') }}</a>
                </span>
            </label>

            <!-- MitID Erhverv when it is set up; the code by email stays as the way around it -->
            <p v-if="mitIdMode" class="text-[12px] text-ink-muted" data-testid="offer-mitid-hint">
                {{ $t('offers.mitid.hint', { company: offer.company?.name || '' }) }}
            </p>

            <template v-if="needsCode && !mitIdMode">
                <div v-if="!codeSentTo" class="flex flex-wrap items-center gap-3">
                    <FormButton buttonStyle="action" :disabled="busy" @click="emit('requestCode')" data-testid="offer-request-code">
                        <Icon name="ph:envelope-simple" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('offers.sendCode') }}
                    </FormButton>
                    <span class="text-[12px] text-ink-muted">{{ $t('offers.codeHint') }}</span>
                </div>
                <div v-else class="space-y-2">
                    <p class="text-[12px] text-ink-muted">{{ $t('offers.codeSent', { email: codeSentTo }) }}</p>
                    <div class="flex flex-wrap items-end gap-3">
                        <div class="w-40">
                            <FormLabel for="offer_code" :label="$t('offers.code')" />
                            <input id="offer_code" v-model="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"
                                class="w-full text-sm tracking-widest border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent"
                                data-testid="offer-code" />
                        </div>
                        <FormButton buttonStyle="link" :disabled="busy" @click="emit('requestCode')">{{ $t('offers.resendCode') }}</FormButton>
                    </div>
                </div>
            </template>

            <div class="flex flex-wrap gap-2 pt-1">
                <FormButton v-if="mitIdMode" buttonStyle="primary" :disabled="!acceptTerms || busy"
                    @click="emit('mitid', { acceptTerms, version: Number(offer.version) })" data-testid="offer-mitid">
                    <Icon name="ph:identification-card" class="h-4 w-4" aria-hidden="true" />
                    {{ $t('offers.mitid.accept') }}
                </FormButton>
                <FormButton v-else buttonStyle="primary" :disabled="!ready || busy" @click="accept" data-testid="offer-accept-button">
                    <Icon name="ph:check-circle" class="h-4 w-4" aria-hidden="true" />
                    {{ $t('offers.accept') }}
                </FormButton>
                <FormButton v-if="!declining" buttonStyle="link" :disabled="busy" @click="declining = true" data-testid="offer-decline-open">
                    {{ $t('offers.decline') }}
                </FormButton>
            </div>
            <FormButton v-if="offer.mitid" buttonStyle="link" class="text-[12px] !whitespace-normal text-left" @click="useCode = !useCode" data-testid="offer-mitid-switch">
                {{ useCode ? $t('offers.mitid.useMitId') : $t('offers.mitid.useCode') }}
            </FormButton>

            <div v-if="declining" class="pt-3 border-t border-line space-y-2">
                <FormLabel for="offer_decline_reason" :label="$t('offers.declineReason')" />
                <textarea id="offer_decline_reason" v-model="declineReason" rows="3" maxlength="2000"
                    class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent resize-y"></textarea>
                <div class="flex gap-2">
                    <FormButton buttonStyle="danger" :disabled="busy" @click="emit('decline', declineReason.trim() || null)" data-testid="offer-decline">
                        {{ $t('offers.declineConfirm') }}
                    </FormButton>
                    <FormButton buttonStyle="link" :disabled="busy" @click="declining = false">{{ $t('offers.cancel') }}</FormButton>
                </div>
            </div>
            </fieldset>
        </section>

        <!-- A new customer still deciding: what other care homes say (Danish quotes only) -->
        <ModulesOfferTestimonials v-if="offer.new_customer && offer.status === 'sent' && locale === OFFER_TESTIMONIALS_LOCALE" />
    </div>

    <!-- The conversation with the seller: beside the offer on a wide screen, under it on a phone -->
    <!-- The aside runs the offer's full height, so the part under the seller can stay in view as the page scrolls -->
    <aside class="mt-4 space-y-4" :class="dock === 'xl' ? 'xl:mt-0 xl:self-stretch' : 'lg:mt-0 lg:self-stretch'">
        <ModulesOfferSeller :offer="offer" class="hidden" :class="dock === 'xl' ? 'xl:block' : 'lg:block'" />
        <div class="space-y-4" :class="dock === 'xl' ? 'xl:sticky xl:top-6' : 'lg:sticky lg:top-6'">
        <ModulesOfferMessages v-if="!preview" ref="thread" :messages="messages" mySide="customer" :posting="posting" :docked="dock" collapsible
            :hint="$t('offers.messages.customerHint', { seller: offer.seller?.name || 'CitizenOne' })"
            @send="(body: string) => emit('send', body)" />

        <!-- The price and the way to say yes, once both the price table and the accept section are out of view (wide screens only) -->
        <section v-if="summaryAction && !priceOrActionInView" class="hidden bg-white border border-line rounded-xl shadow-sm p-5"
            :class="dock === 'xl' ? 'xl:block' : 'lg:block'" data-testid="offer-summary">
            <p class="text-[12px] text-ink-muted">{{ $t('offers.total') }}</p>
            <p class="text-[22px] font-semibold text-ink tabular-nums leading-tight">{{ dkk(summaryAction === 'pay' ? offer.payment_amount : offer.quote?.total_amount) }}</p>
            <p v-if="summaryAction === 'accept'" class="text-[12px] text-ink-muted mt-1">
                {{ $t('offers.expiresOn', { date: formatDate(offer.expires_at), days: daysLeft(offer.expires_at) }) }}
            </p>
            <FormButton buttonStyle="action" class="mt-3 w-full justify-center" @click="goTo(summaryAction)" data-testid="offer-summary-button">
                <Icon name="ph:arrow-down" class="h-4 w-4" aria-hidden="true" />
                {{ summaryAction === 'pay' ? $t('offers.goToPay') : $t('offers.goToAccept') }}
            </FormButton>
        </section>
        </div>
    </aside>
    </div>
    </div>
</template>

<script setup lang="ts">
/**
 * One offer as the customer sees it: from whom, what, at which price, and the
 * way to accept, decline or ask. Used both by an Admin signed in (/offers/:uuid,
 * code by email at acceptance) and by the authorised signatory's link
 * (/tilbud/:token, already verified by code), so it only shows and emits.
 */
import { useAmountFormatter } from '@/composables/amountFormatter'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { canSubmitAcceptance, daysLeft, offerStatusKey, offerStatusVariant } from '@/composables/customerOffer'
import { useI18n } from 'vue-i18n'
import { OFFER_TESTIMONIALS_LOCALE } from '@/composables/offerTestimonials'

const props = withDefaults(defineProps<{
    offer: any
    messages: any[]
    /** A line for the reader under the offer's title, e.g. how to go about it. */
    intro?: string
    /** An Admin confirms with a code at acceptance; the signatory did so on opening. */
    needsCode?: boolean
    codeSentTo?: string
    busy?: boolean
    posting?: boolean
    /** The card payment: Nexi's checkout is open in #offer-pay-checkout, or starting, or failed. */
    paymentOpen?: boolean
    paymentBusy?: boolean
    paymentError?: string
    /** From which width the messages sit beside the offer: 'lg' on the full-width pages, 'xl' inside the app. */
    dock?: 'lg' | 'xl'
    /** The seller's look before sending: the customer's page, read-only. */
    preview?: boolean
}>(), {
    preview: false,
    dock: 'lg',
    needsCode: true,
    codeSentTo: '',
    busy: false,
    posting: false,
    paymentOpen: false,
    paymentBusy: false,
    paymentError: '',
})

const emit = defineEmits<{
    (event: 'requestCode'): void
    (event: 'accept', payload: { code: string; acceptTerms: boolean; version: number }): void
    /** Accept with MitID Erhverv instead of the code: the page goes to the broker. */
    (event: 'mitid', payload: { acceptTerms: boolean; version: number }): void
    (event: 'decline', reason: string | null): void
    (event: 'send', body: string): void
    (event: 'receipt'): void
    (event: 'pay'): void
}>()

const { formatAmount } = useAmountFormatter()
const { t, locale } = useI18n()
const { formatDateToReadable } = useDatetimeFormatter()

const thread = ref<{ clear: () => void; focus: () => void } | null>(null)
const acceptTerms = ref(false)
/** MitID Erhverv is the way to accept when it is set up, unless the person chose the code by email. */
const useCode = ref(false)
const mitIdMode = computed(() => !!props.offer?.mitid && !useCode.value)
const code = ref('')
const declining = ref(false)
const declineReason = ref('')


/** What the box beside the offer leads to: accepting it, or paying for an accepted one. */
const summaryAction = computed<'accept' | 'pay' | null>(() => {
    if (props.offer?.can_accept && !props.offer?.changed && props.offer?.quote) return 'accept'
    if (props.offer?.status === 'awaiting_payment' && props.offer?.can_pay && !props.paymentOpen) return 'pay'
    return null
})

/**
 * Whether the price table or the accept (or pay) section is on screen. Then the
 * box beside the offer stays away: never the price or the button twice at once.
 */
const inView = reactive(new Set<Element>())
const priceOrActionInView = computed(() => inView.size > 0)
let watcher: IntersectionObserver | null = null

watch(summaryAction, (action) => nextTick(() => {
    watcher?.disconnect()
    inView.clear()
    if (!action || typeof IntersectionObserver === 'undefined') return
    const sections = ['quote', action].map(name => document.querySelector(`[data-testid="offer-${name}"]`)).filter(Boolean) as Element[]
    watcher = new IntersectionObserver((entries) => entries.forEach(entry => entry.isIntersecting ? inView.add(entry.target) : inView.delete(entry.target)), { threshold: 0.25 })
    sections.forEach(section => watcher!.observe(section))
}), { immediate: true })

onBeforeUnmount(() => watcher?.disconnect())

/** Brings the accept (or pay) section into view; accepting starts at the terms box. */
function goTo(action: 'accept' | 'pay') {
    const section = document.querySelector(`[data-testid="offer-${action}"]`) as HTMLElement | null
    section?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const target = section?.querySelector(action === 'accept' ? '[data-testid="offer-terms"]' : '[data-testid="offer-pay-start"]') as HTMLElement | null
    target?.focus({ preventScroll: true })
}


const ready = computed(() => props.needsCode ? canSubmitAcceptance(acceptTerms.value, code.value) : acceptTerms.value)

const dkk = (value: unknown) => formatAmount(Number(value ?? 0), 'DKK')

/** Card right after accepting, or an invoice (Enterprise), as the offer says. */
// An Enterprise offer may start on a later, agreed day: licences, invoice and first instalment then.
const startDay = computed(() => props.offer?.payment?.starts_on
    ? new Date(`${props.offer.payment.starts_on}T12:00:00`).toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'da-DK', { day: 'numeric', month: 'long', year: 'numeric' })
    : '')
const paymentMethod = computed(() => props.offer?.payment?.method ?? (props.offer?.pays_by_card ? 'card' : 'invoice'))
// Once paid by card, the timing ("after accepting") no longer matters: just the method
const paymentLabel = computed(() => paymentMethod.value === 'card'
    ? t(props.offer?.status === 'accepted' ? 'offers.payment.cardPaid' : (startDay.value ? 'offers.payment.cardStart' : 'offers.payment.card'))
    : (props.offer?.payment?.installments ? t('offers.payment.invoiceInstallments', { count: props.offer.payment.installments }) : t('offers.payment.invoice')))
const formatDate = (value?: string | null) => value ? formatDateToReadable(value) : '—'
const percent = (value: unknown) => String(Number(value ?? 0)).replace('.', ',')

function accept() {
    if (!ready.value) return
    emit('accept', { code: code.value.trim(), acceptTerms: acceptTerms.value, version: Number(props.offer.version) })
}

/** The parent clears the message box once it is saved. */
function clearMessage() {
    thread.value?.clear()
}

defineExpose({ clearMessage })
</script>
