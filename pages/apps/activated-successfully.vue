<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('apps.apps') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <div class="mx-auto mt-10 w-full max-w-xl">
                <div class="ring-1 ring-gray-200 rounded-md p-8 xl:p-10">
                    <div class="mx-auto max-w-fit bg-green-600 rounded-full p-4 flex items-center justify-center">
                        <Icon name="ph:check-bold" class="h-7 w-7 text-white" aria-hidden="true" />
                    </div>
                    <div class="mt-4 text-center">
                        <h2 class="text-3xl font-extrabold text-gray-900">
                            {{ $t('apps.activation.activatedSuccessfully') }}!
                        </h2>
                        <p class="mt-2 text-sm text-gray-600">
                            {{ $t('apps.activation.activationSuccessMessage') }}.
                        </p>
                    </div>
                    <div class="mt-8">
                        <div class="mt-6 space-y-3">
                            <FormButton v-if="setupRoute" type="button" buttonStyle="primary" class="w-full"
                                @click="navigateTo(setupRoute)">
                                {{ $t('apps.goToSetup') }}
                            </FormButton>
                            <FormButton type="submit" :buttonStyle="setupRoute ? 'cancel' : 'primary'" class="w-full"
                                @click="navigateTo('/overview')">
                                {{ $t('subscription.subscribed.goHome') }}
                            </FormButton>
                        </div>
                    </div>

                    <!-- Post-activation cross-sell: related apps in the same category -->
                    <ModulesUserAppCrossSell :categorySlug="category" :excludeUuid="exclude" />
                </div>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { appService } from '@/components/api/user/AppService'
import { useAppTours } from '@/composables/useAppTours'
import { userService } from '@/components/api/user/UserService'
import { useUserStore } from '@/store/user'

const runtimeConfig = useRuntimeConfig()
const route = useRoute()
const category = (route.query.category as string) || ''
const exclude = (route.query.exclude as string) || ''

// Apps with an in-product setup page the user can jump to after activation
const appSetupRoutes: Record<string, string> = {
    'surveys': '/surveys',
    'invoicing': '/invoicing',
}

const { getTour } = useAppTours()
const userStore = useUserStore() as any

// The user's app flags (e.g. has_booking_app_access, which shows the calendar's Bookings tab and the
// Colleagues page's "Give booking access") are read at sign-in. Re-read them now the app is on, so
// it shows at once instead of only after signing out and in again.
async function refreshUser() {
    try {
        const response = await userService.getUser()
        if (response?.data) userStore.setUser(response.data)
    } catch (_) { /* the next sign-in picks it up */ }
}

const setupRoute = ref('')

onMounted(async () => {
    refreshUser()
    if (!exclude) return
    try {
        const response = await appService.getApp(exclude)
        const genericName = response?.data?.generic_name
        if (genericName && appSetupRoutes[genericName]) {
            const route = appSetupRoutes[genericName]
            setupRoute.value = getTour(genericName)
                ? `${route}${route.includes('?') ? '&' : '?'}tour=${genericName}`
                : route
        }
    } catch {
        // No setup shortcut; the home button still works
    }
})

const breadcrumbLinks = [
    {
        name: 'apps.apps',
        translate: true,
        href: '/apps',
    },
    {
        name: 'apps.activation.activationSuccessful',
        translate: true,
        href: `/apps/activated-successfully`,
    },
]
</script>