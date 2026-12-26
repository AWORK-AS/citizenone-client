<template>
    <Head>
        <Title>{{ $t('protocolKiosk.kiosk.scanTitle') }} - {{ runtimeConfig?.public?.appName }}</Title>
    </Head>

    <div class="fixed inset-0 overflow-hidden bg-[#0a1f33] text-white" @click="focusScanner">
        <!-- Pairing: the tablet has no token yet -->
        <div v-if="mode === 'pair'" class="flex h-full flex-col items-center justify-center gap-8 px-6 text-center">
            <h1 class="text-4xl font-light">{{ $t('protocolKiosk.kiosk.pairTitle') }}</h1>
            <p class="text-lg text-white/70">{{ $t('protocolKiosk.kiosk.pairHint') }}</p>
            <form class="flex w-full max-w-xl flex-col items-center gap-4" @submit.prevent="pair">
                <input v-model="tokenInput" data-testid="kiosk-token-input" autocomplete="off"
                    :placeholder="$t('protocolKiosk.kiosk.tokenPlaceholder')"
                    class="w-full rounded-2xl border border-white/20 bg-white/10 px-6 py-4 text-center text-2xl text-white placeholder-white/30 focus:border-[#2dbab2] focus:outline-none" />
                <button type="submit" :disabled="!tokenInput.trim() || busy"
                    class="rounded-lg bg-[#2dbab2] px-8 py-3 text-lg font-semibold text-white transition disabled:opacity-40">
                    {{ $t('protocolKiosk.kiosk.connect') }}
                </button>
                <p v-if="pairError" class="text-lg text-[#fecaca]">{{ pairError }}</p>
            </form>
        </div>

        <!-- Ready to scan, or showing the answer to the last scan -->
        <div v-else class="flex h-full flex-col items-center justify-center gap-10 px-6 text-center">
            <p class="absolute left-6 top-4 text-sm uppercase tracking-widest text-[#2dbab2]">{{ kioskName }}</p>

            <div v-if="result" data-testid="kiosk-result" class="flex flex-col items-center gap-6"
                :class="result.ok ? 'text-[#86efac]' : 'text-[#fecaca]'">
                <Icon :name="result.ok ? 'ph:check-circle' : 'ph:warning-circle'" class="size-32" />
                <p class="text-6xl font-light">{{ result.title }}</p>
                <p v-if="result.detail" class="text-3xl font-light text-white/80">{{ result.detail }}</p>
            </div>

            <div v-else class="flex flex-col items-center gap-6">
                <Icon name="ph:identification-card" class="size-32 text-[#2dbab2]" />
                <h1 class="text-5xl font-light">{{ $t('protocolKiosk.kiosk.scanTitle') }}</h1>
                <p class="text-xl text-white/70">{{ $t('protocolKiosk.kiosk.scanHint') }}</p>
            </div>

            <!-- The scanner types the number like a keyboard and presses Enter. The field also
                 works by hand, for a card that will not read. -->
            <form class="flex flex-col items-center gap-2" @submit.prevent="submitScan">
                <label for="kiosk-scan" class="text-sm text-white/50">{{ $t('protocolKiosk.kiosk.manualLabel') }}</label>
                <input id="kiosk-scan" ref="scanInput" v-model="scanValue" data-testid="kiosk-scan-input"
                    type="password" inputmode="numeric" autocomplete="off" :disabled="busy"
                    class="w-72 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-center text-xl tracking-widest text-white focus:border-[#2dbab2] focus:outline-none" />
            </form>

            <button class="absolute bottom-4 right-6 text-xs text-white/30 hover:text-white/60" @click.stop="unpair">
                {{ $t('protocolKiosk.kiosk.unpair') }}
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'

/**
 * Roadmap #397: the check-in tablet. No login. It pairs once with a token from
 * Settings → Check-in tablets and keeps it. A citizen scans their health
 * insurance card (the scanner types the CPR number like a keyboard) and is checked
 * in or out of today's protocol. The number goes straight to the server and is
 * never kept here, and the answer only shows the first name.
 */
definePageMeta({ layout: false })

const runtimeConfig = useRuntimeConfig()
const { t, locale } = useI18n()

const TOKEN_KEY = 'citizenone-protocol-kiosk-token'
const RESULT_MS = 5000
// The app's locale codes are not language tags.
const LANGUAGE_TAGS: Record<string, string> = { dk: 'da', en: 'en', no: 'no', sv: 'sv' }

const mode = ref<'loading' | 'pair' | 'scan'>('loading')
const kioskName = ref('')
const tokenInput = ref('')
const pairError = ref('')
const busy = ref(false)
const scanValue = ref('')
const scanInput = ref<HTMLInputElement | null>(null)
const result = ref<null | { ok: boolean, title: string, detail: string }>(null)
let resultTimer: ReturnType<typeof setTimeout> | null = null

function readToken(): string | null {
    try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
}

function writeToken(token: string | null) {
    try {
        if (token) localStorage.setItem(TOKEN_KEY, token)
        else localStorage.removeItem(TOKEN_KEY)
    } catch { /* storage blocked: the tablet pairs again after a reload */ }
}

async function api(path: string, token: string, options: any = {}) {
    return await $fetch<any>(path, {
        baseURL: runtimeConfig.public.apiBaseURL,
        headers: {
            Accept: 'application/json',
            'Accept-Language': LANGUAGE_TAGS[locale.value] ?? 'da',
            Authorization: `Bearer ${token}`,
        },
        ...options,
    })
}

async function connect(token: string): Promise<boolean> {
    try {
        const status = await api('/protocol-kiosk/status', token)
        kioskName.value = status.name
        writeToken(token)
        mode.value = 'scan'
        nextTick(focusScanner)
        return true
    } catch {
        return false
    }
}

async function pair() {
    busy.value = true
    pairError.value = ''
    if (!(await connect(tokenInput.value.trim()))) pairError.value = t('protocolKiosk.kiosk.invalidToken')
    busy.value = false
}

function unpair() {
    writeToken(null)
    tokenInput.value = ''
    mode.value = 'pair'
}

function focusScanner() {
    if (mode.value === 'scan') scanInput.value?.focus()
}

function show(ok: boolean, title: string, detail = '') {
    result.value = { ok, title, detail }
    if (resultTimer) clearTimeout(resultTimer)
    resultTimer = setTimeout(() => {
        result.value = null
        nextTick(focusScanner)
    }, RESULT_MS)
}

async function submitScan() {
    // A card reader may add framing around the number: take the CPR out of it.
    const match = scanValue.value.match(/(\d{6})\s*-?\s*(\d{4})/)
    scanValue.value = ''
    const token = readToken()
    if (!token || busy.value) return

    if (!match) {
        show(false, t('protocolKiosk.kiosk.scanTitle'))
        return
    }

    busy.value = true
    try {
        const answer = await api('/protocol-kiosk/scan', token, { method: 'POST', body: { cpr: match[1] + match[2] } })
        const time = (answer.entry?.[answer.action === 'checked_in' ? 'checked_in_at' : 'checked_out_at'] ?? '').slice(11, 16)
        if (answer.action === 'checked_in') {
            show(true, t('protocolKiosk.kiosk.welcomeIn', { name: answer.firstname }), t('protocolKiosk.kiosk.checkedInAt', { time }))
        } else {
            show(true, t('protocolKiosk.kiosk.goodbye', { name: answer.firstname }), t('protocolKiosk.kiosk.checkedOutAt', { time }))
        }
    } catch (error: any) {
        if (error?.response?.status === 401) return unpair()
        const data = error?.response?._data
        show(false, data?.message ?? t('protocolKiosk.kiosk.offline'), data?.firstname ?? '')
    }
    busy.value = false
    nextTick(focusScanner)
}

onMounted(async () => {
    const token = readToken()
    if (token && (await connect(token))) return
    mode.value = 'pair'
})

onBeforeUnmount(() => {
    if (resultTimer) clearTimeout(resultTimer)
})
</script>
