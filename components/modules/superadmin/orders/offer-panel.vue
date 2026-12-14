<template>
    <div class="space-y-4" data-testid="offer-panel">
        <!-- Send a draft as an offer -->
        <section v-if="canSend || state.form.open" class="bg-white border border-line rounded-xl shadow-sm">
            <div class="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 class="text-[13px] font-semibold text-ink">{{ $t('superadmin.companyOrders.offer.title') }}</h3>
                    <p class="text-[12px] text-ink-muted mt-0.5">{{ $t('superadmin.companyOrders.offer.sendHint') }}</p>
                </div>
                <div v-if="!state.form.open" class="flex flex-wrap items-center gap-2">
                    <!-- The draft as the customer will see it, and as a PDF marked draft: nothing is sent -->
                    <FormButton buttonStyle="link" :disabled="busy || state.previewBusy || !previewPayload" @click="openPreview" data-testid="offer-draft-preview">
                        <Icon name="ph:eye" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('superadmin.companyOrders.offer.viewDraft') }}
                    </FormButton>
                    <FormButton buttonStyle="link" :disabled="busy" @click="receipt" data-testid="offer-draft-pdf">
                        <Icon name="ph:file-pdf" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('superadmin.companyOrders.offer.draftPdf') }}
                    </FormButton>
                    <FormButton buttonStyle="action" :disabled="busy" @click="openForm" data-testid="offer-open">
                        <Icon name="ph:paper-plane-tilt" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('superadmin.companyOrders.offer.send') }}
                    </FormButton>
                </div>
            </div>

            <div v-if="state.form.open" class="px-5 pb-5 space-y-4 border-t border-line pt-4" data-testid="offer-form">
                <fieldset>
                    <legend class="text-[12px] font-semibold text-ink mb-2">{{ $t('superadmin.companyOrders.offer.recipient') }}</legend>
                    <div class="flex flex-wrap gap-4 text-[13px] text-ink-body">
                        <label class="inline-flex items-center gap-2">
                            <input type="radio" value="admin" v-model="state.form.recipientType" class="text-accent focus:ring-accent" />
                            {{ $t('superadmin.companyOrders.offer.recipientAdmin') }}
                        </label>
                        <label class="inline-flex items-center gap-2">
                            <input type="radio" value="signatory" v-model="state.form.recipientType" class="text-accent focus:ring-accent" />
                            {{ $t('superadmin.companyOrders.offer.recipientSignatory') }}
                        </label>
                    </div>
                </fieldset>

                <div v-if="state.form.recipientType === 'admin'">
                    <FormLabel for="offer_admin" :label="$t('superadmin.companyOrders.offer.admin')" />
                    <select id="offer_admin" v-model="state.form.recipientUserUuid"
                        class="w-full sm:w-96 text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent">
                        <option value="" disabled>{{ $t('superadmin.companyOrders.offer.pickAdmin') }}</option>
                        <option v-for="admin in state.recipients" :key="admin.uuid" :value="admin.uuid">
                            {{ admin.name || admin.email }} · {{ admin.email }}
                        </option>
                    </select>
                    <p v-if="state.recipientsLoaded && !state.recipients.length" class="text-[12px] text-warning-ink mt-1">
                        {{ $t('superadmin.companyOrders.offer.noAdmins') }}
                    </p>
                    <p class="text-[11px] text-ink-muted mt-1">{{ $t('superadmin.companyOrders.offer.adminHint') }}</p>
                </div>

                <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <FormLabel for="offer_signatory_name" :label="$t('superadmin.companyOrders.offer.signatoryName')" />
                        <input id="offer_signatory_name" v-model="state.form.signatoryName" maxlength="255" autocomplete="off"
                            class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent" />
                    </div>
                    <div>
                        <FormLabel for="offer_signatory_email" :label="$t('superadmin.companyOrders.offer.signatoryEmail')" />
                        <input id="offer_signatory_email" type="email" v-model="state.form.signatoryEmail" maxlength="255" autocomplete="off"
                            class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent" />
                    </div>
                    <p class="sm:col-span-2 text-[11px] text-ink-muted">{{ $t('superadmin.companyOrders.offer.signatoryHint') }}</p>
                </div>

                <div class="w-56">
                    <FormLabel for="offer_expires" :label="$t('superadmin.companyOrders.offer.expiresOn')" />
                    <input id="offer_expires" type="date" v-model="state.form.expiresOn" :min="bounds.min" :max="bounds.max"
                        class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent" />
                    <p class="text-[11px] text-ink-muted mt-1">{{ $t('superadmin.companyOrders.offer.expiresHint', { days: MAX_EXPIRY_DAYS }) }}</p>
                </div>

                <!-- Enterprise pays by invoice: the seller may agree instalments. A card customer pays it all by card. -->
                <div v-if="order.offer_setup && !order.offer_setup.pays_by_card" class="w-56">
                    <FormLabel for="offer_installments" :label="$t('superadmin.companyOrders.offer.installments')" />
                    <select id="offer_installments" v-model="state.form.installments" data-testid="offer-installments"
                        class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent">
                        <option value="">{{ $t('superadmin.companyOrders.offer.installmentsOne') }}</option>
                        <option v-for="count in 11" :key="count" :value="String(count + 1)">{{ $t('superadmin.companyOrders.offer.installmentsCount', { count: count + 1 }) }}</option>
                    </select>
                    <p class="text-[11px] text-ink-muted mt-1">{{ $t('superadmin.companyOrders.offer.installmentsHint') }}</p>
                </div>

                <!-- Accept now, start later: an invoice customer is invoiced then, a card customer pays then -->
                <div v-if="order.offer_setup" class="w-56">
                    <FormLabel for="offer_starts_on" :label="$t('superadmin.companyOrders.offer.startsOn')" />
                    <input id="offer_starts_on" type="date" v-model="state.form.startsOn" :min="startBounds.min" :max="startBounds.max" data-testid="offer-starts-on"
                        class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent" />
                    <p class="text-[11px] text-ink-muted mt-1">{{ $t(order.offer_setup.pays_by_card ? 'superadmin.companyOrders.offer.startsOnHintCard' : 'superadmin.companyOrders.offer.startsOnHint') }}</p>
                </div>

                <!-- The seller's face on the offer: the customer sees who they are dealing with -->
                <div class="flex items-center gap-3 rounded-lg border border-line px-3 py-3" data-testid="offer-seller-card">
                    <img :src="sellerImage" :alt="me?.name || ''" @error="photoFailed = true"
                        class="w-14 h-14 shrink-0 rounded-full object-cover ring-4 ring-[#f0faf9] border border-[#2dbab2]/40" />
                    <div class="min-w-0 flex-1">
                        <p class="text-[13px] font-semibold text-ink">{{ $t('superadmin.companyOrders.offer.photoTitle') }}</p>
                        <p class="text-[12px] text-ink-muted">{{ $t('superadmin.companyOrders.offer.photoHint') }}</p>
                    </div>
                    <NuxtLink to="/superadmin/profile" class="shrink-0 text-[12px] font-semibold text-secondary hover:underline"
                        data-testid="offer-seller-profile-link">
                        <Icon name="ph:camera" class="w-4 h-4 inline -mt-px" aria-hidden="true" />
                        {{ $t(me?.profile_image ? 'superadmin.companyOrders.offer.photoChange' : 'superadmin.companyOrders.offer.photoUpload') }}
                    </NuxtLink>
                </div>

                <div>
                    <FormLabel for="offer_message" :label="$t('superadmin.companyOrders.offer.message')" />
                    <textarea id="offer_message" v-model="state.form.message" rows="4" maxlength="5000"
                        :placeholder="$t('superadmin.companyOrders.offer.messagePlaceholder')"
                        class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent resize-y"></textarea>
                </div>

                <p class="flex items-start gap-2 rounded-lg bg-accent-soft px-3 py-2 text-[12px] text-ink">
                    <Icon name="ph:info" class="w-4 h-4 mt-px flex-shrink-0" aria-hidden="true" />
                    <span>{{ $t('superadmin.companyOrders.offer.lockHint') }}</span>
                </p>

                <!-- What accepting also sets up for a company that is not an invoice customer in e-conomic yet -->
                <p v-if="setupKey" class="flex items-start gap-2 rounded-lg bg-accent-soft px-3 py-2 text-[12px] text-ink" data-testid="offer-setup">
                    <Icon name="ph:identification-card" class="w-4 h-4 mt-px flex-shrink-0" aria-hidden="true" />
                    <span>{{ $t(setupKey) }}</span>
                </p>

                <div class="flex flex-wrap gap-2">
                    <FormButton buttonStyle="action" :disabled="!previewPayload || busy || state.previewBusy" @click="openPreview" data-testid="offer-preview">
                        <Icon name="ph:eye" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('superadmin.companyOrders.offer.preview') }}
                    </FormButton>
                    <FormButton buttonStyle="primary" :disabled="!sendPayload || busy" @click="send" data-testid="offer-send">
                        <Icon name="ph:paper-plane-tilt" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('superadmin.companyOrders.offer.sendNow') }}
                    </FormButton>
                    <FormButton buttonStyle="link" :disabled="busy" @click="state.form.open = false">
                        {{ $t('superadmin.companyOrders.offer.close') }}
                    </FormButton>
                </div>
            </div>
        </section>

        <!-- An offer that went out: where it stands -->
        <section v-if="offer" class="bg-white border border-line rounded-xl shadow-sm p-5 space-y-3 text-[13px]" data-testid="offer-status">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="font-semibold text-ink">
                    {{ $t('superadmin.companyOrders.offer.statusTitle', { version: offer.version }) }}
                </h3>
                <ModulesSuperadminStatusPill :variant="orderStatusVariant(order.status)" :label="$t(orderStatusKey(order.status))" />
            </div>

            <dl class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                <div>
                    <dt class="text-[11px] uppercase tracking-wide text-ink-muted">{{ $t('superadmin.companyOrders.offer.sentBy') }}</dt>
                    <dd class="text-ink">{{ offer.sent_by?.name || offer.sent_by?.email || '—' }} · {{ formatDate(offer.sent_at) }}</dd>
                </div>
                <div v-if="offer.installments" data-testid="offer-status-installments">
                    <dt class="text-[11px] uppercase tracking-wide text-ink-muted">{{ $t('superadmin.companyOrders.offer.payment') }}</dt>
                    <dd class="text-ink">{{ $t('superadmin.companyOrders.offer.installmentsCount', { count: offer.installments }) }}</dd>
                </div>
                <div v-if="offer.starts_on" data-testid="offer-status-starts-on">
                    <dt class="text-[11px] uppercase tracking-wide text-ink-muted">{{ $t('offers.payment.start') }}</dt>
                    <dd class="text-ink">{{ formatDay(offer.starts_on) }}</dd>
                </div>
                <div>
                    <dt class="text-[11px] uppercase tracking-wide text-ink-muted">{{ $t('superadmin.companyOrders.offer.recipient') }}</dt>
                    <dd class="text-ink">
                        {{ offer.recipient?.name || '—' }}
                        <span v-if="offer.recipient?.email" class="text-ink-muted">· {{ offer.recipient.email }}</span>
                        <span class="block text-[11px] text-ink-muted">
                            {{ $t(offer.recipient_type === 'signatory' ? 'superadmin.companyOrders.offer.recipientSignatory' : 'superadmin.companyOrders.offer.recipientAdmin') }}
                        </span>
                    </dd>
                </div>
                <div v-if="!offer.acceptance">
                    <dt class="text-[11px] uppercase tracking-wide text-ink-muted">{{ $t('superadmin.companyOrders.offer.expires') }}</dt>
                    <dd class="text-ink" data-testid="offer-expires">
                        {{ formatDate(offer.expires_at) }}
                        <span v-if="order.status === 'sent'" class="text-ink-muted">· {{ $t('superadmin.companyOrders.offer.daysLeft', { days: daysLeft(offer.expires_at) }) }}</span>
                    </dd>
                </div>
                <div v-if="!offer.acceptance">
                    <dt class="text-[11px] uppercase tracking-wide text-ink-muted">{{ $t('superadmin.companyOrders.offer.viewed') }}</dt>
                    <dd class="text-ink" data-testid="offer-viewed">
                        <template v-if="offer.viewed_at">
                            {{ formatDate(offer.viewed_at) }}
                            <span class="block text-[11px] text-ink-muted">
                                {{ $t(offer.view_count > 1 ? 'superadmin.companyOrders.offer.viewedMany' : 'superadmin.companyOrders.offer.viewedOnce',
                                    { count: offer.view_count, date: formatDate(offer.last_viewed_at) }) }}
                            </span>
                        </template>
                        <!-- The signatory asked for a code but never got in: worth a call. -->
                        <template v-else-if="offer.link_opened_at">
                            <span class="text-warning-ink">{{ $t('superadmin.companyOrders.offer.linkOpened', { date: formatDate(offer.link_opened_at) }) }}</span>
                        </template>
                        <template v-else>{{ $t('superadmin.companyOrders.offer.notViewed') }}</template>
                        <span v-if="offer.unviewed_reminded_at" class="block text-[11px] text-ink-muted">
                            {{ $t('superadmin.companyOrders.offer.unviewedReminded', { date: formatDate(offer.unviewed_reminded_at) }) }}
                        </span>
                    </dd>
                </div>
            </dl>

            <p v-if="offer.message" class="rounded-lg bg-surface-canvas px-3 py-2 whitespace-pre-line text-ink-body">{{ offer.message }}</p>
            <FormButton v-if="!offer.acceptance" buttonStyle="link" class="!px-0 !py-1" :disabled="busy" @click="receipt" data-testid="offer-download">
                <Icon name="ph:file-pdf" class="h-4 w-4" aria-hidden="true" />
                {{ $t('offers.download') }}
            </FormButton>

            <Alert v-if="order.status === 'declined'" type="danger"
                :text="$t('superadmin.companyOrders.offer.declined', { date: formatDate(offer.declined_at), reason: offer.decline_reason || '—' })" />

            <div v-if="offer.acceptance" class="rounded-lg bg-success-soft border border-success-line px-3 py-2 text-success-ink" data-testid="offer-acceptance">
                <p class="font-semibold">
                    {{ $t('superadmin.companyOrders.offer.accepted', { name: offer.acceptance.name, date: formatDate(offer.acceptance.accepted_at) }) }}
                </p>
                <p class="text-[12px]">
                    {{ offer.acceptance.email }} · {{ $t(`offers.role.${offer.acceptance.role}`) }} · {{ $t('superadmin.companyOrders.offer.acceptedVersion', { version: offer.acceptance.version }) }}
                </p>
                <FormButton buttonStyle="link" class="!px-0 !py-1" :disabled="busy" @click="receipt" data-testid="offer-receipt">
                    <Icon name="ph:file-pdf" class="h-4 w-4" aria-hidden="true" />
                    {{ $t('offers.receipt') }}
                </FormButton>
            </div>

            <!-- Extend or take back -->
            <div v-if="canManage && ['sent', 'expired'].includes(order.status)" class="pt-2 border-t border-line flex flex-wrap items-end gap-3">
                <div class="w-48">
                    <FormLabel for="offer_extend" :label="$t('superadmin.companyOrders.offer.extendTo')" />
                    <input id="offer_extend" type="date" v-model="state.extendOn" :min="bounds.min" :max="bounds.max"
                        class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent" />
                </div>
                <FormButton buttonStyle="action" :disabled="!expiryValid(state.extendOn) || busy" @click="extend" data-testid="offer-extend">
                    <Icon name="ph:clock-clockwise" class="h-4 w-4" aria-hidden="true" />
                    {{ $t('superadmin.companyOrders.offer.extend') }}
                </FormButton>
            </div>
            <div v-if="canManage && ['sent', 'expired', 'declined'].includes(order.status)" class="flex flex-wrap gap-2">
                <FormButton buttonStyle="danger" :disabled="busy" @click="state.withdrawOpen = true" data-testid="offer-withdraw">
                    {{ $t('superadmin.companyOrders.offer.withdraw') }}
                </FormButton>
            </div>
        </section>

        <ModulesOfferChanges v-if="order.previous" :previous="order.previous" />

        <ModulesOfferMessages v-if="offer" ref="thread" :messages="state.messages" mySide="seller" :canPost="canManage"
            :posting="state.posting" :hint="$t('superadmin.companyOrders.offer.messagesHint')" @send="postMessage" />

        <!-- Before sending: the customer's own page, read-only -->
        <Modal size="4xl" :show="!!state.preview" :title="$t('superadmin.companyOrders.offer.previewTitle')" @close="state.preview = null">
            <template #modal-body>
                <div v-if="state.preview" class="bg-surface-canvas -mx-8 px-8 py-6 -my-6" data-testid="offer-preview-modal">
                    <ModulesOfferView :offer="state.preview" :messages="[]" preview dock="xl" />
                    <div class="mt-6 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
                        <FormButton buttonStyle="link" @click="state.preview = null">{{ $t('superadmin.companyOrders.offer.previewBack') }}</FormButton>
                        <FormButton v-if="!state.form.open" buttonStyle="action" @click="state.preview = null; openForm()" data-testid="offer-preview-open-form">
                            {{ $t('superadmin.companyOrders.offer.send') }}
                        </FormButton>
                        <FormButton v-else buttonStyle="primary" :disabled="!sendPayload || busy" @click="sendFromPreview" data-testid="offer-preview-send">
                            <Icon name="ph:paper-plane-tilt" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('superadmin.companyOrders.offer.sendNow') }}
                        </FormButton>
                    </div>
                    <p v-if="state.form.open && !sendPayload" class="mt-2 text-right text-[12px] text-ink-muted">{{ $t('superadmin.companyOrders.offer.previewNoRecipient') }}</p>
                </div>
            </template>
        </Modal>

        <DialogConfirmation :isModalOpen="state.withdrawOpen" :title="$t('superadmin.companyOrders.offer.withdraw')"
            :message="$t('superadmin.companyOrders.offer.withdrawConfirm')" :confirmLabel="$t('superadmin.companyOrders.offer.withdraw')"
            @close="state.withdrawOpen = false" @confirm="withdraw" />
    </div>
</template>

<script setup lang="ts">
/**
 * Tilbud i CitizenOne, the seller's side of an order: send the draft to the
 * customer as an offer, follow it, extend it, take it back, and talk about it.
 * The order itself (lines, discount, term) is edited on the page around this.
 */
import { useI18n } from 'vue-i18n'
import { companyOrderService } from '@/components/api/superadmin/CompanyOrderService'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { orderCanComplete, orderStatusKey, orderStatusVariant } from '@/composables/superadminOrder'
import {
    MAX_EXPIRY_DAYS,
    daysLeft,
    downloadBlob,
    expiryBounds,
    expiryValid,
    offerSetupKey,
    offerStartBounds,
    previewOfferPayload,
    sendOfferPayload,
    type RecipientType,
} from '@/composables/customerOffer'
import { useUserStore } from '@/store/user'
import { avatarUrl } from '@/utils/avatar'

const props = defineProps<{
    order: any
    companyUuid: string
    canManage: boolean
}>()

const emit = defineEmits<{ (event: 'update', order: any): void }>()

const { t, locale } = useI18n()
const { formatDateToReadable } = useDatetimeFormatter()
const { successAlert, errorAlert } = useAlert()

const { refresh: refreshOfferMessageCount } = useOfferMessageCount()
const bounds = expiryBounds()
const thread = ref<{ clear: () => void } | null>(null)

const state = reactive({
    saving: false,
    posting: false,
    withdrawOpen: false,
    preview: null as any,
    previewBusy: false,
    recipients: [] as { uuid: string; name: string; email: string }[],
    recipientsLoaded: false,
    messages: [] as any[],
    extendOn: bounds.default,
    form: {
        open: false,
        recipientType: 'admin' as RecipientType,
        recipientUserUuid: '',
        signatoryName: '',
        signatoryEmail: '',
        expiresOn: bounds.default,
        message: '',
        installments: '',
        startsOn: '',
    },
})

// A later start: from tomorrow, within a year (as the server allows).
const startBounds = offerStartBounds()
const formatDay = (value?: string | null) => value ? new Date(`${value}T12:00:00`).toLocaleDateString(locale.value === 'en' ? 'en-GB' : 'da-DK', { day: 'numeric', month: 'long', year: 'numeric' }) : ''

const userStore = useUserStore()
const me = computed<any>(() => userStore.getUser)
const photoFailed = ref(false)
const sellerImage = computed(() => !photoFailed.value && me.value?.profile_image
    ? me.value.profile_image
    : avatarUrl(me.value?.name || 'CitizenOne'))

const offer = computed(() => props.order?.offer ?? null)
const setupKey = computed(() => offerSetupKey(props.order?.offer_setup))
const busy = computed(() => state.saving)
const canSend = computed(() => props.canManage
    && props.order?.status === 'draft'
    && !props.order?.company_refusal
    && orderCanComplete(props.order))
const sendPayload = computed(() => sendOfferPayload(state.form))
const previewPayload = computed(() => previewOfferPayload(state.form))

// The offer as the customer will see it, from the form as it stands.
async function openPreview() {
    const payload = previewPayload.value
    if (!payload) return
    state.previewBusy = true
    try {
        const response = await companyOrderService.previewOffer(props.order.uuid, payload)
        state.preview = response?.data ?? null
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companyOrders.saveFailed'))
    }
    state.previewBusy = false
}

async function sendFromPreview() {
    state.preview = null
    await send()
}

const formatDate = (value?: string | null) => value ? formatDateToReadable(value) : '—'

async function openForm() {
    state.form.open = true
    // A resend keeps who it went to last time.
    if (offer.value?.recipient_type === 'signatory') {
        state.form.recipientType = 'signatory'
        state.form.signatoryName = offer.value.recipient?.name ?? ''
        state.form.signatoryEmail = offer.value.recipient?.email ?? ''
    }
    if (state.recipientsLoaded) return
    try {
        const response = await companyOrderService.offerRecipients(props.companyUuid)
        state.recipients = response?.data ?? []
        if (state.recipients.length === 1 && !state.form.recipientUserUuid) state.form.recipientUserUuid = state.recipients[0].uuid
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companyOrders.loadFailed'))
    }
    state.recipientsLoaded = true
}

async function run(call: () => Promise<any>, success?: string): Promise<boolean> {
    state.saving = true
    try {
        const response = await call()
        if (response?.data) emit('update', response.data)
        if (success) successAlert(`${t('alert.success')}!`, success)
        return true
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companyOrders.saveFailed'))
        return false
    } finally {
        state.saving = false
    }
}

async function send() {
    const payload = sendPayload.value
    if (!payload) return
    if (await run(() => companyOrderService.sendOffer(props.order.uuid, payload), t('superadmin.companyOrders.offer.sent'))) {
        state.form.open = false
        state.form.message = ''
        await loadMessages()
    }
}

function extend() {
    run(() => companyOrderService.extendOffer(props.order.uuid, state.extendOn), t('superadmin.companyOrders.offer.extended'))
}

function withdraw() {
    state.withdrawOpen = false
    run(() => companyOrderService.withdrawOffer(props.order.uuid), t('superadmin.companyOrders.offer.withdrawn'))
}

async function receipt() {
    state.saving = true
    try {
        downloadBlob(await companyOrderService.offerReceipt(props.order.uuid), `${props.order.offer?.acceptance ? 'tilbud-kvittering' : (props.order.status === 'draft' ? 'tilbud-kladde' : 'tilbud')}-${props.order.uuid.slice(0, 8)}.pdf`)
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companyOrders.loadFailed'))
    }
    state.saving = false
}

async function loadMessages() {
    if (!offer.value) return
    try {
        const response = await companyOrderService.offerMessages(props.order.uuid)
        state.messages = response?.data ?? []
        refreshOfferMessageCount()
    } catch {
        // The thread is secondary to the order; the page still works without it.
    }
}

async function postMessage(body: string) {
    state.posting = true
    try {
        const response = await companyOrderService.postOfferMessage(props.order.uuid, body)
        state.messages = response?.data ?? state.messages
        thread.value?.clear()
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companyOrders.saveFailed'))
    }
    state.posting = false
}

watch(() => offer.value?.version, () => loadMessages())
onMounted(loadMessages)
</script>
