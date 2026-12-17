<template>
    <div class="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <Head>
            <Title>{{ $t('events.subscribe.google.complete.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            <!-- The app is client-rendered; this covers a crawler that renders the page. -->
            <Meta name="robots" content="noindex, nofollow" />
        </Head>

        <div class="w-full max-w-sm rounded-lg bg-white p-6 text-center shadow-sm ring-1 ring-gray-100"
            data-testid="google-calendar-complete" :data-view="state.view">
            <div class="mb-3 flex items-center justify-center gap-2">
                <Icon name="logos:google-calendar" class="size-5" />
                <p class="text-sm font-semibold text-gray-800">{{ $t('events.subscribe.google.complete.title') }}</p>
            </div>

            <div v-if="state.view === 'working'" class="flex items-center justify-center gap-2 text-sm text-gray-600">
                <Icon name="ph:spinner" class="size-4 animate-spin" />
                {{ $t('events.subscribe.google.complete.working') }}
            </div>

            <div v-else-if="state.view === 'connected'" class="space-y-2">
                <Icon name="ph:check-circle" class="size-8 text-green-600" />
                <p class="text-sm text-gray-700">{{ $t('events.subscribe.google.complete.connected') }}</p>
            </div>

            <div v-else class="space-y-3">
                <Icon name="ph:warning" class="size-8 text-amber-500" />
                <p class="text-sm text-gray-700" data-testid="google-calendar-complete-message">
                    {{
                        state.view === 'signedOut' ?
                            $t('events.subscribe.google.complete.signedOut') :
                            (state.message || $t('events.subscribe.google.complete.failed'))
                    }}
                </p>
                <button type="button"
                    class="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                    @click="closeWindow">
                    {{ $t('events.subscribe.google.complete.close') }}
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
// Roadmap #655 (09): the last page of the Google Calendar sign-in popup.
// The backend's public callback stores nothing; it sends the popup here with
// a one-time code, and this page finishes the connection signed in as the
// employee (POST /user/google-calendar/complete). The backend connects only
// when the signed-in employee is the one who started the sign-in.
//
// No layout: the user layout loads the whole app shell and sends a visitor
// who isn't signed in to the login page; here that would put the sign-in
// form inside the popup. This page says so itself and never navigates.
import { googleCalendarService } from '@/components/api/user/GoogleCalendarService'
import {
    GOOGLE_CALENDAR_SIGNAL_CHANNEL,
    GOOGLE_CALENDAR_SIGNAL_KEY,
    completionCodeFrom,
    googleCalendarCompletionOutcome,
    googleCalendarSignal,
} from '@/utils/googleCalendarSection'
import { useUserStore } from '@/store/user'
import { useI18n } from 'vue-i18n'

definePageMeta({
    layout: false,
})

const runtimeConfig = useRuntimeConfig()
const route = useRoute()
const userStore = useUserStore() as any
const { locale } = useI18n()

// The employee's language from the last sign-in in this browser.
if (userStore.getLanguage) locale.value = userStore.getLanguage

const state = reactive({
    view: 'working' as 'working' | 'connected' | 'signedOut' | 'failed',
    message: null as string | null,
})

onMounted(() => complete())

async function complete() {
    const code = completionCodeFrom(route.query.code)

    if (!code) {
        finish('failed')
        return
    }
    if (!localStorage.getItem('_token')) {
        finish('signedOut')
        return
    }

    try {
        const { status, body } = await googleCalendarService.complete(code)
        const outcome = googleCalendarCompletionOutcome(status, body)
        finish(outcome.view, outcome.view === 'failed' ? outcome.message : null)
    } catch {
        // No answer at all (offline, blocked).
        finish('failed')
    }
}

function finish(view: 'connected' | 'signedOut' | 'failed', message: string | null = null) {
    state.view = view
    state.message = message
    tellTheWindow(view === 'connected')

    // Done: the window shows the connection. A refusal stays on screen, since
    // only this page says why.
    if (view === 'connected') setTimeout(closeWindow, 1200)
}

// The window that opened the popup listens on all three; whichever arrives
// first settles it. All of them stay on the web app's own origin.
function tellTheWindow(success: boolean) {
    const signal = googleCalendarSignal(success)

    try {
        const channel = new BroadcastChannel(GOOGLE_CALENDAR_SIGNAL_CHANNEL)
        channel.postMessage(signal)
        channel.close()
    } catch {
        // Older browser: the storage event below still reaches the window.
    }

    try {
        // A fresh value each time, so the storage event fires even for a repeat.
        localStorage.setItem(GOOGLE_CALENDAR_SIGNAL_KEY, JSON.stringify({ ...signal, at: Date.now() }))
        localStorage.removeItem(GOOGLE_CALENDAR_SIGNAL_KEY)
    } catch {
        // Storage full or blocked.
    }

    try {
        window.opener?.postMessage(signal, window.location.origin)
    } catch {
        // Google's pages cut the opener, or it is another origin by now.
    }
}

function closeWindow() {
    window.close()
}
</script>
