<template>
    <div :class="props.inline && 'flex h-full min-h-0 flex-col'">
        <!-- Inline (/messages/new): the form opens beside the chat list like a conversation,
             the same way Mail opens a new mail in the reading pane. Popup elsewhere. -->
        <component :is="props.inline ? InlinePane : Modal" size="md" :title="$t('messages.newConversation')"
            :show="props.isModalOpen" @close="closeModal">
            <template #modal-body>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <Alert type="danger" :text="state?.error?.message" class="mb-4"
                        v-if="state.error?.message && state.error.message.length > 0 && !state.error?.errors" />
                    <form @submit.prevent="sendMessage">
                        <div v-if="!props.inline" class="flex items-start gap-3 mb-5">
                            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary">
                                <Icon name="ph:chats-circle" class="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div class="min-w-0">
                                <h3 class="text-sm font-semibold text-gray-900">{{ $t('messages.startTheConversation') }}</h3>
                                <p class="text-xs text-gray-500">{{ $t('messages.recipientsHint') }}</p>
                            </div>
                        </div>

                        <div class="space-y-4">
                            <!-- Colleagues and citizens are picked from two separate lists, never one
                                 mixed dropdown, so sensitive information meant for a colleague is not
                                 sent to a citizen by mistake. Only offered when there are citizens to
                                 write to; otherwise it is colleagues, as before. -->
                            <div class="space-y-1" v-if="hasCitizens">
                                <FormLabel for="recipient_type" :label="$t('messages.recipientType')" />
                                <div id="recipient_type" role="radiogroup" :aria-label="$t('messages.recipientType')"
                                    class="grid grid-cols-2 gap-2" data-testid="chat-recipient-type">
                                    <button v-for="option in recipientTypes" :key="option.value" type="button" role="radio"
                                        :aria-checked="state.recipientType === option.value"
                                        :data-testid="`chat-recipient-type-${option.value}`"
                                        @click="setRecipientType(option.value)"
                                        :class="['flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors',
                                            state.recipientType === option.value
                                                ? (option.value === 'citizens' ? 'border-amber-500 bg-amber-50 text-amber-900' : 'border-primary bg-primary-50 text-primary')
                                                : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300']">
                                        <Icon :name="option.icon" class="h-4 w-4" aria-hidden="true" />
                                        {{ option.label }}
                                    </button>
                                </div>
                            </div>

                            <!-- Roadmap #501: a group chat linked to a department or an
                                 employee group. Its members follow the department or
                                 group, so no recipients are picked by hand. -->
                            <div class="space-y-2" v-if="canLink" data-testid="chat-link">
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                <span id="link_target_label" class="text-sm font-medium text-slate-700">{{ $t('messages.linkedChat.linkTo') }}</span>
                                <div id="link_target" role="radiogroup" aria-labelledby="link_target_label" class="inline-flex rounded-lg bg-surface-100 p-1">
                                    <button v-for="option in linkTargets" :key="option.value" type="button" role="radio"
                                        :aria-checked="state.link.target === option.value"
                                        :data-testid="`chat-link-${option.value}`"
                                        @click="setLinkTarget(option.value)"
                                        :class="['rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                                            state.link.target === option.value
                                                ? 'bg-white text-primary shadow-sm'
                                                : 'text-slate-500 hover:text-slate-800']">
                                        {{ option.label }}
                                    </button>
                                </div>
                                </div>
                                <template v-if="isLinked">
                                    <FormSelect id="link_uuid" :options="linkOptions" v-model="state.link.uuid"
                                        :placeholder="state.link.target === 'department' ? $t('messages.linkedChat.chooseDepartment') : $t('messages.linkedChat.chooseGroup')"
                                        data-testid="chat-link-select" />
                                    <FormError :error="state?.error?.errors?.department_uuid?.[0] || state?.error?.errors?.employee_group_uuid?.[0]" />
                                    <p class="text-xs text-gray-500" data-testid="chat-link-hint">
                                        {{ $t('messages.linkedChat.createHint') }}
                                    </p>
                                </template>
                            </div>

                            <div class="space-y-1" v-if="!isLinked">
                                <FormLabel for="receivers" :label="receiversLabel" />
                                <FormSelectMultiple id="receivers" :key="`multi-${state.recipientType}`" :options="receiverOptions"
                                    :placeholder="receiversPlaceholder"
                                    v-model="state.formChat.receivers"
                                    v-if="userStore.getUser?.company?.group_chat_enabled" />
                                <FormSelect id="receivers" :key="`single-${state.recipientType}`" :options="receiverOptions"
                                    :placeholder="receiversPlaceholder"
                                    v-model="state.formChat.receivers" v-else />
                                <FormError :error="v$?.formChat?.receivers?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.receiver_uuid?.[0]" />
                            </div>

                            <!-- Writing to a whole employee group: picking one fills the
                                 recipients with its members, which stays editable
                                 afterwards, so the group is a shortcut and not a
                                 second kind of conversation. -->
                            <div class="space-y-1" v-if="!isLinked && userStore.getUser?.company?.group_chat_enabled && state.recipientType === 'employees'">
                                <button v-if="!state.showGroupPicker && !state.formChat.employeeGroups.length" type="button" data-testid="chat-add-group"
                                    class="-mt-1 inline-flex items-center gap-1.5 rounded-md px-1 py-0.5 text-sm font-medium text-primary hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                    @click="state.showGroupPicker = true">
                                    <Icon name="ph:users-three" class="h-4 w-4" aria-hidden="true" />
                                    {{ $t('messages.addWholeGroup') }}
                                </button>
                                <template v-else>
                                <FormLabel for="employee_groups" :label="$t('messages.employeeGroups')" />
                                <FormSelectMultiple id="employee_groups" :options="state.options.employeeGroups"
                                    :placeholder="$t('messages.selectEmployeeGroups')"
                                    v-model="state.formChat.employeeGroups" />
                                <p class="text-xs text-gray-500">{{ $t('messages.employeeGroupsHint') }}</p>
                                </template>
                            </div>

                            <!-- Said once more before sending: the message goes to a citizen, not a colleague. -->
                            <div v-if="state.recipientType === 'citizens'" role="note" data-testid="chat-citizen-warning"
                                class="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900">
                                <Icon name="ph:warning" class="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                                <span>{{ $t('messages.citizenRecipientWarning') }}</span>
                            </div>

                            <div class="space-y-1">
                                <FormLabel for="subject" :label="isLinked ? $t('messages.linkedChat.nameOptional') : $t('messages.subjectOptional')" />
                                <FormTextField id="subject" name="subject"
                                    :placeholder="$t('messages.subjectPlaceholder')" v-model="state.formChat.subject" />
                                <FormError :error="state?.error?.errors?.subject?.[0]" />
                            </div>

                            <div class="space-y-1" v-if="!isLinked">
                                <FormLabel for="message" :label="$t('messages.message')" />
                                <div class="rounded-xl border border-gray-200 bg-white transition-shadow focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
                                <FormTextArea id="message" name="message" :placeholder="$t('messages.messagePlaceholder')" :rows="props.inline ? 7 : 4"
                                    class="!border-0 !ring-0 !rounded-b-none" v-model="state.formChat.message" @keydown="handleKeydown" />
                                <div class="flex flex-wrap items-start gap-x-3 gap-y-1 border-t border-gray-100 px-2 py-1.5">
                                    <!-- Same quick replies as in an ongoing chat, so a conversation can open with one. -->
                                    <ModulesUserMessagesTemplatePicker class="-ml-2" @select="appendTemplate" />
                                    <FormError :error="v$?.formChat?.message?.$errors[0]?.$message.toString()" />
                                    <ModulesCitizenMessagesAttachmentPicker v-if="!isLinked" v-model="state.formChat.files" class="pt-1.5" />
                                    <span class="ml-auto pt-2 text-[11px] text-gray-400">{{ $t('messages.sendHint') }}</span>
                                </div>
                                </div>
                                <FormError :error="attachmentError" />
                                <FormError :error="state?.error?.errors?.message?.[0]" />
                            </div>

                        </div>

                        <div class="mt-6 flex items-center justify-end gap-2" :class="props.inline && 'sticky bottom-0 -mx-6 border-t border-gray-100 bg-white px-6 py-3'">
                            <button type="button" @click="closeModal"
                                class="px-4 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors">
                                {{ $t('cancel') }}
                            </button>
                            <button type="submit" :disabled="!canSend"
                                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-primary hover:bg-primary-600 shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                                <Icon v-if="!state.isSending" :name="isLinked ? 'ph:link' : 'ph:paper-plane-tilt'" class="h-4 w-4" aria-hidden="true" />
                                <Icon v-else name="ph:circle-notch" class="h-4 w-4 animate-spin" aria-hidden="true" />
                                {{ isLinked ? $t('messages.linkedChat.create') : $t('messages.send') }}
                            </button>
                        </div>
                    </form>
                </LoadingSpinner>
            </template>
        </component>
    </div>
</template>

<script setup lang="ts">
import { messageService } from '@/components/api/user/MessageService'
import { useVuelidate } from "@vuelidate/core"
import { required, requiredIf, helpers } from '@vuelidate/validators'
import { useI18n } from "vue-i18n"
import { useUserStore } from '@/store/user'
import { useChatCprWarning } from '@/composables/chatCprWarning'
import type { Error } from '@/types'
import { userService } from '@/components/api/user/UserService'
import { employeeGroupService } from '@/components/api/user/EmployeeGroupService'
import { citizenRecipientOptions, employeeRecipientOptions, recipientTypeOf, type RecipientType } from '@/composables/chatRecipients'
import { useChatDraftStore } from '@/store/chat-draft'
import { mergeIntoField } from '@/composables/codyChatDraft'
import { usePermissions } from '@/composables/usePermissions'
import { useAlert } from '@/composables/alert'
import { departmentService } from '@/components/api/user/DepartmentService'
import { linkableOptions, linkedChatPayload, type LinkTarget } from '@/composables/linkedChat'

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    inline: {
        type: Boolean,
        default: false,
    },
})

const Modal = resolveComponent('Modal')

// The pane around the form when it opens in the chat itself: a header with the
// title and a close button, and the form scrolling below it.
const InlinePane = defineComponent({
    props: { title: { type: String, default: '' } },
    emits: ['close'],
    setup(paneProps, { slots, emit: paneEmit }) {
        const { t: tr } = useI18n()
        return () => h('section', { class: 'flex min-h-0 flex-1 flex-col', 'aria-label': paneProps.title, 'data-testid': 'chat-new-pane' }, [
            h('header', { class: 'flex items-center justify-between border-b border-gray-100 px-6 py-4' }, [
                h('h2', { class: 'text-base font-semibold text-slate-900' }, paneProps.title),
                h('button', {
                    type: 'button',
                    class: 'flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-surface-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                    'aria-label': tr('messages.closeNewConversation'),
                    title: tr('messages.closeNewConversation'),
                    onClick: () => paneEmit('close'),
                }, [h(resolveComponent('Icon') as any, { name: 'ph:x', class: 'h-4 w-4', 'aria-hidden': 'true' })]),
            ]),
            h('div', { class: 'min-h-0 flex-1 overflow-y-auto px-6 pt-5' }, [h('div', { class: 'mx-auto max-w-2xl' }, slots['modal-body']?.())]),
        ])
    },
})
const emit = defineEmits(['close', 'chatCreated'])
const { t } = useI18n()
const { confirmChatText } = useChatCprWarning()
const userStore = useUserStore() as any
const router = useRouter()
const userUuid = router?.currentRoute?.value?.query?.user_uuid

const state = reactive({
    // "Tilføj alle i en medarbejdergruppe": the group picker shows when asked for.
    showGroupPicker: false,
    error: {} as Error,
    formChat: {
        employeeGroups: [] as string[],
        message: '',
        receivers: [] as any,
        subject: '',
        files: [] as File[],
    },
    isPageLoading: false,
    isSending: false,
    // Colleagues or citizens: one list at a time, never mixed.
    recipientType: 'employees' as RecipientType,
    options: {
        employeeGroups: [] as any[],
        employees: [] as any[],
        citizens: [] as any[],
    },
    // The group's members, so deselecting a group takes its members out again
    // without touching anyone who was picked by hand.
    groupMembers: {} as Record<string, string[]>,
    // Roadmap #501: a chat linked to a department or an employee group.
    link: { target: 'none' as LinkTarget, uuid: '' as string },
    linkSources: { departments: [] as any[], groups: [] as any[] },
})

const { isAtLeast } = usePermissions()
const { successAlert } = useAlert()
const canLink = computed(() => !!userStore.getUser?.company?.group_chat_enabled
    && state.recipientType === 'employees' && isAtLeast('Manager'))
const isLinked = computed(() => canLink.value && state.link.target !== 'none')
const linkTargets = computed(() => [
    { value: 'none' as LinkTarget, label: t('messages.linkedChat.none') },
    { value: 'department' as LinkTarget, label: t('messages.linkedChat.department') },
    { value: 'employee_group' as LinkTarget, label: t('messages.linkedChat.employeeGroup') },
])
const ownDepartmentIds = computed(() => (userStore.getUser?.departments ?? []).map((department: any) => Number(department.id)))
const linkOptions = computed(() => {
    const isAdmin = isAtLeast('Admin')
    if (state.link.target === 'department') {
        return linkableOptions(state.linkSources.departments, 'department', isAdmin, ownDepartmentIds.value)
            .map((department: any) => ({ value: department.uuid, label: department.name }))
    }
    return linkableOptions(state.linkSources.groups, 'employee_group', isAdmin, ownDepartmentIds.value)
        .map((group: any) => ({ value: group.uuid, label: group.department?.name ? `${group.name} (${group.department.name})` : group.name }))
})

function setLinkTarget(target: LinkTarget) {
    state.link.target = target
    state.link.uuid = ''
    if (target !== 'none' && !state.linkSources.departments.length) fetchDepartments()
}

async function fetchDepartments() {
    try {
        const response = await departmentService.getAllDepartments({})
        state.linkSources.departments = (response?.data ?? []).filter((department: any) => department.uuid !== 'all-departments')
    } catch (error: any) {
        state.error = error
    }
}

/** Roadmap #501: creates the linked chat; its members follow the department or group. */
async function createLinkedChat() {
    const payload = linkedChatPayload(state.link.target, state.link.uuid, state.formChat.subject)
    if (!payload) return
    state.isSending = true
    state.error = {}
    try {
        const response = await messageService.createLinkedChat(payload)
        const chatUuid = response?.data?.uuid
        state.link = { target: 'none', uuid: '' }
        state.formChat.subject = ''
        emit('chatCreated')
        if (response?.is_member && chatUuid) {
            if (!props.inline) closeModal()
            navigateTo(`/messages/${chatUuid}`)
        } else {
            closeModal()
            successAlert(`${t('alert.success')}!`, t('messages.linkedChat.createdNotMember', { count: response?.member_count ?? 0 }))
        }
    } catch (error: any) {
        state.error = error
    }
    state.isSending = false
}

const hasCitizens = computed(() => state.options.citizens.length > 0)

const recipientTypes = computed(() => [
    { value: 'employees' as RecipientType, label: t('messages.recipientTypeEmployees'), icon: 'ph:users-three' },
    { value: 'citizens' as RecipientType, label: t('messages.recipientTypeCitizens'), icon: 'ph:user-circle' },
])

const receiverOptions = computed(() => state.recipientType === 'citizens' ? state.options.citizens : state.options.employees)
const receiversLabel = computed(() => state.recipientType === 'citizens' ? t('messages.citizenRecipients') : t('messages.recipients'))
const receiversPlaceholder = computed(() => state.recipientType === 'citizens' ? t('messages.selectCitizenRecipients') : t('messages.selectRecipients'))

// Changing the type starts the choice over, so nobody picked from the other list is carried along.
function setRecipientType(type: RecipientType) {
    if (state.recipientType === type) return
    state.recipientType = type
    state.formChat.employeeGroups = []
    state.formChat.receivers = userStore.getUser?.company?.group_chat_enabled ? [] : ''
    v$.value.$reset()
}

const canSend = computed(() => {
    if (isLinked.value) return !!state.link.uuid && !state.isSending
    const hasRecipients = Array.isArray(state.formChat.receivers)
        ? state.formChat.receivers.length > 0
        : !!state.formChat.receivers
    const hasContent = state.formChat.message.trim().length > 0 || state.formChat.files.length > 0
    return hasRecipients && hasContent && !state.isSending
})

onMounted(() => {
    fetchAllAvailableChatUsers()
    if (userStore.getUser?.company?.group_chat_enabled) {
        fetchEmployeeGroups()
    }
})

watch(() => [...state.formChat.employeeGroups], (selected, previous) => {
    const members = (uuids: string[]) => uuids.flatMap((uuid) => state.groupMembers[uuid] ?? [])
    const added = members(selected.filter((uuid) => !(previous ?? []).includes(uuid)))
    const removed = members((previous ?? []).filter((uuid) => !selected.includes(uuid)))
    const stillWanted = new Set(members(selected))

    const receivers = Array.isArray(state.formChat.receivers) ? state.formChat.receivers : []
    const kept = receivers.filter((uuid: string) => !removed.includes(uuid) || stillWanted.has(uuid))

    state.formChat.receivers = Array.from(new Set([...kept, ...added]))
})

const rules = computed(() => {
    return {
        formChat: {
            // A conversation can open with just a file, as a reply can.
            message: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`,
                    requiredIf(() => state.formChat.files.length === 0)),
            },
            receivers: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
        }
    }
})

const v$ = useVuelidate(rules, state)

// The server reports file errors per index (file.0, file.1, ...).
const attachmentError = computed(() => {
    const errors = (state?.error as any)?.errors ?? {}
    const key = Object.keys(errors).find((name) => name === 'file' || name.startsWith('file.'))
    return key ? errors[key]?.[0] : ''
})

function handleKeydown(event: KeyboardEvent) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault()
        sendMessage()
    }
}

function appendTemplate(body: string) {
    const current = state.formChat.message ?? ''
    state.formChat.message = current.trim() ? `${current}\n${body}` : body
}

function closeModal() {
    emit('close')
}

async function fetchAllAvailableChatUsers() {
    state.error = {}
    state.isPageLoading = true
    try {
        // No department: colleagues in every department the user has, not only the one picked in the top
        // bar. A coordinator with Sjælland selected could not find a consultant who is only in Jylland & Fyn,
        // although she has access to both. The backend still keeps out departments the user doesn't have.
        const [response, citizens] = await Promise.all([userService.getAllUsers({}), fetchCitizens()])
        state.options.employees = employeeRecipientOptions(response?.data)
        state.options.citizens = citizens
        preselectFromQuery()
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

// A clinic with the patient portal can open a conversation with a patient. The chat members list is the
// source: it holds the citizens with portal access (role Citizen) next to the staff.
async function fetchCitizens() {
    if (!userStore.getUser?.company?.patient_access_activated) return []

    try {
        const response = await messageService.getAllAvailableUsers()
        return citizenRecipientOptions(response?.data)
    } catch {
        // Colleagues stay selectable if the citizen list cannot be loaded.
        return []
    }
}

// "Write to" from someone's page opens on the list that person is in.
function preselectFromQuery() {
    if (typeof userUuid !== 'string' || !userUuid) return
    state.recipientType = recipientTypeOf(userUuid, state.options.citizens) ?? 'employees'
    state.formChat.receivers = userStore.getUser?.company?.group_chat_enabled ? [userUuid] : userUuid
}

// A message Cody AI drafted for a colleague with no conversation yet: the
// colleague is picked and the text is in the field, and nothing is sent until
// the user presses send. Only the form that is open takes it - the page and the
// sidebar each mount one.
const chatDraftStore = useChatDraftStore()

watch(() => props.isModalOpen, (isOpen) => {
    const target = chatDraftStore.pending?.target
    if (!isOpen || target?.type !== 'employee') return

    const text = chatDraftStore.takeFor(target)
    if (text === null) return

    // Not via setRecipientType or the group picker: either would clear the pick.
    state.recipientType = 'employees'
    state.formChat.receivers = userStore.getUser?.company?.group_chat_enabled ? [target.uuid] : target.uuid
    state.formChat.message = mergeIntoField(state.formChat.message, text)
}, { immediate: true })

async function fetchEmployeeGroups() {
    try {
        const response = await employeeGroupService.getEmployeeGroups({ per_page: 200 })
        const groups = response?.data ?? []
        state.options.employeeGroups = groups.map((group: any) => ({
            value: group.uuid,
            label: group.department?.name ? `${group.name} (${group.department.name})` : group.name,
        }))
        state.groupMembers = Object.fromEntries(
            groups.map((group: any) => [group.uuid, (group.users ?? []).map((member: any) => member.uuid)])
        )
        state.linkSources.groups = groups
    } catch (error: any) {
        state.error = error
    }
}

async function sendMessage() {
    if (isLinked.value) {
        return createLinkedChat()
    }
    v$.value.$validate()
    if (!v$.value.$error) {
        if (!(await confirmChatText(state.formChat.subject, state.formChat.message))) return
        state.isSending = true
        try {
            const receivers = userStore.getUser?.company?.group_chat_enabled ?
                state.formChat.receivers :
                [state.formChat.receivers]
            // Files need multipart; everything else keeps going as JSON.
            let params: any = {
                subject: state.formChat.subject,
                message: state.formChat.message,
                receiver_uuid: receivers,
            }
            if (state.formChat.files.length > 0) {
                params = new FormData()
                params.append('subject', state.formChat.subject ?? '')
                params.append('message', state.formChat.message ?? '')
                receivers.forEach((uuid: string) => params.append('receiver_uuid[]', uuid))
                state.formChat.files.forEach((file: File) => params.append('file[]', file))
            }
            const response = await messageService.sendMessageViaReceiverUuid(params)
            if (response) {
                const chatUuid = response?.data?.chat?.uuid
                state.formChat.receivers = []
                state.formChat.employeeGroups = []
                state.recipientType = 'employees'
                state.formChat.subject = ''
                state.formChat.message = ''
                state.formChat.files = []
                v$.value.$reset()
                emit('chatCreated')
                navigateTo(`/messages/${chatUuid}`)
                // Inline, the navigation itself replaces the form; closing would go back to the list.
                if (!props.inline) closeModal()
            }
        } catch (error: any) {
            state.error = error
        }
        state.isSending = false
    }
}
</script>
