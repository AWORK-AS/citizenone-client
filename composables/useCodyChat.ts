import { aIAssistantService } from '@/components/api/user/AIAssistantService'
import { saveAs } from 'file-saver'
import { fileSelectionProblem, filesFromHistory, isStorageFull, markKeptFiles, MAX_FILES } from '@/composables/codyFiles'
import type { CodyFile } from '@/composables/codyFiles'
import { connectionLostKey, isConnectionLost } from '@/composables/codyFailure'
import { useIsDesktopApp } from '@/composables/useIsDesktopApp'
import { ANSWER_FEEDBACK_REASONS, nextFeedback } from '@/composables/codyFeedback'
import type { AnswerRating, AnswerFeedbackReason } from '@/composables/codyFeedback'
import { memoryNoteFor, noteAfterConfirm, safeUpgradeUrl } from '@/composables/codyMemory'
import { ownLimit, readAllowance } from '@/composables/codyAllowance'
import type { AllowanceNotice } from '@/composables/codyAllowance'
import { codyMemoryService } from '@/components/api/user/CodyMemoryService'
import { isProposalCard } from '@/composables/codyProposal'
import { sourceLinksFrom, withoutSourcesComment } from '@/composables/codySources'
import { citizenOfAnswer, type FollowUpCitizen } from '@/composables/codyFollowUps'
import type { SourceLink } from '@/composables/codySources'
import type { CodyMemoryNote } from '@/composables/codyMemory'
import { rememberConversation, rememberedConversation } from '@/composables/codyResume'
import { aiConversationService } from '@/components/api/user/AiConversationService'
import { citizenService } from '@/components/api/user/CitizenService'
import { generalSearchService } from '@/components/api/user/GeneralSearchService'
import { userService } from '@/components/api/user/UserService'
import { useCitizenStore } from '@/store/citizen'
import { useAssistantStore } from '@/store/assistant'
import { useUserStore } from '@/store/user'
import { useAlert } from '@/composables/alert'
import { usePermissions } from '@/composables/usePermissions'
import { useI18n } from 'vue-i18n'
import type { InjectionKey } from 'vue'
import type { Error } from '@/types'

/**
 * Everything Cody's panel knows and does, in one place instead of inside the
 * component that draws it.
 *
 * The panel was a single 1,235-line component holding the conversation, the
 * history list, the @mention picker, uploads, the redaction preview, the
 * rate-limit story and the stream reader. Cody is about to appear next to the
 * thing you are reading rather than only in a panel, and every one of those
 * surfaces would have had to reach into that component to do it.
 *
 * So the state and the behaviour live here, and the components that show it are
 * free to be small. Created once by the panel and handed down with
 * provide/inject rather than kept in Pinia: it is scoped to the panel's tree,
 * and it needs `useI18n()`, which only resolves inside a component's setup.
 * What genuinely is global - whether the panel is open, and a question handed
 * over from elsewhere in the product - stays in `store/assistant`.
 */

export interface MentionEntity {
    uuid: string
    label: string
    type: 'citizen' | 'employee'
}

export interface ToolCall {
    tool: string
    turn: number
}

export interface ToolReceipt {
    tool: string
    summary?: string
    ms?: number
    ok?: boolean
}

/**
 * A record the answer is about. Built by the server from a reference, for the
 * user who is asking - never by the model, which supplies neither the values
 * nor the link.
 */
export interface AnswerCard {
    type: string
    ref: string
    title: string
    subtitle?: string | null
    facts?: Array<{ label: string, value: string }>
    badges?: string[]
    link?: string | null
    /** Only on a `milo` card: which kind of CitizenOne question it was. */
    intent?: 'citizenone_support' | 'citizenone_sales'
    /** Only on a journal draft proposal: the note as it would be saved, as text. */
    preview?: string
    /** Only on a `chat_message` card: who it is for, the text Cody AI wrote, and where it goes. */
    recipient?: 'colleague' | 'group'
    draft?: string
    target?: { type: 'chat' | 'employee', uuid: string }
}

export interface CodyMessage {
    type: 'user' | 'bot'
    text: string
    /**
     * Attached files. uuid is set once the server has kept the file, so it can
     * be downloaded again; readable is false when Cody could not read it.
     */
    files?: CodyFile[]
    sources?: Array<{ uuid: string, name: string }>
    /** "Kilde": the records the answer rests on, as links the server built. */
    sourceLinks?: SourceLink[]
    companyDataStatus?: 'ready' | 'missing' | 'building'
    receipts?: ToolReceipt[]
    cards?: AnswerCard[]
    /** A turn that produced no answer, shown where the answer would be. */
    failed?: boolean
    /** Refused because the company's storage is full, and where to buy more for whoever may. */
    storageFull?: { upgradeUrl: string | null }
    /** The stored answer, so it can be rated. Absent on an answer that was not saved. */
    uuid?: string | null
    feedback?: AnswerRating
    feedbackReason?: AnswerFeedbackReason | null
    /** Rated in this session: the thanks line shows, and the reasons stay open after a thumbs down. */
    feedbackGiven?: boolean
    /** The one citizen the answer is about, for the next-step buttons (codyFollowUps.ts). */
    about?: FollowUpCitizen | null
    /**
     * What happened to Cody's memory on this answer, when it is worth saying:
     * a sentence Cody AI asks to remember ("Ja / Nej"), what came of the
     * answer, or that it cannot remember because the storage is full.
     */
    memoryNote?: CodyMemoryNote | null
    /**
     * Answered in this session, so the thread may roll the text out word by
     * word. Answers loaded from history are shown as they are.
     */
    live?: boolean
}

export { ANSWER_FEEDBACK_REASONS }
export type { AnswerRating, AnswerFeedbackReason }

export type CodyChat = ReturnType<typeof createCodyChat>

export const CODY_CHAT: InjectionKey<CodyChat> = Symbol('codyChat')

/**
 * Read the panel's chat from a child component. Throws rather than returning
 * null: a component reaching for this outside the panel is a wiring mistake,
 * and finding out at render time beats an empty thread nobody can explain.
 */
export function useCodyChat(): CodyChat {
    const chat = inject(CODY_CHAT)

    if (!chat) {
        throw new Error('useCodyChat() was called outside the assistant panel.')
    }

    return chat
}


/**
 * The card types this client can draw. Listed rather than accepted blindly,
 * mirroring the backend's CardResolver: a type nobody has written a component
 * for is dropped, so the server can add one before the client learns it.
 */
const KNOWN_CARDS = ['task', 'journal_note', 'shift_day', 'milo', 'chat_message']

/** A proposal (task, journal draft) is drawn too: answer-card hands it to its own component. */
function isDrawnCard(type: unknown): boolean {
    return KNOWN_CARDS.includes(type as string) || isProposalCard(type)
}

export function createCodyChat() {
    const { t } = useI18n()
    const { can, isAtLeast } = usePermissions()

    // Who may buy capacity: the company's admin, or a role given manage_licenses.
    // Mirrors User::managesAiCapacity() on the server. manage_licenses alone was
    // only ever on the Superadmin role, so a customer's admin was told to ask
    // their administrator - themselves.
    // Never in the desktop app: it sells nothing (composables/purchaseAccess.ts).
    const inDesktopApp = useIsDesktopApp()
    const canBuyCapacity = () => !inDesktopApp && (isAtLeast('Admin') || can('manage_licenses'))
    const { errorAlert } = useAlert()
    const citizenStore = useCitizenStore() as any
    const page = useCodyPageContext()
    const assistantStore = useAssistantStore()
    const userUuid = () => (useUserStore() as any).getUser?.uuid ?? null

    // The open page goes with every question, so "her" and "ham" mean what is
    // on the screen. Only the key and the citizen's uuid - see useCodyPageContext.
    function appendPage(formData: FormData) {
        if (!page.value) return
        formData.append('page[key]', page.value.key)
        if (page.value.citizenUuid) formData.append('page[citizen_uuid]', page.value.citizenUuid)
    }

    const state = reactive({
        error: {} as Error,
        isGeneratingResponse: false,
        messages: [] as CodyMessage[],
        newMessage: '',
        files: [] as File[],
        view: 'chat' as 'chat' | 'history',
        conversations: [] as any[],
        activeConversationUuid: null as string | null,
        // The conversation from before a reload is on its way back.
        isRestoring: false,
        isConfirmDeleteOpen: false,
        pendingDeleteUuid: null as string | null,
        searchQuery: '',
        editingUuid: null as string | null,
        editingTitle: '',
        aiElements: {
            conversationId: null as string | null,
            vectorStoreId: null as string | null,
            fileIds: [] as string[],
        },
        // @mention citizen/employee picker - lets the user explicitly tag someone instead of the
        // AI having to guess who "Louise" or "John" is from free text (the vector store no longer
        // contains real names, only "Citizen Ref: #id" / "Employee Ref: #id", so explicit tagging
        // is the reliable path).
        mentionedEntities: [] as MentionEntity[],
        mention: {
            isOpen: false,
            query: '',
            employees: [] as MentionEntity[],
            employeesLoaded: false,
            citizenResults: [] as MentionEntity[],
            results: [] as MentionEntity[],
        },
        // Audit P2.3: on-demand "what will be sent" preview.
        preview: {
            isOpen: false,
            isLoading: false,
            redactedPrompt: '',
        },
        copiedIndex: null as number | null,
        // The two quieter notices, opened from "About data and access" under the
        // field. Kept in the chat rather than in the composer so the same answer
        // is given wherever Cody grows a second surface.
        showDataNotice: false,
        // Distinct from isGeneratingResponse: true only while fragments are still
        // arriving, which is the window where stopping means anything.
        isStreaming: false,
        // What Cody is reading right now, and what it has read on this turn. Both
        // are per-request: the receipts move onto the message when it lands, so
        // they stay attached to the answer they belong to.
        activeTools: [] as ToolCall[],
        receipts: [] as ToolReceipt[],
        // The records this answer is about. Per-request like the receipts, and
        // moved onto the message when it lands.
        cards: [] as AnswerCard[],
        // The storage-full note under an answer is shown once per session.
        memoryStorageFullShown: false,
        /** Near the end of the day's included answers: how many are left. */
        allowance: null as AllowanceNotice | null,
        // Kept so an answer can be re-asked without the user retyping the question.
        lastRequest: {
            prompt: '',
            citizenUuids: [] as string[],
            citizens: [] as FollowUpCitizen[],
            employeeUuids: [] as string[],
        },
    })

    // Cody's opening, shown while the thread is genuinely empty. It used to be
    // `<= 1` because the greeting was itself a message.
    const showStarters = computed(() =>
        state.view === 'chat' && state.messages.length === 0 && !state.isGeneratingResponse && !state.isRestoring)

    const filteredConversations = computed(() => {
        const query = state.searchQuery.trim().toLowerCase()
        if (!query) return state.conversations
        return state.conversations.filter((c: any) => (c.title || '').toLowerCase().includes(query))
    })

    /**
     * The composer owns the textarea, so it says how to focus it and everything
     * else asks. Half the actions here end in "and put the cursor back in the
     * field", and passing a DOM ref around to achieve that is how a component
     * ends up owning state it has no business holding.
     */
    let focusComposer: (() => void) | null = null

    function onComposerFocusRequest(handler: () => void) {
        focusComposer = handler

        onScopeDispose(() => {
            if (focusComposer === handler) focusComposer = null
        })
    }

    function requestComposerFocus() {
        nextTick(() => focusComposer?.())
    }

    // ---------------------------------------------------------------- opening

    function initialisePanel() {
        // No seeded greeting message any more. An empty thread now shows Cody's
        // own opening - the figure, the greeting and four things worth asking -
        // and a greeting that is also the first chat message would say hello
        // twice. Re-opening keeps the conversation either way, otherwise
        // stepping away to look something up would wipe the answer you went to
        // check.
        state.view = 'chat'
        state.preview.isOpen = false
        const history = fetchConversations()
        loadMentionableEmployees()
        restoreConversation(history)
    }

    // The panel stays open over a reload, but the thread in it came back empty.
    // Anything the user has started in the meantime wins over the old thread.
    async function restoreConversation(history: Promise<void>) {
        const untouched = () => state.messages.length === 0 && !state.isGeneratingResponse && !assistantStore.pendingQuestion

        const uuid = rememberedConversation(window.sessionStorage, userUuid())
        if (!uuid || state.isRestoring || !untouched()) return

        state.isRestoring = true
        try {
            await history
            const conversation = state.conversations.find((c: any) => c.uuid === uuid)
            // isRestoring goes false when the user asks for a new chat while waiting.
            const stillWanted = () => state.isRestoring && untouched()
            if (conversation && stillWanted()) await selectConversation(conversation, stillWanted)
        } finally {
            state.isRestoring = false
        }
    }

    watch(() => state.activeConversationUuid, (uuid) => rememberConversation(window.sessionStorage, userUuid(), uuid))

    // Tags the citizen whose page is open, for a starter that is about them
    // ("summarise the last week"). Only on that click: a tag limits the search to
    // the tagged citizen. The page used to be tagged by itself on every visit, so
    // "who has had a fever in the department?" was answered from one citizen, or
    // from everyone visited on the way. The page still goes along (appendPage).
    async function tagOpenCitizen() {
        const uuid = page.value?.citizenUuid
        if (!uuid || state.mentionedEntities.some((entity) => entity.uuid === uuid)) return

        const label = await resolveCitizenLabel(uuid)
        // The name is fetched: the user may have moved on or tagged in the meantime.
        if (!label || page.value?.citizenUuid !== uuid) return
        if (state.mentionedEntities.some((entity) => entity.uuid === uuid)) return
        state.mentionedEntities.push({ uuid, label, type: 'citizen' })
    }

    async function resolveCitizenLabel(uuid: string): Promise<string> {
        const selected = citizenStore.getSelectedCitizen?.data
        if (selected?.uuid === uuid) {
            return `${selected.firstname ?? ''} ${selected.lastname ?? ''}`.trim()
        }
        try {
            const response = await citizenService.getCitizen(uuid)
            const citizen = response?.data
            return citizen ? `${citizen.firstname ?? ''} ${citizen.lastname ?? ''}`.trim() : ''
        } catch {
            return ''
        }
    }

    // ------------------------------------------------------------- @mentions

    // Employees are a short, stable list, so one fetch per session is enough.
    // Citizens are not - they used to be pulled in full (with journals, plans and
    // medicines eager-loaded) every single time the assistant opened, so they are
    // looked up server-side as the user types instead.
    async function loadMentionableEmployees() {
        if (state.mention.employeesLoaded) return
        try {
            const response = await userService.getAllUsersWithoutAllUsersOption()
            state.mention.employees = (response?.data ?? [])
                .filter((employee: any) => employee.uuid && employee.uuid !== 'all-employees')
                .map((employee: any) => ({
                    uuid: employee.uuid,
                    label: `${employee.firstname ?? ''} ${employee.lastname ?? ''}`.trim(),
                    type: 'employee' as const,
                }))
            state.mention.employeesLoaded = true
        } catch {
            // Without the list the picker just falls back to citizens.
        }
    }

    async function searchMentionableCitizens(query: string): Promise<MentionEntity[]> {
        if (query.length < 2) return []
        try {
            const response = await generalSearchService.search({
                search: JSON.stringify([query]),
                page_length: 8,
            })
            return (response?.citizens ?? [])
                .filter((citizen: any) => citizen.uuid)
                .map((citizen: any) => ({
                    uuid: citizen.uuid,
                    label: `${citizen.firstname ?? ''} ${citizen.lastname ?? ''}`.trim(),
                    type: 'citizen' as const,
                }))
        } catch {
            return []
        }
    }

    // Employees come from the cached list, citizens from a debounced server-side
    // lookup, so the two halves of the picker settle independently.
    let mentionSearchTimer: ReturnType<typeof setTimeout> | null = null
    let mentionSearchToken = 0

    function filterMentionResults() {
        const query = state.mention.query.trim()
        const lowered = query.toLowerCase()
        const alreadyMentioned = new Set(state.mentionedEntities.map((e) => e.uuid))

        const employees = state.mention.employees
            .filter((e) => !alreadyMentioned.has(e.uuid))
            .filter((e) => !lowered || e.label.toLowerCase().includes(lowered))
            .slice(0, 4)

        state.mention.results = [...employees, ...state.mention.citizenResults
            .filter((e) => !alreadyMentioned.has(e.uuid))
            .slice(0, 8 - employees.length)]

        if (mentionSearchTimer) clearTimeout(mentionSearchTimer)
        if (query.length < 2) {
            state.mention.citizenResults = []
            return
        }

        const token = ++mentionSearchToken
        mentionSearchTimer = setTimeout(async () => {
            const citizens = await searchMentionableCitizens(query)
            // A newer keystroke already started its own lookup.
            if (token !== mentionSearchToken) return
            state.mention.citizenResults = citizens
            const mentioned = new Set(state.mentionedEntities.map((e) => e.uuid))
            state.mention.results = [
                ...state.mention.results.filter((e) => e.type === 'employee'),
                ...citizens.filter((e) => !mentioned.has(e.uuid)),
            ].slice(0, 8)
        }, 250)
    }

    // Watches the message rather than binding an @input handler alongside v-model on
    // the same textarea (the two compete for the native "input" event unreliably).
    // Checks the end of the message rather than the textarea's live cursor position -
    // mentions are always typed at the current end of input in this chat box.
    watch(() => state.newMessage, (newVal) => {
        const match = newVal.match(/@([^\s@]*)$/)

        if (match) {
            state.mention.isOpen = true
            state.mention.query = match[1]
            filterMentionResults()
        } else {
            state.mention.isOpen = false
        }

        // The message changed since the preview was fetched - close it rather
        // than show a stale redacted version of a different prompt.
        state.preview.isOpen = false
    })

    onScopeDispose(() => {
        if (mentionSearchTimer) clearTimeout(mentionSearchTimer)
    })

    function selectMention(entity: MentionEntity) {
        state.newMessage = state.newMessage.replace(/@([^\s@]*)$/, `@${entity.label} `)
        state.mentionedEntities.push(entity)
        state.mention.isOpen = false
        requestComposerFocus()
    }

    function removeMentionedEntity(uuid: string) {
        state.mentionedEntities = state.mentionedEntities.filter((e) => e.uuid !== uuid)
    }

    // Surfaces the @-mention feature for users who wouldn't otherwise know it exists -
    // appends "@" (the same trigger the watch() above listens for) and focuses the
    // textarea, so clicking this button behaves exactly like typing "@" would.
    function insertMentionTrigger() {
        const needsSpace = state.newMessage.length > 0 && !/\s$/.test(state.newMessage)
        state.newMessage += `${needsSpace ? ' ' : ''}@`
        requestComposerFocus()
    }

    // ---------------------------------------------------------------- history

    function toggleView() {
        state.view = state.view === 'chat' ? 'history' : 'chat'
    }

    async function fetchConversations() {
        try {
            const res = await aiConversationService.getConversations({ source: 'ask_ai' })
            state.conversations = res?.data ?? []
            const active = state.conversations.find((c: any) => c.openai_conversation_id === state.aiElements.conversationId)
            state.activeConversationUuid = active?.uuid ?? state.activeConversationUuid
        } catch {
            // History is a nice-to-have - failing to load it shouldn't block chatting.
        }
    }

    function startEditing(conversation: any) {
        state.editingUuid = conversation.uuid
        state.editingTitle = conversation.title || ''
    }

    function cancelEditing() {
        state.editingUuid = null
        state.editingTitle = ''
    }

    async function saveTitle(conversation: any) {
        if (state.editingUuid !== conversation.uuid) return

        const title = state.editingTitle.trim()
        cancelEditing()
        if (!title || title === conversation.title) return

        try {
            await aiConversationService.updateConversationTitle(conversation.uuid, { title })
            conversation.title = title
        } catch (e: any) {
            state.error = e
        }
    }

    /**
     * Restores the conversation id too (not just the messages), so continuing
     * to type after opening a past conversation appends to that same OpenAI
     * thread - matching Own ChatGPT. The thread is no longer deleted on close
     * (see clearAiElements()), so it's still there to resume.
     */
    async function selectConversation(conversation: any, stillWanted: () => boolean = () => true) {
        state.error = {}
        try {
            const res = await aiConversationService.getConversationMessages(conversation.uuid)
            if (!stillWanted()) return
            const messages = res?.data?.messages ?? []
            state.messages = messages.map((m: any) => ({
                type: m.role === 'user' ? 'user' : 'bot',
                text: m.content,
                files: filesFromHistory(m.attachments),
                uuid: m.uuid ?? null,
                feedback: m.feedback ?? null,
                feedbackReason: m.feedback_reason ?? null,
            }))
            state.aiElements.conversationId = conversation.openai_conversation_id
            state.activeConversationUuid = conversation.uuid
            state.view = 'chat'
        } catch (e: any) {
            state.error = e
        }
    }

    function startNewChat() {
        state.isRestoring = false
        rememberConversation(window.sessionStorage, userUuid(), null)
        clearAiElements()
        state.messages = []
        state.activeConversationUuid = null
        state.mentionedEntities = []
        state.lastRequest.prompt = ''
        state.view = 'chat'
    }

    function confirmDeleteConversation(conversation: any) {
        state.pendingDeleteUuid = conversation.uuid
        state.isConfirmDeleteOpen = true
    }

    async function deleteConversation() {
        const uuid = state.pendingDeleteUuid
        state.isConfirmDeleteOpen = false
        if (!uuid) return

        try {
            await aiConversationService.deleteConversation(uuid)
            state.conversations = state.conversations.filter((c: any) => c.uuid !== uuid)
            if (state.activeConversationUuid === uuid) state.activeConversationUuid = null
        } catch (e: any) {
            state.error = e
        }
        state.pendingDeleteUuid = null
    }

    // ------------------------------------------------------------------ asking

    async function sendMessage() {
        if (!state.newMessage.trim() && state.files.length === 0) return
        state.error = {}
        state.isGeneratingResponse = true
        let asked: { text: string, files: File[], entities: MentionEntity[] } | null = null
        try {
            const attachedFiles = state.files.map(f => ({ name: f.name, size: f.size }))
            asked = { text: state.newMessage, files: [...state.files], entities: [...state.mentionedEntities] }
            state.messages.push({
                type: 'user',
                text: state.newMessage,
                files: attachedFiles,
            })

            const formData = processPayload()

            const response = await requestAnswer(formData)
            if (response?.data) {
                applyAnswer(response)
                fetchConversations()
            }
        } catch (error: any) {
            reportFailure(error, (asked?.files.length ?? 0) > 0)
            // No answer came. The question and its files go back in the field,
            // ready to send again, unless something new is written there.
            if (asked && (isStorageFull(error) || isConnectionLost(error)) && !state.newMessage.trim() && state.files.length === 0) {
                state.newMessage = asked.text
                state.files = asked.files
                state.mentionedEntities = asked.entities
            }
        }
        state.isGeneratingResponse = false
    }

    /**
     * A failure that reads like a turn in the conversation.
     *
     * The red banner sat at the top of the panel, above the question, detached
     * from it, and said the same sentence whatever had happened - which is how
     * "your organisation's data is still being prepared, try again shortly"
     * reached people as "something went wrong". A refusal is something Cody
     * says, so it belongs where the answer would have been.
     *
     * The daily ceiling keeps the banner: that one carries a button.
     */
    function reportFailure(error: any, hadFiles = false) {
        const limited = rateLimitError(error)

        if (limited) {
            // The banner says it now; "2 left" under it would be wrong.
            state.allowance = null
            state.error = limited

            return
        }

        const lost = connectionLostKey(error, hadFiles)
        const message = lost ? t(lost) : typeof error?.message === 'string' ? error.message.trim() : ''

        state.messages.push({
            type: 'bot',
            // A bare translation key is a broken string, not a message - it
            // happens when a locale file is behind the code that raises it.
            text: message !== '' && !message.startsWith('exception.')
                ? message
                : t('assistants.couldNotAnswer'),
            failed: true,
            // The desktop app sells nothing (composables/purchaseAccess.ts).
            ...(isStorageFull(error) && { storageFull: { upgradeUrl: inDesktopApp ? null : safeUpgradeUrl(error.upgrade_url) } }),
        })
    }

    function monthlyCapMessage(error: any): string {
        const server = typeof error?.message === 'string' ? error.message.trim() : ''
        if (server !== '' && !server.startsWith('exception.')) return server

        const resets = error?.resets_at ? new Date(error.resets_at) : null
        if (resets && !Number.isNaN(resets.getTime())) {
            return t('assistants.monthlyCapUntil', { date: resets.toLocaleDateString() })
        }

        return t('assistants.monthlyCap')
    }

    // The assistant has its own request ceiling. Telling the user "something went
    // wrong" for a limit they will be under again shortly is the wrong story.
    function rateLimitError(error: any) {
        // 402 is a spent prepaid budget, not a rate limit: waiting does not fix
        // it. It used to fall through this function and reach the user as a
        // plain failure with no way to act on it - including for the one person
        // allowed to top up.
        if (error?.status === 402) {
            return {
                message: error?.message ?? t('assistants.budgetSpent'),
                isLimit: true,
                isDaily: true,
                canBuy: canBuyCapacity() || (!inDesktopApp && error?.can_manage_licenses === true),
            }
        }

        if (error?.status !== 429) return null

        // A user's own day is not the company's. "You have used your own
        // allowance, your administrator can raise it" says what happened and
        // who to ask; the company message says only that somebody else spent it.
        // The way out depends on who set the limit - see codyAllowance.ts.
        if (error?.limit === 'user_daily') {
            const { messageKey, action } = ownLimit(error, {
                canManage: error?.can_manage_licenses === true || isAtLeast('Admin') || can('manage_licenses'),
                inDesktopApp: !!inDesktopApp,
            })

            return {
                message: messageKey ? t(messageKey) : error?.message ?? t('assistants.ownDailyLimit'),
                isLimit: true,
                isDaily: action === 'buy' || action === 'ask',
                canBuy: action === 'buy',
                canAdjust: action === 'settings',
            }
        }

        // The company's monthly spend cap. It lifts on the 1st, not in minutes,
        // and neither buying capacity nor an admin can raise it, so no button and
        // no "ask your administrator". Without
        // this branch it fell to the burst message: "try again in 1 minute".
        if (error?.limit === 'monthly_cap') {
            return { message: monthlyCapMessage(error), isLimit: true }
        }

        const seconds = Number(error.retryAfter) || 0

        // The backend now names the ceiling that fired instead of leaving us to infer
        // it. The retryAfter reading stays as the fallback so a client deployed ahead
        // of the backend still behaves: a daily ceiling resets hours out, a burst one
        // within the minute.
        const isDaily = error?.limit ? error.limit === 'daily' : seconds > 600

        if (isDaily) {
            return {
                message: t('assistants.rateLimitedToday'),
                isLimit: true,
                isDaily: true,
                // Only the daily ceiling is worth offering a purchase against, and only
                // to someone allowed to make one. The permission is read from the user
                // rather than from the error: the response says the same thing, but the
                // streaming path does not always carry the body through, and a button
                // that appears or not depending on which request path answered is worse
                // than one decided by what the user is actually allowed to do.
                // The company's admin counts: the server's gate is the same.
                canBuy: canBuyCapacity() || (!inDesktopApp && error?.can_manage_licenses === true),
            }
        }

        return { message: t('assistants.rateLimited', { minutes: Math.max(1, Math.ceil(seconds / 60)) }), isLimit: true }
    }

    // The model answers in markdown. This used to return the raw string, so
    // headings, lists and tables reached the user as literal `#`, `-` and `|`.
    // The result still goes through v-safe-html (DOMPurify) before it hits the DOM.
    // Streams when the API and whatever sits in front of it allow it, and falls
    // back to the buffered endpoint otherwise. Both return the same payload, so
    // only the waiting differs.
    let streamAbort: AbortController | null = null

    function stopGenerating() {
        streamAbort?.abort()
    }

    async function requestAnswer(formData: FormData) {
        const streamed = { index: -1, text: '', done: null as any }
        streamAbort = new AbortController()

        state.activeTools = []
        state.receipts = []
        state.cards = []

        try {
            await aIAssistantService.streamMessage(formData, (event: string, data: any) => {
                // Tool events arrive between the fragments. An event name this
                // client does not know is ignored by requestStream, which is what
                // lets the backend add to this list without a flag day.
                if (event === 'tool_call_start') {
                    state.activeTools.push({ tool: data?.tool ?? '', turn: data?.turn ?? 1 })
                    return
                }
                if (event === 'tool_call_end') {
                    state.activeTools = state.activeTools.filter((call) => call.tool !== data?.tool)
                    state.receipts.push({
                        tool: data?.tool ?? '',
                        summary: data?.summary ?? '',
                        ms: data?.ms ?? 0,
                        ok: data?.ok !== false,
                    })
                    return
                }
                if (event === 'card') {
                    // A type this client does not know is dropped rather than
                    // improvised: it is what lets a new card ship on the server
                    // before the component that draws it exists.
                    if (isDrawnCard(data?.type) && data?.title) {
                        state.cards.push(data as AnswerCard)
                    }
                    return
                }
                if (event === 'delta') {
                    if (streamed.index === -1) {
                        // The typing indicator gives way to the answer itself as
                        // soon as there is something to show.
                        state.isGeneratingResponse = false
                        state.isStreaming = true
                        streamed.index = state.messages.push({
                            type: 'bot',
                            text: '',
                            live: true,
                            receipts: state.receipts,
                            cards: state.cards,
                        }) - 1
                    }
                    streamed.text += data?.text ?? ''
                    // The sources comment is for the server; it never shows.
                    state.messages[streamed.index].text = withoutSourcesComment(streamed.text)
                    return
                }
                if (event === 'done') streamed.done = data
                if (event === 'error') throw new Error(data?.message ?? '')
            }, streamAbort.signal)
        } catch (error: any) {
            state.isStreaming = false

            // Stopping is a choice, not a failure: whatever was written is kept.
            if (error?.name === 'AbortError') {
                return streamed.done ?? (streamed.text ? { data: { answer: withoutSourcesComment(streamed.text) }, stopped: true } : null)
            }

            // Drop a partial answer before retrying, so nothing is shown twice.
            if (streamed.index !== -1) state.messages.splice(streamed.index, 1)
            if (streamed.done) return streamed.done
            if (!error?.streamUnavailable) throw error

            state.isGeneratingResponse = true

            return await aIAssistantService.sendMessage(formData)
        } finally {
            state.isStreaming = false
            // A tool left in the running list would sit there claiming to be
            // reading something after the answer arrived.
            state.activeTools = []
            streamAbort = null
        }

        if (!streamed.done) throw new Error(t('alert.somethingWentWrong'))

        // The streamed fragments were progress; the completed answer is what gets
        // kept, so the rendered result matches the buffered path exactly.
        if (streamed.index !== -1) state.messages.splice(streamed.index, 1)

        return streamed.done
    }

    function applyAnswer(response: any) {
        // The question's chips get their download and whether Cody read them.
        markKeptFiles([...state.messages].reverse().find(m => m.type === 'user')?.files, response?.uploads)
        const memoryNote = memoryNoteFor(response?.cody_memory, { storageFullShown: state.memoryStorageFullShown })
        if (memoryNote?.kind === 'storage_full') state.memoryStorageFullShown = true

        state.messages.push({
            type: 'bot',
            text: response?.data?.answer,
            live: true,
            uuid: response?.message_uuid ?? response?.data?.message_uuid ?? null,
            sources: response?.sources ?? [],
            sourceLinks: sourceLinksFrom(response?.source_links),
            about: citizenOfAnswer(state.lastRequest.citizens, response?.sources),
            companyDataStatus: response?.company_data_status ?? 'ready',
            // Copied, not referenced: the next question resets these, and an
            // answer's receipt and cards belong to that answer for as long as it
            // is read.
            receipts: [...state.receipts],
            // The stream sends cards as they happen; the buffered endpoint has no
            // stream and carries them in the body instead. Whichever answered,
            // the answer ends up with the same cards.
            cards: response?.cards?.length
                ? (response.cards as AnswerCard[]).filter((card) => isDrawnCard(card.type))
                : [...state.cards],
            memoryNote,
        })

        // An answer that was stopped carries no count; the last one still holds.
        if (response && 'allowance' in response) state.allowance = readAllowance(response.allowance)

        if (response.conversation_id) {
            state.aiElements.conversationId = response.conversation_id
        }
        if (response.tools?.[0]?.vector_store_ids) {
            state.aiElements.vectorStoreId = response.tools[0].vector_store_ids[0]
        }
        if (response.file_ids) {
            state.aiElements.fileIds.push(...response.file_ids)
        }
    }

    /**
     * "Ja" to the memory Cody AI proposed under this answer. Sends only the
     * token; the note then says what came of it.
     */
    async function confirmMemory(message: CodyMessage) {
        const note = message.memoryNote
        if (note?.kind !== 'proposal' || note.busy) return

        message.memoryNote = { ...note, busy: true, failed: false }
        let next
        try {
            next = noteAfterConfirm(note, { ok: true, body: await codyMemoryService.confirm(note.token) })
        } catch (error: any) {
            next = noteAfterConfirm(note, { ok: false, error })
        }
        if (next.kind === 'storage_full') state.memoryStorageFullShown = true
        message.memoryNote = next
    }

    /** "Nej": the question goes away and the server forgets the proposal. */
    function declineMemory(message: CodyMessage) {
        const note = message.memoryNote
        if (note?.kind !== 'proposal') return

        message.memoryNote = null
        // Best effort: an unconfirmed proposal expires on its own anyway.
        codyMemoryService.decline(note.token).catch(() => {})
    }

    // Re-asks the last question on the same conversation. Attachments are not
    // resent - they already live on the conversation from the first send.
    async function regenerateAnswer() {
        if (state.isGeneratingResponse || !state.lastRequest.prompt) return

        if (state.messages[state.messages.length - 1]?.type === 'bot') state.messages.pop()

        state.error = {}
        state.isGeneratingResponse = true
        try {
            const formData = new FormData()
            formData.append('prompt', state.lastRequest.prompt)
            if (state.aiElements.conversationId) formData.append('conversation_id', state.aiElements.conversationId)
            if (state.aiElements.vectorStoreId) formData.append('vector_store_id', state.aiElements.vectorStoreId)
            state.lastRequest.citizenUuids.forEach((uuid) => formData.append('citizen_uuids[]', uuid))
            state.lastRequest.employeeUuids.forEach((uuid) => formData.append('employee_uuids[]', uuid))
            appendPage(formData)

            const response = await requestAnswer(formData)
            if (response?.data) applyAnswer(response)
        } catch (error: any) {
            reportFailure(error)
        }
        state.isGeneratingResponse = false
    }

    function formatMessage(messageText: string) {
        return renderMarkdown(messageText ?? '')
    }

    async function copyAnswer(message: any, index: number) {
        try {
            const { $sanitizeAiHtml } = useNuxtApp()
            const sanitized = $sanitizeAiHtml(formatMessage(message?.text))
            await navigator.clipboard.writeText(htmlToPlainText(sanitized))
            state.copiedIndex = index
            setTimeout(() => {
                if (state.copiedIndex === index) state.copiedIndex = null
            }, 2000)
        } catch {
            errorAlert(`${t('alert.somethingWentWrong')}!`, t('assistants.actions.copyFailed'))
        }
    }

    /**
     * A thumbs up or down on one answer.
     *
     * A customer left over answers they found wrong, and nothing in the product
     * let anyone say so at the time. Fixed reasons only, no free text: a comment
     * box under an answer about a citizen would collect that citizen's health
     * data in a place nobody is looking after.
     *
     * Pressing the rating that is already set takes it back. The change shows at
     * once and is undone if the server refuses it.
     */
    async function rateAnswer(message: CodyMessage, rating: AnswerRating, reason: AnswerFeedbackReason | null = null) {
        if (!message.uuid) return

        const previous = { feedback: message.feedback ?? null, feedbackReason: message.feedbackReason ?? null }

        Object.assign(message, nextFeedback(previous.feedback, rating, reason))

        try {
            await aiConversationService.rateMessage(message.uuid, { rating: message.feedback ?? null, reason: message.feedbackReason ?? null })
        } catch {
            message.feedback = previous.feedback
            message.feedbackReason = previous.feedbackReason
            message.feedbackGiven = false
            errorAlert(t('alert.error'), t('assistants.feedback.failed'))
        }
    }

    function useStarter(text: string) {
        state.newMessage = text
        requestComposerFocus()
    }

    /** A next step under an answer: the sentence started, its citizen tagged again. Sends nothing. */
    function startFollowUp(prompt: string, citizen: FollowUpCitizen | null | undefined) {
        state.mentionedEntities = citizen ? [{ ...citizen, type: 'citizen' }] : []
        useStarter(prompt)
    }

    function handleEnterKey() {
        if (state.mention.isOpen && state.mention.results.length > 0) {
            selectMention(state.mention.results[0])
            return
        }
        sendMessage()
    }

    // ------------------------------------------------------------------- files

    function onFilesSelected(event: Event) {
        const input = event.target as HTMLInputElement
        if (input.files) {
            const newFiles = Array.from(input.files)
            const problem = fileSelectionProblem(state.files.length, newFiles)

            if (problem) {
                errorAlert(t('alert.error'), problem === 'too_many'
                    ? t('assistants.tooManyFiles', { max: MAX_FILES })
                    : t('assistants.fileSizeExceeds'))
                input.value = ''
                return
            }

            state.files.push(...newFiles)
        }
        input.value = ''
    }

    async function downloadFile(file: CodyFile) {
        if (!file.uuid) return
        try {
            const blob = await aIAssistantService.downloadUpload(file.uuid)
            if (blob) saveAs(blob, file.name)
        } catch {
            errorAlert(t('alert.error'), t('assistants.downloadFailed'))
        }
    }

    function removeFile(index: number) {
        state.files.splice(index, 1)
    }

    // ----------------------------------------------------------------- preview

    // Audit P2.3: fetches the redacted version of the currently typed prompt
    // on demand, rather than gating every send behind a confirmation step.
    async function togglePreview() {
        if (state.preview.isOpen) {
            state.preview.isOpen = false
            return
        }

        if (!state.newMessage.trim()) return

        state.preview.isOpen = true
        state.preview.isLoading = true
        try {
            const res = await aIAssistantService.previewPrompt({ prompt: state.newMessage })
            state.preview.redactedPrompt = res?.redacted_prompt ?? state.newMessage
        } catch {
            state.preview.redactedPrompt = state.newMessage
        }
        state.preview.isLoading = false
    }

    // ---------------------------------------------------------------- payloads

    // Resets the local pointer to the active OpenAI thread. Used to start a
    // fresh conversation (new chat / modal reopened) - does NOT delete the
    // thread server-side, so a conversation can always be resumed later from
    // history via selectConversation().
    function clearAiElements() {
        state.aiElements.conversationId = null
        state.aiElements.vectorStoreId = null
        state.aiElements.fileIds = []
    }

    function processPayload() {
        const formData = new FormData()

        formData.append('prompt', state.newMessage)
        if (state.aiElements.conversationId) {
            formData.append('conversation_id', state.aiElements.conversationId)
        }
        if (state.aiElements.vectorStoreId) {
            formData.append('vector_store_id', state.aiElements.vectorStoreId)
        }
        if (state.files.length > 0) {
            state.files.forEach((file) => {
                formData.append('files[]', file)
            })
        }
        state.mentionedEntities.forEach((entity) => {
            if (entity.type === 'citizen') {
                formData.append('citizen_uuids[]', entity.uuid)
            } else {
                formData.append('employee_uuids[]', entity.uuid)
            }
        })
        appendPage(formData)

        state.lastRequest.prompt = state.newMessage
        state.lastRequest.citizenUuids = state.mentionedEntities.filter((e) => e.type === 'citizen').map((e) => e.uuid)
        state.lastRequest.citizens = state.mentionedEntities.filter((e) => e.type === 'citizen').map(({ uuid, label }) => ({ uuid, label }))
        state.lastRequest.employeeUuids = state.mentionedEntities.filter((e) => e.type !== 'citizen').map((e) => e.uuid)

        state.newMessage = ''
        state.files = []
        state.mentionedEntities = []

        return formData
    }

    return {
        state,
        page,
        showStarters,
        filteredConversations,
        onComposerFocusRequest,
        requestComposerFocus,
        initialisePanel,
        tagOpenCitizen,
        loadMentionableEmployees,
        toggleView,
        fetchConversations,
        startEditing,
        cancelEditing,
        saveTitle,
        selectConversation,
        startNewChat,
        confirmDeleteConversation,
        deleteConversation,
        sendMessage,
        stopGenerating,
        regenerateAnswer,
        formatMessage,
        copyAnswer,
        rateAnswer,
        confirmMemory,
        declineMemory,
        useStarter,
        startFollowUp,
        handleEnterKey,
        onFilesSelected,
        removeFile,
        downloadFile,
        selectMention,
        removeMentionedEntity,
        insertMentionTrigger,
        togglePreview,
    }
}
