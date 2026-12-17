<template>
    <div>
        <Modal size="sm" :title="$t('events.subscribe.title')" :show="props.isModalOpen" @close="closeModal">
            <template #modal-body>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <div class="space-y-5">
                        <Alert type="danger" :text="state.error?.message"
                            v-if="state.error?.message && state.error.message.length > 0" />

                        <div>
                            <p class="text-sm font-medium text-gray-700 mb-1.5">
                                {{ $t('events.subscribe.yourCalendarUrl') }}
                            </p>
                            <div class="flex items-center gap-2">
                                <input ref="urlInputRef" type="text" readonly :value="state.icalUrl"
                                    class="flex-1 rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-xs text-gray-700 focus:outline-none select-all truncate"
                                    @click="selectAll" />
                                <button type="button"
                                    class="shrink-0 flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-medium text-white hover:bg-primary-700 transition-colors"
                                    @click="copyUrl">
                                    <Icon :name="state.copied ? 'ph:check' : 'ph:copy'" class="size-3.5" />
                                    {{
                                        state.copied ?
                                            $t('events.subscribe.copied') :
                                            $t('events.subscribe.copy')
                                    }}
                                </button>
                            </div>
                        </div>

                        <div class="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                            <Icon name="ph:warning" class="mt-0.5 size-4 shrink-0 text-amber-500" />
                            <div class="flex-1 min-w-0">
                                <p class="text-xs text-amber-800 leading-relaxed">
                                    {{ $t('events.subscribe.regenerateWarning') }}
                                </p>
                            </div>
                            <button type="button"
                                class="shrink-0 flex items-center gap-1.5 rounded-md border border-amber-400 bg-white px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100 transition-colors"
                                :disabled="state.isRefreshing" @click="regenerateToken">
                                <Icon name="ph:arrows-clockwise" class="size-3.5"
                                    :class="state.isRefreshing && 'animate-spin'" />
                                {{ $t('events.subscribe.regenerate') }}
                            </button>
                        </div>

                        <div>
                            <p class="text-sm font-medium text-gray-700 mb-3">
                                {{ $t('events.subscribe.howToSubscribe') }}
                            </p>
                            <div class="space-y-3">
                                <div class="rounded-lg border border-gray-100 bg-gray-50 p-3">
                                    <div class="flex items-center gap-2 mb-1.5">
                                        <Icon name="logos:google-calendar" class="size-4" />
                                        <span class="text-xs font-semibold text-gray-800">Google Calendar</span>
                                    </div>
                                    <p class="text-xs text-gray-600 leading-relaxed">
                                        {{ $t('events.subscribe.instructions.google') }}.
                                    </p>
                                </div>

                                <div class="rounded-lg border border-gray-100 bg-gray-50 p-3">
                                    <div class="flex items-center gap-2 mb-1.5">
                                        <Icon name="mdi:microsoft-outlook" class="size-4 text-[#0078D4]" />
                                        <span class="text-xs font-semibold text-gray-800">Outlook</span>
                                    </div>
                                    <p class="text-xs text-gray-600 leading-relaxed">
                                        {{ $t('events.subscribe.instructions.outlook') }}.
                                    </p>
                                </div>

                                <div class="rounded-lg border border-gray-100 bg-gray-50 p-3">
                                    <div class="flex items-center gap-2 mb-1.5">
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"
                                            class="size-4 shrink-0">
                                            <rect width="16" height="16" rx="3.5" fill="#fff" stroke="#e5e7eb" />
                                            <rect width="16" height="5" rx="0" fill="#FF3B30" />
                                            <rect width="16" height="5" rx="3.5" fill="#FF3B30" />
                                            <rect y="2" width="16" height="3" fill="#FF3B30" />
                                            <text x="8" y="13.5" text-anchor="middle" font-family="system-ui,sans-serif"
                                                font-size="7" font-weight="700" fill="#1d1d1f">31</text>
                                            <text x="8" y="4.8" text-anchor="middle" font-family="system-ui,sans-serif"
                                                font-size="3.5" font-weight="600" fill="#fff"
                                                letter-spacing="0.2">SUN</text>
                                        </svg>
                                        <span class="text-xs font-semibold text-gray-800">Apple Calendar</span>
                                    </div>
                                    <p class="text-xs text-gray-600 leading-relaxed">
                                        {{ $t('events.subscribe.instructions.apple') }}.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <!-- Roadmap #655: push the events into Google. Hidden unless the
                             backend says it is available, and for the duty schedule. -->
                        <div v-if="googleSection.view !== 'hidden'" class="border-t border-gray-200 pt-5"
                            data-testid="google-calendar-section" :data-view="googleSection.view">
                            <div class="flex items-center gap-2 mb-1.5">
                                <Icon name="logos:google-calendar" class="size-4" />
                                <p class="text-sm font-medium text-gray-700">
                                    {{ $t('events.subscribe.google.title') }}
                                </p>
                            </div>
                            <p class="text-xs text-gray-600 leading-relaxed mb-1.5">
                                {{ $t('events.subscribe.google.explanation') }}
                            </p>
                            <p class="text-xs text-gray-500 leading-relaxed mb-3" data-testid="google-calendar-two-calendars-note">
                                {{ $t('events.subscribe.google.twoCalendarsNote') }}
                            </p>

                            <Alert type="danger" :text="state.google.error" v-if="state.google.error" />

                            <button v-if="googleSection.view === 'connect'" type="button" data-testid="google-calendar-connect"
                                class="flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-medium text-white hover:bg-primary-700 transition-colors disabled:opacity-60"
                                :disabled="state.google.isBusy" @click="connectGoogle">
                                <Icon :name="state.google.isBusy ? 'ph:spinner' : 'ph:link'" class="size-3.5"
                                    :class="state.google.isBusy && 'animate-spin'" />
                                {{ $t('events.subscribe.google.connect') }}
                            </button>

                            <div v-else-if="googleSection.view === 'connected'"
                                class="flex items-center gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3">
                                <Icon name="ph:check-circle" class="size-4 shrink-0 text-green-600" />
                                <p class="flex-1 min-w-0 truncate text-xs text-gray-700">
                                    {{
                                        googleSection.email ?
                                            $t('events.subscribe.google.connectedAs', { email: googleSection.email }) :
                                            $t('events.subscribe.google.connected')
                                    }}
                                </p>
                                <button type="button"
                                    class="shrink-0 flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-60"
                                    :disabled="state.google.isBusy" @click="state.google.isConfirmDisconnectOpen = true"
                                    data-testid="google-calendar-disconnect">
                                    <Icon name="ph:link-break" class="size-3.5" />
                                    {{ $t('events.subscribe.google.disconnect') }}
                                </button>
                            </div>

                            <div v-else-if="googleSection.view === 'reconnect'"
                                class="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                                <Icon name="ph:warning" class="mt-0.5 size-4 shrink-0 text-amber-500" />
                                <div class="flex-1 min-w-0">
                                    <p class="text-xs text-amber-800 leading-relaxed">
                                        {{ $t('events.subscribe.google.needsReconnect') }}
                                    </p>
                                    <p v-if="googleSection.email" class="mt-1 truncate text-xs text-amber-700">
                                        {{ googleSection.email }}
                                    </p>
                                </div>
                                <div class="shrink-0 flex flex-col items-stretch gap-1.5">
                                    <button type="button"
                                        class="flex items-center justify-center gap-1.5 rounded-md border border-amber-400 bg-white px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100 transition-colors disabled:opacity-60"
                                        :disabled="state.google.isBusy" @click="connectGoogle" data-testid="google-calendar-reconnect">
                                        <Icon name="ph:arrows-clockwise" class="size-3.5"
                                            :class="state.google.isBusy && 'animate-spin'" />
                                        {{ $t('events.subscribe.google.reconnect') }}
                                    </button>
                                    <button type="button"
                                        class="flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-amber-700 hover:underline disabled:opacity-60"
                                        :disabled="state.google.isBusy" @click="state.google.isConfirmDisconnectOpen = true">
                                        {{ $t('events.subscribe.google.disconnect') }}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <!-- Nested in the window's body, so confirming doesn't count as a click outside it. -->
                    <DialogConfirmation :isModalOpen="state.google.isConfirmDisconnectOpen"
                        :title="$t('events.subscribe.google.disconnectTitle')"
                        :message="$t('events.subscribe.google.disconnectConfirm')"
                        :confirmLabel="$t('events.subscribe.google.disconnect')"
                        @close="state.google.isConfirmDisconnectOpen = false" @confirm="disconnectGoogle" />
                </LoadingSpinner>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import { myCalendarService } from '@/components/api/user/MyCalendarService'
import { googleCalendarService } from '@/components/api/user/GoogleCalendarService'
import {
    GOOGLE_CALENDAR_SIGNAL_CHANNEL,
    GOOGLE_SIGN_IN_WAIT_MS,
    googleCalendarSection,
    googleCalendarSignalFromStorage,
    googleSignInSettled,
    isGoogleCalendarConnectedMessage,
    readGoogleCalendarSignal,
    type GoogleCalendarSection,
} from '@/utils/googleCalendarSection'
import { useAlert } from '@/composables/alert'
import { useI18n } from 'vue-i18n'
import type { Error } from '@/types'

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    dutySchedule: {
        type: Boolean,
        default: false,
    },
})

const emit = defineEmits(['close'])

const urlInputRef = ref<HTMLInputElement | null>(null)

const state = reactive({
    isPageLoading: false,
    isRefreshing: false,
    copied: false,
    icalUrl: '',
    error: {} as Error,
    google: {
        // The raw status response; googleCalendarSection() decides what it means.
        status: null as unknown,
        isBusy: false,
        isConfirmDisconnectOpen: false,
        error: '',
    },
})

const { t } = useI18n()
const { successAlert } = useAlert()

// The duty schedule's URL carries shifts, which the Google connection doesn't push.
const googleSection = computed<GoogleCalendarSection>(() =>
    props.dutySchedule ? { view: 'hidden' } : googleCalendarSection(state.google.status))

watch(() => props.isModalOpen, (isOpen) => {
    if (isOpen) {
        fetchToken()
        if (!props.dutySchedule) fetchGoogleStatus()
    } else {
        state.icalUrl = ''
        state.error = {}
        state.copied = false
        state.google.status = null
        state.google.error = ''
        state.google.isConfirmDisconnectOpen = false
        stopWaitingForGoogle()
    }
})

onBeforeUnmount(() => stopWaitingForGoogle())

function closeModal() {
    emit('close')
}

async function fetchToken() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = props.dutySchedule
            ? await myCalendarService.getDutyScheduleIcalUrl()
            : await myCalendarService.getIcalToken()
        if (response?.url) {
            state.icalUrl = response?.url
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function regenerateToken() {
    state.error = {}
    state.isRefreshing = true
    try {
        const response = await myCalendarService.refreshIcalToken()
        if (props.dutySchedule) {
            // The refresh endpoint returns the calendar URL; re-fetch the
            // duty-schedule URL so the displayed path is correct.
            const dutyResponse = await myCalendarService.getDutyScheduleIcalUrl()
            if (dutyResponse?.url) {
                state.icalUrl = dutyResponse?.url
            }
        } else if (response?.url) {
            state.icalUrl = response?.url
        }
        state.copied = false
    } catch (error: any) {
        state.error = error
    }
    state.isRefreshing = false
}

// Roadmap #655. A failed or unknown answer (an older backend, the feature off)
// leaves the section hidden; it never shows an error in the window.
async function fetchGoogleStatus() {
    try {
        const response = await googleCalendarService.status()
        if (props.isModalOpen) state.google.status = response
    } catch {
        state.google.status = null
    }
}

let onGoogleMessage: ((event: MessageEvent) => void) | null = null
let onGoogleStorage: ((event: StorageEvent) => void) | null = null
let googleChannel: BroadcastChannel | null = null
let onWindowFocus: (() => void) | null = null
let stopWaitingTimer: ReturnType<typeof setTimeout> | null = null

async function connectGoogle() {
    state.google.error = ''
    // Opened inside the click, before waiting for the address, so the browser
    // doesn't treat it as an unasked pop-up; the address is filled in after.
    const popup = window.open('', 'citizenone-google-calendar', 'width=500,height=600')
    if (!popup) {
        state.google.error = t('events.subscribe.google.popupBlocked')
        return
    }
    state.google.isBusy = true
    try {
        const response = await googleCalendarService.authUrl()
        const url = response?.url ?? response?.data?.url
        if (typeof url !== 'string' || url === '') throw new globalThis.Error()
        popup.location.href = url
        startWaitingForGoogle()
    } catch (error: any) {
        popup.close()
        state.google.error = error?.message || t('events.subscribe.google.connectFailed')
    }
    state.google.isBusy = false
}

function startWaitingForGoogle() {
    stopWaitingForGoogle()

    // Ticket 09: the popup ends on the web app's completion page
    // (pages/google-calendar/complete.vue), which finishes the connection and
    // signals { type: 'google-calendar-connected', success } on this origin:
    // a BroadcastChannel, a storage event, and postMessage when Google's pages
    // left the opener in place. The first to arrive settles the wait.
    const settle = (success: boolean) => {
        stopWaitingForGoogle()
        if (success) {
            successAlert(`${t('alert.success')}!`, t('events.subscribe.google.connectedToast'))
        } else {
            state.google.error = t('events.subscribe.google.connectFailed')
        }
        fetchGoogleStatus()
    }

    onGoogleMessage = (event: MessageEvent) => {
        if (!isGoogleCalendarConnectedMessage(event, window.location.origin)) return
        settle(readGoogleCalendarSignal(event.data)?.success === true)
    }
    onGoogleStorage = (event: StorageEvent) => {
        const signal = googleCalendarSignalFromStorage(event)
        if (signal) settle(signal.success)
    }
    try {
        googleChannel = new BroadcastChannel(GOOGLE_CALENDAR_SIGNAL_CHANNEL)
        googleChannel.onmessage = (event: MessageEvent) => {
            const signal = readGoogleCalendarSignal(event.data)
            if (signal) settle(signal.success)
        }
    } catch {
        // Older browser: the storage event and the focus reload still work.
        googleChannel = null
    }

    // Google's sign-in pages can cut the link back to this window, so the
    // message may never come. Coming back to this window reloads the status
    // too, until it shows the connection.
    onWindowFocus = async () => {
        await fetchGoogleStatus()
        if (googleSignInSettled(googleSection.value)) stopWaitingForGoogle()
    }

    window.addEventListener('message', onGoogleMessage)
    window.addEventListener('storage', onGoogleStorage)
    window.addEventListener('focus', onWindowFocus)

    // A sign-in left open longer than its state lives can't connect any more:
    // stop listening then too, so focus doesn't reload the status for the
    // rest of the window's life.
    stopWaitingTimer = setTimeout(stopWaitingForGoogle, GOOGLE_SIGN_IN_WAIT_MS)
}

// Settled: the completion page's signal came (connected or failed), the
// status shows the connection, the window closed, or the sign-in ran out of time.
function stopWaitingForGoogle() {
    if (typeof window === 'undefined') return
    if (onGoogleMessage) window.removeEventListener('message', onGoogleMessage)
    if (onGoogleStorage) window.removeEventListener('storage', onGoogleStorage)
    if (onWindowFocus) window.removeEventListener('focus', onWindowFocus)
    if (stopWaitingTimer) clearTimeout(stopWaitingTimer)
    googleChannel?.close()
    onGoogleMessage = null
    onGoogleStorage = null
    googleChannel = null
    onWindowFocus = null
    stopWaitingTimer = null
}

async function disconnectGoogle() {
    state.google.error = ''
    state.google.isBusy = true
    try {
        await googleCalendarService.disconnect()
        successAlert(`${t('alert.success')}!`, t('events.subscribe.google.disconnectedToast'))
    } catch (error: any) {
        state.google.error = error?.message || t('alert.somethingWentWrong')
    }
    await fetchGoogleStatus()
    state.google.isBusy = false
}

function selectAll() {
    urlInputRef.value?.select()
}

async function copyUrl() {
    if (!state.icalUrl) return
    try {
        await navigator.clipboard.writeText(state.icalUrl)
        state.copied = true
        setTimeout(() => { state.copied = false }, 2000)
    } catch {
        // Fallback for older browsers
        urlInputRef.value?.select()
        document.execCommand('copy')
        state.copied = true
        setTimeout(() => { state.copied = false }, 2000)
    }
}
</script>
