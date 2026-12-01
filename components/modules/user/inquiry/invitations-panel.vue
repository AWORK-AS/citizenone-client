<template>
    <div>
        <div class="mb-3 flex items-center justify-between gap-3">
            <p class="text-sm font-semibold text-gray-900">
                {{ $t('inquiryInvitations.title') }}
            </p>
            <NuxtLink :to="`/inquiries/${inquiryUuid}/match`"
                class="text-[13px] font-semibold text-secondary hover:underline">
                {{ $t('consultantMatch.start') }}
            </NuxtLink>
        </div>

        <!-- How a consultant hears about it, the question coordinators ask. -->
        <p class="mb-2 text-[12px] text-slate-500">{{ $t('inquiryInvitations.howToldHelp') }}</p>

        <p v-if="!state.invitations.length" class="text-[13px] text-slate-400">
            {{ $t('inquiryInvitations.empty') }}
        </p>

        <div v-for="invitation in state.invitations" :key="invitation.uuid"
            class="flex flex-wrap items-center gap-3 border-t border-surface-100 py-2.5 first:border-t-0">
            <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                    <!-- Straight to her profile, in a new tab so the case stays open. -->
                    <NuxtLink v-if="invitation.consultant?.uuid" :to="`/employees/${invitation.consultant.uuid}/consultant-profile`"
                        target="_blank" rel="noopener" :title="$t('consultantMatch.openProfile')"
                        class="text-[13px] font-semibold text-slate-800 hover:text-secondary hover:underline">
                        {{ consultantName(invitation) }}
                    </NuxtLink>
                    <p v-else class="text-[13px] font-semibold text-slate-800">{{ consultantName(invitation) }}</p>
                    <!-- Pay, for the margin on the case: only sent to those who read HR data. -->
                    <span v-if="invitation.consultant?.hourly_rate !== null && invitation.consultant?.hourly_rate !== undefined"
                        class="rounded-full bg-surface-100 px-2 py-px text-[11px] font-bold tabular-nums text-slate-600">
                        {{ $t('consultantMatch.hourlyRate', { amount: money(invitation.consultant.hourly_rate) }) }}
                    </span>
                    <!-- Marked or left since they were asked. Without contact_status (an
                         older backend) only the archived badge shows, as before. -->
                    <span v-if="isDoNotContact(invitation)" :title="$t('inquiryInvitations.cannotBeChosen')"
                        class="rounded-full bg-[#fbe9e5] px-2 py-px text-[11px] font-bold text-[#c0442c]">
                        {{ $t('consultantProfile.contact.statuses.do_not_contact') }}
                    </span>
                    <span v-else-if="invitation.consultant?.contact_status === 'terminated'"
                        class="rounded-full bg-slate-200 px-2 py-px text-[11px] font-bold text-slate-700">
                        {{ $t('consultantProfile.contact.statuses.terminated') }}
                    </span>
                    <span v-else-if="invitation.consultant?.is_archived" :title="$t('consultantMatch.archivedHint')"
                        class="rounded-full bg-surface-100 px-2 py-px text-[11px] font-bold text-slate-600">
                        {{ $t('consultantMatch.archived') }}
                    </span>
                    <!-- Asked, but nothing reached them: no mail, app notice or SMS. Not
                         once chosen: the choice is made, even if they were archived again. -->
                    <span v-if="isNotReached(invitation) && !invitation.is_selected"
                        :title="$t('inquiryInvitations.notReachedHint')"
                        class="rounded-full bg-[#fdf3df] px-2 py-px text-[11px] font-bold text-[#8a6208]">
                        {{ invitation.notified_via && !invitation.notified_via.skipped ? $t('inquiryInvitations.notReached') : $t('inquiryInvitations.contactDirectly') }}
                    </span>
                    <span class="rounded-full px-2 py-px text-[11px] font-bold" :class="statusClass(invitation.status)">
                        {{ $t('inquiryInvitations.statuses.' + invitation.status) }}
                    </span>
                    <span v-if="invitation.is_selected"
                        class="rounded-full bg-[#e6f6ee] px-2 py-px text-[11px] font-bold text-[#177a53]">
                        {{ $t('inquiryInvitations.selected') }}
                    </span>
                </div>
                <p class="mt-0.5 text-[11px] text-slate-400">{{ trail(invitation) }}</p>
                <!-- Konsulentprofiltekst: her competences without opening the profile. -->
                <p v-if="invitation.consultant?.profile_text"
                    class="mt-1 line-clamp-3 whitespace-pre-line text-[12px] text-slate-600"
                    :title="invitation.consultant.profile_text">
                    {{ invitation.consultant.profile_text }}
                </p>
                <p v-if="invitation.note" class="mt-0.5 text-[12px] text-slate-500">{{ invitation.note }}</p>
            </div>

            <div class="flex items-center gap-2">
                <!-- A coordinator can record an answer given over the phone, which
                     is why these are here and not only on the consultant's own
                     screen. -->
                <template v-if="canManage && invitation.status === 'invited'">
                    <FormButton type="button" buttonStyle="action" @click="openAnswer(invitation, 'interested')">
                        {{ $t('inquiryInvitations.markInterested') }}
                    </FormButton>
                    <FormButton type="button" buttonStyle="cancel" @click="openAnswer(invitation, 'declined')">
                        {{ $t('inquiryInvitations.markDeclined') }}
                    </FormButton>
                </template>
                <Tooltip v-if="canManage && !invitation.is_selected && invitation.status !== 'declined' && canBeChosen(invitation)"
                    :text="$t('inquiryInvitations.select')">
                    <FormButton type="button" buttonStyle="primary" @click="openSelect(invitation)">
                        {{ $t('inquiryInvitations.select') }}
                    </FormButton>
                </Tooltip>
            </div>
        </div>

        <!-- Registering an answer the consultant gave over the phone, with an
             optional note of what was said. -->
        <Modal size="sm" :title="$t('inquiryInvitations.answerTitle', { name: state.answering ? consultantName(state.answering) : '' })"
            :show="state.answering !== null" @close="state.answering = null">
            <template #modal-body>
                <div class="space-y-3">
                    <p class="text-[13px] text-slate-600">
                        {{ $t('inquiryInvitations.answerHint') }}
                        <span class="rounded-full px-2 py-px text-[11px] font-bold" :class="statusClass(state.answerStatus)">
                            {{ $t('inquiryInvitations.statuses.' + state.answerStatus) }}
                        </span>
                    </p>
                    <div class="space-y-1">
                        <FormLabel for="invitation_answer_note" :label="$t('inquiryInvitations.answerNote')" />
                        <FormTextArea id="invitation_answer_note" name="invitation_answer_note"
                            :placeholder="$t('inquiryInvitations.answerNotePlaceholder')" :rows="2"
                            v-model="state.answerNote" />
                    </div>
                    <div class="flex justify-end gap-2 pt-2">
                        <FormButton type="button" buttonStyle="cancel" @click="state.answering = null">{{ $t('cancel') }}</FormButton>
                        <FormButton type="button" buttonStyle="primary" :disabled="state.isSaving" @click="confirmAnswer">
                            {{ $t('inquiryInvitations.answerSave') }}
                        </FormButton>
                    </div>
                </div>
            </template>
        </Modal>

        <!-- Choosing the consultant, with what they may register on the case
             (optional; carried to the indsats when the inquiry is won). -->
        <Modal size="md" :title="$t('inquiryInvitations.selectTitle', { name: state.selecting ? consultantName(state.selecting) : '' })"
            :show="state.selecting !== null" @close="state.selecting = null">
            <template #modal-body>
                <div class="space-y-3">
                    <template v-if="canManageRules">
                        <p class="text-[13px] text-slate-600">{{ $t('registrationRules.consultants.forSelectedHint') }}</p>
                        <ModulesUserRegistrationRulesUserRuleFields v-model="state.ruleDraft" idPrefix="select-rule" />
                    </template>
                    <div class="flex justify-end gap-2 pt-2">
                        <FormButton type="button" buttonStyle="cancel" @click="state.selecting = null">{{ $t('cancel') }}</FormButton>
                        <FormButton type="button" buttonStyle="primary" :disabled="state.isSaving" @click="confirmSelect">
                            {{ $t('inquiryInvitations.select') }}
                        </FormButton>
                    </div>
                </div>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import { inquiryConsultantInvitationService } from '@/components/api/user/InquiryConsultantInvitationService'
import {
    registrationRuleService,
    fromUserRuleDraft,
    toUserRuleDraft,
    userRuleIsSet,
    type UserRuleDraft,
} from '@/components/api/user/RegistrationRuleService'
import { useAlert } from '@/composables/alert'
import { usePermissions } from '@/composables/usePermissions'
import { useI18n } from 'vue-i18n'
import { notifiedChannels } from '@/utils/consultantNotifiedVia'

const { errorAlert } = useAlert()
const { t } = useI18n()
const { formatDateToReadable } = useDatetimeFormatter()

const props = defineProps({
    inquiryUuid: {
        type: String,
        required: true,
    },
})

const state = reactive({
    invitations: [] as any[],
    selecting: null as any,
    answering: null as any,
    answerStatus: 'interested' as 'interested' | 'declined',
    answerNote: '',
    ruleDraft: toUserRuleDraft(null) as UserRuleDraft,
    isSaving: false,
})

const { isAtLeast, can } = usePermissions()
// Choosing the consultant, and recording an answer they gave over the phone:
// Manager and above, or a role given the right, as the server checks it.
// Without the right in the payload this is Manager only.
const canManage = computed(() => isAtLeast('Manager') || can('manage_inquiry_invitations'))
// Setting what a consultant may register is its own right; without it the
// consultant is chosen with no rule of their own.
const canManageRules = computed(() => isAtLeast('Admin') || can('manage_registration_rules'))

onMounted(() => {
    fetchInvitations()
})

watch(() => props.inquiryUuid, () => fetchInvitations())

function money(value: number | string) {
    return Number(value).toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function consultantName(invitation: any) {
    const c = invitation.consultant ?? {}

    return `${c.firstname ?? ''} ${c.lastname ?? ''}`.trim() || t('inquiryInvitations.unknownConsultant')
}

// The backend refuses to put them on the case, so the button is not offered.
function isDoNotContact(invitation: any) {
    return invitation.consultant?.contact_status === 'do_not_contact'
}

// Marked since they were asked, or left: the backend refuses either (409).
function canBeChosen(invitation: any) {
    return !isDoNotContact(invitation) && invitation.consultant?.contact_status !== 'terminated'
}

// Recorded since invitations note how the consultant was told. An older
// invitation has no record, so an inactive consultant counts as not reached,
// as before.
function isNotReached(invitation: any) {
    if (!invitation.notified_via) return invitation.consultant?.contact_status === 'inactive'

    return notifiedChannels(invitation.notified_via).length === 0
}

function toldVia(invitation: any) {
    const channels = notifiedChannels(invitation.notified_via)

    return channels.length
        ? t('inquiryInvitations.toldVia', { channels: channels.map((c) => t('inquiryInvitations.channels.' + c)).join(', ') })
        : ''
}

function statusClass(status: string) {
    if (status === 'interested') return 'bg-[#e6f6ee] text-[#177a53]'
    if (status === 'declined') return 'bg-[#fbe9e5] text-[#c0442c]'

    return 'bg-surface-100 text-slate-500'
}

function trail(invitation: any) {
    const askedBy = invitation.invited_by
        ? `${invitation.invited_by.firstname ?? ''} ${invitation.invited_by.lastname ?? ''}`.trim()
        : ''
    // Named only when someone else registered it. Without answered_on_behalf
    // (an older backend) whoever recorded it is named, as before.
    const answeredBy = invitation.responded_by && invitation.answered_on_behalf !== false
        ? `${invitation.responded_by.firstname ?? ''} ${invitation.responded_by.lastname ?? ''}`.trim()
        : ''

    return [
        askedBy ? t('inquiryInvitations.askedBy', { name: askedBy }) : '',
        invitation.created_at ? formatDateToReadable(invitation.created_at) : '',
        toldVia(invitation),
        // Who recorded the answer matters: an answer taken over the phone is not
        // the same as the consultant answering themselves.
        answeredBy ? t('inquiryInvitations.answeredBy', { name: answeredBy }) : '',
    ].filter(Boolean).join(' · ')
}

async function fetchInvitations() {
    try {
        const response = await inquiryConsultantInvitationService.getForInquiry(props.inquiryUuid)
        state.invitations = response?.data ?? []
    } catch (_) {
        state.invitations = []
    }
}

function openAnswer(invitation: any, status: 'interested' | 'declined') {
    state.answerStatus = status
    state.answerNote = ''
    state.answering = invitation
}

async function confirmAnswer() {
    const invitation = state.answering
    if (!invitation) return
    state.isSaving = true
    try {
        await inquiryConsultantInvitationService.respond(invitation.uuid, state.answerStatus, state.answerNote.trim() || undefined)
        state.answering = null
        await fetchInvitations()
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('inquiryInvitations.failed'))
    }
    state.isSaving = false
}

function openSelect(invitation: any) {
    state.ruleDraft = toUserRuleDraft(null)
    state.selecting = invitation
}

// The choice first; then the consultant's own rule, when one was given. A
// refused rule leaves the choice made and says so.
async function confirmSelect() {
    const invitation = state.selecting
    if (!invitation) return
    state.isSaving = true
    try {
        await inquiryConsultantInvitationService.select(invitation.uuid)
        const rule = fromUserRuleDraft(state.ruleDraft)
        if (canManageRules.value && userRuleIsSet(rule) && invitation.consultant?.uuid) {
            try {
                await registrationRuleService.saveUserRule('inquiry', props.inquiryUuid, invitation.consultant.uuid, rule)
            } catch (error: any) {
                errorAlert(t('alert.warning'), error?.message ?? t('registrationRules.saveFailed'))
            }
        }
        state.selecting = null
        await fetchInvitations()
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('inquiryInvitations.failed'))
    }
    state.isSaving = false
}
</script>
