<template>
    <div :class="dock === 'xl' ? 'xl:grid xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-5' : 'lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-5'"
        data-testid="offer-view">
    <div class="space-y-4 min-w-0">
        <!-- Who it is from and where it stands -->
        <section class="bg-white border border-line rounded-xl shadow-sm p-5">
            <div class="flex flex-wrap items-start justify-between gap-4">
                <div class="flex items-center gap-4">
                    <img :src="sellerImage" :alt="offer.seller?.name || ''" @error="imageFailed = true"
                        class="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-full object-cover ring-4 ring-[#f0faf9] border border-[#2dbab2]/40"
                        data-testid="offer-seller-photo" />
                    <div>
                        <p class="text-[17px] font-semibold text-ink leading-tight">
                            {{ offer.seller?.name || 'CitizenOne' }}
                        </p>
                        <p class="text-[12px] text-ink-muted">{{ $t('offers.sellerRole') }}</p>
                        <p class="text-[12px] mt-0.5 flex flex-wrap gap-x-3">
                            <a v-if="offer.seller?.phone" :href="`tel:${offer.seller.phone}`" class="text-secondary hover:underline">
                                <Icon name="ph:phone" class="w-3.5 h-3.5 inline -mt-px" aria-hidden="true" /> {{ offer.seller.phone }}
                            </a>
                            <a v-if="offer.seller?.email" :href="`mailto:${offer.seller.email}`" class="text-secondary hover:underline">
                                <Icon name="ph:envelope-simple" class="w-3.5 h-3.5 inline -mt-px" aria-hidden="true" /> {{ offer.seller.email }}
                            </a>
                        </p>
                    </div>
                </div>
                <div class="sm:text-right space-y-1">
                    <div class="flex flex-wrap items-center gap-2 sm:justify-end">
                        <ModulesSuperadminStatusPill :variant="offerStatusVariant(offer.status)" :label="$t(offerStatusKey(offer.status))"
                            data-testid="offer-status" />
                        <button type="button" @click="thread?.focus()" data-testid="offer-write-to-seller"
                            class="inline-flex items-center gap-1.5 rounded-lg border border-[#2dbab2] bg-[#f0faf9] px-3 py-1.5 text-[12px] font-semibold text-primary hover:bg-[#2dbab2] hover:text-white transition-colors">
                            <Icon name="ph:chat-circle-text" class="w-4 h-4" aria-hidden="true" />
                            {{ $t('offers.writeToMe') }}
                        </button>
                    </div>
                    <p class="text-[12px] text-ink-muted">{{ $t('offers.sentOn', { date: formatDate(offer.sent_at) }) }}</p>
                    <p v-if="offer.status === 'sent'" class="text-[12px] text-ink-muted">
                        {{ $t('offers.expiresOn', { date: formatDate(offer.expires_at), days: daysLeft(offer.expires_at) }) }}
                    </p>
                </div>
            </div>

            <figure v-if="offer.message" class="mt-4 rounded-lg bg-[#f0faf9] border-l-4 border-[#2dbab2] px-4 py-3" data-testid="offer-message">
                <blockquote class="text-[14px] leading-relaxed text-ink-body whitespace-pre-line">{{ offer.message }}</blockquote>
                <figcaption class="mt-2 text-[12px] font-semibold text-ink">— {{ firstName }}</figcaption>
            </figure>
        </section>

        <Alert v-if="offer.status === 'expired'" type="warning" :text="$t('offers.expired')" />
        <Alert v-if="offer.changed" type="warning" :text="$t('offers.changed')" />
        <Alert v-if="offer.status === 'declined'" type="danger"
            :text="$t('offers.declinedInfo', { date: formatDate(offer.declined_at), reason: offer.decline_reason || '—' })" />

        <!-- What is offered -->
        <section v-if="offer.quote" class="bg-white border border-line rounded-xl shadow-sm" data-testid="offer-quote">
            <div class="px-5 py-4 border-b border-line">
                <h2 class="text-[13px] font-semibold text-ink">{{ $t('offers.quoteTitle', { company: offer.company?.name || '' }) }}</h2>
                <p v-if="offer.company?.cvr" class="text-[12px] text-ink-muted">{{ $t('offers.cvr', { cvr: offer.company.cvr }) }}</p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full text-[13px]">
                    <thead>
                        <tr class="text-left text-[11px] uppercase tracking-wide text-ink-muted">
                            <th class="px-5 py-2 font-semibold">{{ $t('offers.col.product') }}</th>
                            <th class="px-3 py-2 font-semibold text-right">{{ $t('offers.col.quantity') }}</th>
                            <th class="px-3 py-2 font-semibold text-right">{{ $t('offers.col.unitPrice') }}</th>
                            <th class="px-5 py-2 font-semibold text-right">{{ $t('offers.col.amount') }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="line in offer.quote.lines" :key="line.uuid" class="border-t border-surface-canvas">
                            <td class="px-5 py-2.5">
                                <p class="font-medium text-ink">{{ line.name }}</p>
                                <p v-if="line.free" class="text-[11px] text-ink-muted">{{ $t('offers.included', { count: line.free }) }}</p>
                                <p v-if="line.period_to" class="text-[11px] text-ink-muted">{{ formatDate(line.period_from) }} – {{ formatDate(line.period_to) }}</p>
                            </td>
                            <td class="px-3 py-2.5 text-right tabular-nums">{{ line.quantity }}</td>
                            <td class="px-3 py-2.5 text-right tabular-nums">
                                <template v-if="line.discount_percent > 0 && line.paid > 0">
                                    <span class="block text-[11px] text-ink-muted line-through">{{ dkk(line.list_unit_price) }}</span>
                                    <span class="block">
                                        <span class="text-[11px] font-semibold text-info-ink">−{{ percent(line.discount_percent) }} %</span>
                                        {{ dkk(line.unit_price) }}
                                    </span>
                                </template>
                                <template v-else>{{ dkk(line.unit_price) }}</template>
                            </td>
                            <td class="px-5 py-2.5 text-right tabular-nums">{{ dkk(line.amount) }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <ul class="px-5 py-4 border-t border-line space-y-1 text-[13px] sm:ml-auto sm:max-w-sm">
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
            </ul>
            <p v-if="offer.quote.prorated && offer.status === 'sent'" class="px-5 pb-4 text-[12px] text-ink-muted">
                {{ $t('offers.prorated') }}
            </p>
        </section>

        <!-- A new customer still deciding: what other care homes say (Danish quotes only) -->
        <ModulesOfferTestimonials v-if="offer.new_customer && offer.status === 'sent' && locale === OFFER_TESTIMONIALS_LOCALE" />

        <!-- Accepted: who, when, the receipt -->
        <section v-if="offer.acceptance" class="rounded-xl border border-success-line bg-success-soft p-5 text-success-ink" data-testid="offer-acceptance">
            <p class="font-semibold flex items-center gap-2">
                <Icon name="ph:seal-check" class="w-5 h-5" aria-hidden="true" />
                {{ $t('offers.acceptedBy', { name: offer.acceptance.name, date: formatDate(offer.acceptance.accepted_at) }) }}
            </p>
            <p class="text-[12px] mt-1">{{ offer.acceptance.email }} · {{ $t(`offers.role.${offer.acceptance.role}`) }}</p>
            <p v-if="offer.status !== 'awaiting_payment'" class="text-[12px] mt-2">{{ $t('offers.acceptedNext') }}</p>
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
        <section v-if="offer.can_accept && !offer.changed" class="bg-white border border-line rounded-xl shadow-sm p-5 space-y-4" data-testid="offer-accept">
            <div>
                <h2 class="text-[15px] font-semibold text-ink">{{ $t('offers.acceptTitle') }}</h2>
                <p class="text-[13px] text-ink-body mt-1">
                    {{ $t('offers.acceptOnBehalf', { name: offer.viewer?.name || offer.viewer?.email || '', company: offer.company?.name || '' }) }}
                </p>
                <p v-if="offer.setup?.pays_by_card" class="text-[13px] text-ink-body mt-1" data-testid="offer-setup-card">
                    {{ $t('offers.setupCard') }}
                </p>
            </div>

            <label class="flex items-start gap-2 text-[13px] text-ink-body">
                <input type="checkbox" v-model="acceptTerms" class="mt-0.5 rounded border-line text-accent focus:ring-accent" data-testid="offer-terms" />
                <span>
                    {{ $t('offers.terms') }}
                    <a :href="offer.terms_url" target="_blank" rel="noopener" class="text-secondary hover:underline">{{ $t('offers.termsLink') }}</a>
                </span>
            </label>

            <template v-if="needsCode">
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
                <FormButton buttonStyle="primary" :disabled="!ready || busy" @click="accept" data-testid="offer-accept-button">
                    <Icon name="ph:check-circle" class="h-4 w-4" aria-hidden="true" />
                    {{ $t('offers.accept') }}
                </FormButton>
                <FormButton v-if="!declining" buttonStyle="link" :disabled="busy" @click="declining = true" data-testid="offer-decline-open">
                    {{ $t('offers.decline') }}
                </FormButton>
            </div>
            <p class="text-[11px] text-ink-muted">{{ $t('offers.mitidLater') }}</p>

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
        </section>

    </div>

    <!-- The conversation with the seller: beside the offer on a wide screen, under it on a phone -->
    <aside class="mt-4 space-y-4" :class="dock === 'xl'
        ? 'xl:mt-0 xl:sticky xl:top-6 xl:flex xl:flex-col xl:space-y-0 xl:gap-4 xl:max-h-[calc(100vh-3rem)]'
        : 'lg:mt-0 lg:sticky lg:top-6 lg:flex lg:flex-col lg:space-y-0 lg:gap-4 lg:max-h-[calc(100vh-3rem)]'">
        <ModulesOfferMessages ref="thread" :messages="messages" mySide="customer" :posting="posting" :docked="dock"
            :hint="$t('offers.messages.customerHint', { seller: offer.seller?.name || 'CitizenOne' })"
            @send="(body: string) => emit('send', body)" />

        <!-- The price and the way to say yes, in view while the offer scrolls (wide screens only) -->
        <section v-if="summaryAction" class="hidden shrink-0 bg-white border border-line rounded-xl shadow-sm p-5"
            :class="dock === 'xl' ? 'xl:block' : 'lg:block'" data-testid="offer-summary">
            <p class="text-[12px] text-ink-muted">{{ $t('offers.total') }}</p>
            <p class="text-[22px] font-semibold text-ink tabular-nums leading-tight">{{ dkk(summaryAction === 'pay' ? offer.payment_amount : offer.quote?.total_amount) }}</p>
            <p v-if="summaryAction === 'accept'" class="text-[12px] text-ink-muted mt-1">
                {{ $t('offers.expiresOn', { date: formatDate(offer.expires_at), days: daysLeft(offer.expires_at) }) }}
            </p>
            <FormButton buttonStyle="primary" class="mt-3 w-full justify-center" @click="goTo(summaryAction)" data-testid="offer-summary-button">
                <Icon name="ph:arrow-down" class="h-4 w-4" aria-hidden="true" />
                {{ summaryAction === 'pay' ? $t('offers.payButton') : $t('offers.accept') }}
            </FormButton>
        </section>
    </aside>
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
import { avatarUrl } from '@/utils/avatar'
import { useI18n } from 'vue-i18n'
import { OFFER_TESTIMONIALS_LOCALE } from '@/composables/offerTestimonials'

const props = withDefaults(defineProps<{
    offer: any
    messages: any[]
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
}>(), {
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
    (event: 'decline', reason: string | null): void
    (event: 'send', body: string): void
    (event: 'receipt'): void
    (event: 'pay'): void
}>()

const { formatAmount } = useAmountFormatter()
const { locale } = useI18n()
const { formatDateToReadable } = useDatetimeFormatter()

const thread = ref<{ clear: () => void; focus: () => void } | null>(null)
const acceptTerms = ref(false)
const code = ref('')
const declining = ref(false)
const declineReason = ref('')
const imageFailed = ref(false)

const sellerImage = computed(() => !imageFailed.value && props.offer?.seller?.profile_image
    ? props.offer.seller.profile_image
    : avatarUrl(props.offer?.seller?.name || 'CitizenOne'))

/** What the box beside the offer leads to: accepting it, or paying for an accepted one. */
const summaryAction = computed<'accept' | 'pay' | null>(() => {
    if (props.offer?.can_accept && !props.offer?.changed && props.offer?.quote) return 'accept'
    if (props.offer?.status === 'awaiting_payment' && props.offer?.can_pay && !props.paymentOpen) return 'pay'
    return null
})

/** Brings the accept (or pay) section into view; accepting starts at the terms box. */
function goTo(action: 'accept' | 'pay') {
    const section = document.querySelector(`[data-testid="offer-${action}"]`) as HTMLElement | null
    section?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const target = section?.querySelector(action === 'accept' ? '[data-testid="offer-terms"]' : '[data-testid="offer-pay-start"]') as HTMLElement | null
    target?.focus({ preventScroll: true })
}

const firstName = computed(() => String(props.offer?.seller?.name || 'CitizenOne').trim().split(/\s+/)[0])

const ready = computed(() => props.needsCode ? canSubmitAcceptance(acceptTerms.value, code.value) : acceptTerms.value)

const dkk = (value: unknown) => formatAmount(Number(value ?? 0), 'DKK')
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
