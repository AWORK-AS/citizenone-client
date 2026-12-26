<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('protocolKiosk.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>{{ $t('protocolKiosk.title') }}</template>

            <LoadingSpinner :isActive="state.isLoading">
                <div class="mt-8 max-w-4xl space-y-5">
                    <Alert type="danger" :text="state.error?.message" v-if="state.error?.message" />

                    <p class="text-sm text-slate-500">{{ $t('protocolKiosk.subtitle') }}</p>

                    <!-- A token was just made: it is shown here once -->
                    <div v-if="state.newToken" data-testid="kiosk-token-box"
                        class="space-y-3 rounded-xl border border-primary-200 bg-primary-50 p-5">
                        <p class="text-sm font-semibold text-slate-900">{{ $t('protocolKiosk.tokenTitle', { name: state.newToken.name }) }}</p>
                        <p class="text-sm text-slate-600">{{ $t('protocolKiosk.tokenHint', { url: kioskUrl }) }}</p>
                        <div class="flex flex-wrap items-center gap-2">
                            <code data-testid="kiosk-token" class="break-all rounded-lg bg-white px-3 py-2 text-sm text-slate-900">{{ state.newToken.token }}</code>
                            <FormButton buttonStyle="action" @click="copyToken">
                                <Icon name="ph:copy" class="h-4 w-4" />
                                {{ state.copied ? $t('protocolKiosk.copied') : $t('protocolKiosk.copy') }}
                            </FormButton>
                            <FormButton buttonStyle="action" @click="state.newToken = null">{{ $t('protocolKiosk.done') }}</FormButton>
                        </div>
                    </div>

                    <!-- New tablet -->
                    <form class="flex flex-wrap items-end gap-3 rounded-xl border border-surface-200 bg-white p-5 shadow-sm"
                        @submit.prevent="create">
                        <div class="min-w-64 flex-1">
                            <FormLabel for="kiosk-name" :label="$t('protocolKiosk.name')" />
                            <FormTextField id="kiosk-name" name="kiosk-name" v-model="state.name"
                                :placeholder="$t('protocolKiosk.namePlaceholder')" :maxLength="100" />
                        </div>
                        <FormButton buttonStyle="primary" type="submit" :disabled="!state.name.trim() || state.isSaving">
                            <Icon name="ph:plus" class="h-4 w-4" />
                            {{ $t('protocolKiosk.add') }}
                        </FormButton>
                    </form>

                    <p v-if="!state.kiosks.length" class="text-sm text-slate-400">{{ $t('protocolKiosk.empty') }}</p>

                    <ul v-else class="divide-y divide-surface-100 rounded-xl border border-surface-200 bg-white shadow-sm">
                        <li v-for="kiosk in state.kiosks" :key="kiosk.uuid" data-testid="kiosk-row"
                            class="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                            <div>
                                <p class="text-sm font-semibold text-slate-900">{{ kiosk.name }}</p>
                                <p class="text-xs text-slate-400">
                                    {{ kiosk.last_seen_at ? $t('protocolKiosk.lastSeen', { time: formatTime(kiosk.last_seen_at) }) : $t('protocolKiosk.neverSeen') }}
                                </p>
                            </div>
                            <div class="flex items-center gap-2">
                                <FormButton buttonStyle="action" @click="renew(kiosk)">
                                    <Icon name="ph:key" class="h-4 w-4" />
                                    {{ $t('protocolKiosk.renew') }}
                                </FormButton>
                                <FormButton buttonStyle="action" @click="remove(kiosk)">
                                    <Icon name="ph:trash" class="h-4 w-4" />
                                    {{ $t('protocolKiosk.delete') }}
                                </FormButton>
                            </div>
                        </li>
                    </ul>
                </div>
            </LoadingSpinner>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { useI18n } from 'vue-i18n'
import { protocolKioskService } from '@/components/api/user/ProtocolKioskService'

/**
 * Roadmap #397: pair the tablets where citizens check in and out with their
 * health insurance card. A tablet opens /kiosk and is given the token from here.
 */
definePageMeta({ middleware: ['require-admin'] })

const runtimeConfig = useRuntimeConfig()
const { t } = useI18n()

const breadcrumbLinks = [
    { name: 'protocolKiosk.title', translate: true, href: '/settings/protocol-kiosks' },
]

const kioskUrl = computed(() => (import.meta.client ? window.location.origin : '') + '/kiosk')

const state = reactive({
    error: {} as any,
    isLoading: false,
    isSaving: false,
    kiosks: [] as any[],
    name: '',
    newToken: null as null | { name: string, token: string },
    copied: false,
})

const formatTime = (value: string) => moment(value).format('D MMM HH:mm')

onMounted(load)

async function load() {
    state.isLoading = true
    state.error = {}
    try {
        const response = await protocolKioskService.getKiosks()
        state.kiosks = response?.data ?? []
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}

async function create() {
    state.isSaving = true
    state.error = {}
    try {
        const response = await protocolKioskService.createKiosk({ name: state.name.trim() })
        state.newToken = { name: response.data.name, token: response.token }
        state.name = ''
        await load()
    } catch (error: any) {
        state.error = error
    }
    state.isSaving = false
}

async function renew(kiosk: any) {
    if (!window.confirm(t('protocolKiosk.confirmRenew', { name: kiosk.name }))) return
    state.error = {}
    try {
        const response = await protocolKioskService.renewToken(kiosk.uuid)
        state.newToken = { name: response.data.name, token: response.token }
        await load()
    } catch (error: any) {
        state.error = error
    }
}

async function remove(kiosk: any) {
    if (!window.confirm(t('protocolKiosk.confirmDelete', { name: kiosk.name }))) return
    state.error = {}
    try {
        await protocolKioskService.deleteKiosk(kiosk.uuid)
        await load()
    } catch (error: any) {
        state.error = error
    }
}

async function copyToken() {
    if (!state.newToken) return
    try {
        await navigator.clipboard.writeText(state.newToken.token)
        state.copied = true
        setTimeout(() => (state.copied = false), 2000)
    } catch { /* the token stays on screen to copy by hand */ }
}
</script>
