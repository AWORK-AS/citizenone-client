<template>
    <!-- Roadmap #280: a medicine QR code that opened in a phone's browser. -->
    <div class="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 py-12" data-testid="open-in-app">
        <Head>
            <Title>{{ $t('openInApp.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            <Meta v-if="bannerContent" name="apple-itunes-app" :content="bannerContent" />
        </Head>

        <div class="w-full max-w-sm space-y-6 rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
            <div class="flex justify-center">
                <Logo />
            </div>
            <div class="space-y-2">
                <h1 class="text-xl font-semibold text-slate-900">{{ $t('openInApp.title') }}</h1>
                <p class="text-sm text-slate-600">{{ $t('openInApp.body') }}</p>
            </div>

            <template v-if="links">
                <a :href="links.app" data-testid="open-in-app-link"
                    class="flex w-full items-center justify-center gap-x-2 rounded-xl bg-primary px-4 py-3 text-base font-semibold text-white shadow-sm hover:bg-primary/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50">
                    <Icon name="ph:device-mobile" class="h-5 w-5" aria-hidden="true" />
                    {{ $t('openInApp.openButton') }}
                </a>

                <div class="space-y-2">
                    <p class="text-xs text-slate-500">{{ $t('openInApp.notInstalled') }}</p>
                    <div class="grid grid-cols-2 gap-2">
                        <a v-for="store in stores" :key="store.key" :href="store.url" target="_blank" rel="noopener"
                            :data-testid="`open-in-app-store-${store.key}`"
                            class="flex items-center justify-center gap-x-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                            <Icon :name="store.icon" class="h-4 w-4" aria-hidden="true" />
                            {{ store.label }}
                        </a>
                    </div>
                </div>

                <NuxtLink :to="links.login" data-testid="open-in-app-browser"
                    class="inline-block text-sm font-medium text-tertiary underline-offset-2 hover:underline">
                    {{ $t('openInApp.continueInBrowser') }}
                </NuxtLink>
            </template>
            <NuxtLink v-else to="/" class="inline-block text-sm font-medium text-tertiary hover:underline">
                {{ $t('openInApp.continueInBrowser') }}
            </NuxtLink>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { APP_STORE_URL, PLAY_STORE_URL, isUuid, medicineLinks, smartAppBannerContent, storeButtons } from '@/utils/openInApp'

const route = useRoute()
const runtimeConfig = useRuntimeConfig()

const uuid = computed(() => String(route.params.uuid ?? ''))
// Only a well-formed uuid ends up in a link.
const links = computed(() => (isUuid(uuid.value) ? medicineLinks(uuid.value) : null))

const origin = typeof window !== 'undefined' ? window.location.origin : ''
const bannerContent = computed(() => (isUuid(uuid.value) && origin ? smartAppBannerContent(uuid.value, origin) : ''))

const STORES = {
    ios: { key: 'ios', label: 'App Store', icon: 'ph:apple-logo-fill', url: APP_STORE_URL },
    android: { key: 'android', label: 'Google Play', icon: 'ph:google-play-logo-fill', url: PLAY_STORE_URL },
} as const
const stores = computed(() => storeButtons(navigator.userAgent, navigator.maxTouchPoints).map((key) => STORES[key]))
</script>
