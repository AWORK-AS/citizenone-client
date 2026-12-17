<template>
    <LoadingSpinner :isActive="state.isPageLoading">
        <TransitionRoot as="template" :show="sidebarOpen">
            <Dialog as="div" class="relative z-50 lg:hidden" @close="sidebarOpen = false">
                <TransitionChild as="template" enter="transition-opacity ease-linear duration-300"
                    enter-from="opacity-0" enter-to="opacity-100" leave="transition-opacity ease-linear duration-300"
                    leave-from="opacity-100" leave-to="opacity-0">
                    <div class="fixed inset-0 bg-primary/80" />
                </TransitionChild>

                <div class="fixed inset-0 flex">
                    <TransitionChild as="template" enter="transition ease-in-out duration-300 transform"
                        enter-from="-translate-x-full" enter-to="translate-x-0"
                        leave="transition ease-in-out duration-300 transform" leave-from="translate-x-0"
                        leave-to="-translate-x-full">
                        <DialogPanel class="relative mr-16 flex w-full max-w-xs flex-1">
                            <TransitionChild as="template" enter="ease-in-out duration-300" enter-from="opacity-0"
                                enter-to="opacity-100" leave="ease-in-out duration-300" leave-from="opacity-100"
                                leave-to="opacity-0">
                                <div class="absolute left-full top-0 flex w-16 justify-center pt-5">
                                    <button type="button" class="-m-2.5 p-2.5" @click="sidebarOpen = false">
                                        <span class="sr-only">Close sidebar</span>
                                        <Icon name="heroicons:x-mark" class="h-6 w-6 text-white" aria-hidden="true" />
                                    </button>
                                </div>
                            </TransitionChild>
                            <div
                                class="flex grow flex-col gap-y-5 overflow-y-auto bg-gradient-to-b from-sidebar to-sidebar-dark px-6 pb-4">
                                <div class="mt-5">
                                    <span @click="navigateTo('/citizen/overview')">
                                        <span class="flex items-center gap-x-2.5">
                                            <img src="/img/icons/asset-app.png" alt="CitizenOne"
                                                class="h-7 w-7 object-contain" />
                                            <span class="text-primary font-semibold text-lg">CitizenOne™</span>
                                        </span>
                                    </span>
                                </div>
                                <nav class="flex flex-1 flex-col mt-3">
                                    <ul role="list" class="flex flex-1 flex-col gap-y-7">
                                        <li>
                                            <ul role="list" class="-mx-2 space-y-1">
                                                <li v-for="item in visibleNavigation" :key="item.name">
                                                    <div v-if="!item.children" @click="navigateTo(item.href)"
                                                        :class="[item.activeRouteNames.includes($route.name) ? 'sidebar-item sidebar-item-active' : 'sidebar-item sidebar-item-inactive', 'group flex gap-x-3 p-2 text-sm leading-6 font-semibold cursor-pointer']">
                                                        <Icon :name="item.icon" class="h-5 w-5 shrink-0"
                                                            aria-hidden="true" />
                                                        <span v-if="item.name === 'Overview'">
                                                            {{ $t('sidebar.overview') }}
                                                        </span>
                                                        <span v-if="item.name === 'Messages'">
                                                            {{ $t('sidebar.messages') }}
                                                        </span>
                                                        <span v-if="item.name === 'Duty schedules'">
                                                            {{ customPagesStore.getCustomPagesName?.dutySchedules }}
                                                        </span>
                                                        <span v-if="item.name === 'Calendar'">
                                                            {{ $t('sidebar.calendar') }}
                                                        </span>
                                                        <span v-if="item.name === 'Protocols'">
                                                            {{ $t('sidebar.protocols') }}
                                                        </span>
                                                        <span v-if="item.name === 'Surveys'">
                                                            {{ $t('sidebar.surveys') }}
                                                        </span>
                                                    </div>
                                                    <Disclosure as="div" v-else v-slot="{ open }">
                                                        <DisclosureButton
                                                            :class="[item.activeRouteNames.includes($route.name) ? 'text-secondary-25' : 'text-secondary-100', 'group flex items-center w-full text-left rounded-md p-2 gap-x-3 text-sm leading-6 font-semibold text-secondary-25']">
                                                            <Icon :name="item.icon" class="h-5 w-5 shrink-0"
                                                                :class="[item.activeRouteNames.includes($route.name) ? 'text-secondary-25' : 'text-secondary-100']"
                                                                aria-hidden="true" />
                                                            {{ item.name }}
                                                            <Icon name="heroicons:chevron-right-20-solid"
                                                                :class="[open ? 'rotate-90 text-white' : 'text-secondary-100', 'ml-auto h-5 w-5 shrink-0']"
                                                                aria-hidden="true" />
                                                        </DisclosureButton>
                                                        <DisclosurePanel as="ul" class="mt-1 px-2">
                                                            <div v-for="subItem in item.children" :key="subItem.name">
                                                                <DisclosureButton as="div"
                                                                    @click="navigateTo(subItem.href)"
                                                                    :class="[subItem.current ? 'text-secondary-25' : 'text-secondary-100', 'py-2 pr-2 pl-9 flex gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold']">
                                                                    {{ subItem.name }}
                                                                </DisclosureButton>
                                                            </div>
                                                        </DisclosurePanel>
                                                    </Disclosure>
                                                </li>
                                            </ul>
                                        </li>
                                    </ul>
                                </nav>
                            </div>
                        </DialogPanel>
                    </TransitionChild>
                </div>
            </Dialog>
        </TransitionRoot>

        <!-- Static sidebar for desktop -->
        <div class="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-72 lg:flex-col">
            <div
                class="overflow-clip relative flex grow flex-col gap-y-5 bg-gradient-to-b from-sidebar to-sidebar-dark px-6 pb-4">

                <div class="z-20 mt-5">
                    <span @click="navigateTo('/citizen/overview')" class="cursor-pointer flex items-center gap-x-2.5">
                        <img src="/img/icons/asset-app.png" alt="CitizenOne" class="h-7 w-7 object-contain" />
                        <span class="text-primary font-semibold text-lg">CitizenOne™</span>
                    </span>
                </div>
                <nav class="z-20 flex flex-1 flex-col mt-3">
                    <ul role="list" class="flex flex-1 flex-col gap-y-7">
                        <li>
                            <ul role="list" class="-mx-2 space-y-1">
                                <li v-for="item in visibleNavigation" :key="item.name">
                                    <div v-if="!item.children" @click="navigateTo(item.href)"
                                        :class="[item.activeRouteNames.includes($route.name) ? 'sidebar-item sidebar-item-active' : 'sidebar-item sidebar-item-inactive', 'group flex gap-x-3 p-3 text-sm leading-6 font-semibold cursor-pointer']">
                                        <Icon :name="item.icon" class="h-6 w-6 shrink-0" aria-hidden="true" />
                                        <span v-if="item.name === 'Overview'">
                                            {{ $t('sidebar.overview') }}
                                        </span>
                                        <span v-if="item.name === 'Messages'">
                                            {{ $t('sidebar.messages') }}
                                        </span>
                                        <span v-if="item.name === 'Duty schedules'">
                                            {{ customPagesStore.getCustomPagesName?.dutySchedules }}
                                        </span>
                                        <span v-if="item.name === 'Calendar'">
                                            {{ $t('sidebar.calendar') }}
                                        </span>
                                        <span v-if="item.name === 'Protocols'">
                                            {{ $t('sidebar.protocols') }}
                                        </span>
                                        <span v-if="item.name === 'Surveys'">
                                            {{ $t('sidebar.surveys') }}
                                        </span>
                                    </div>
                                    <Disclosure as="div" v-else v-slot="{ open }">
                                        <DisclosureButton
                                            :class="[item.activeRouteNames.includes($route.name) ? 'text-secondary-25' : 'text-secondary-100 hover:text-secondary-25 hover:bg-sky-500/10', 'group flex items-center w-full text-left rounded-md p-2 gap-x-3 text-sm leading-6 font-semibold text-secondary-25']">
                                            <Icon :name="item.icon" class="h-5 w-5 shrink-0 text-secondary-25"
                                                aria-hidden="true" />
                                            {{ item.name }}
                                            <Icon name="heroicons:chevron-right-20-solid"
                                                :class="[open ? 'rotate-90 text-secondary-25' : 'text-secondary-25 hover:text-secondary-100', 'ml-auto h-5 w-5 shrink-0']"
                                                aria-hidden="true" />
                                        </DisclosureButton>
                                        <DisclosurePanel as="ul" class="mt-1 px-2">
                                            <div v-for="subItem in item.children" :key="subItem.name">
                                                <DisclosureButton as="div" @click="navigateTo(subItem.href)"
                                                    :class="[subItem.current ? 'text-secondary-25' : 'text-secondary-25 hover:text-secondary-100 hover:bg-sky-500/10', 'py-2 pr-2 pl-9 flex gap-x-3 rounded-md p-2 text-sm leading-6 font-semibold']">
                                                    {{ subItem.name }}
                                                </DisclosureButton>
                                            </div>
                                        </DisclosurePanel>
                                    </Disclosure>
                                </li>
                            </ul>
                        </li>
                        <li class="mt-auto space-y-2">
                            <ModulesUserSidebarCompanyId />
                        </li>
                    </ul>
                </nav>
            </div>
        </div>

        <div class="lg:pl-72 bg-gray-50 min-h-screen">
            <div
                class="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-3 border-b border-gray-200 bg-white px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
                <button type="button" class="-m-2.5 p-2.5 text-gray-700 lg:hidden" @click="sidebarOpen = true">
                    <span class="sr-only">Open sidebar</span>
                    <Icon name="heroicons:bars-3" class="h-6 w-6" aria-hidden="true" />
                </button>

                <!-- Separator -->
                <div class="h-6 w-px bg-primary/10 lg:hidden" aria-hidden="true" />

                <div class="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
                    <div
                        class="flex-1 flex flex-col justify-center gap-x-2 md:flex-row md:items-center md:justify-start">
                        <p class="text-sm md:text-base font-medium truncate max-w-24 md:max-w-fit">
                            {{ userStore.getUser?.company?.name }}
                        </p>
                    </div>
                    <div class="flex items-center gap-x-1 lg:gap-x-3">
                        <button type="button" class="mr-4 p-2.5 relative text-primary hover:text-primary-700"
                            @click="navigateTo('/citizen/messages')">
                            <Icon name="ph:chat-circle" class="h-6 w-6 absolute top-0 left-0" aria-hidden="true" />
                            <Badge type="notification" class="w-fit absolute -top-4 left-4">
                                {{ userStore.getUser?.unread_messages_count ?? 0 }}
                            </Badge>
                        </button>

                        <!-- Separator -->
                        <div class="hidden lg:block lg:h-6 lg:w-px lg:bg-gray-900/10" aria-hidden="true" />

                        <button type="button"
                            class="-m-2.5 p-2.5 flex items-center gap-x-2 text-sm text-primary hover:text-primary-700"
                            @click="openSupport">
                            <Icon name="material-symbols:support" class="ml-2 h-8 w-8 md:w-6 md:h-6"
                                aria-hidden="true" />
                            <span class="hidden md:block">Support</span>
                        </button>

                        <!-- Separator -->
                        <div class="hidden lg:block lg:h-6 lg:w-px lg:bg-gray-900/10" aria-hidden="true" />
                        <Menu as="div" class="relative">
                            <MenuButton class="-m-1.5 flex items-center p-1.5">
                                <span class="sr-only">Open user menu</span>
                                <img class="h-8 w-8 rounded-full bg-gray-50 object-cover"
                                    :src="userStore.getUser?.profile_image ? userStore.getUser?.profile_image : '/img/avatars/user.svg'"
                                    alt="User" />
                                <span class="hidden lg:flex lg:items-center">
                                    <span class="ml-4 text-sm font-semibold leading-6 text-gray-700" aria-hidden="true">
                                        {{ userStore.getUser?.firstname }} {{ userStore.getUser?.lastname }}
                                    </span>
                                    <Icon name="heroicons:chevron-down-20-solid" class="ml-2 h-5 w-5 text-gray-700"
                                        aria-hidden="true" />
                                </span>
                            </MenuButton>
                            <transition enter-active-class="transition ease-out duration-100"
                                enter-from-class="transform opacity-0 scale-95"
                                enter-to-class="transform opacity-100 scale-100"
                                leave-active-class="transition ease-in duration-75"
                                leave-from-class="transform opacity-100 scale-100"
                                leave-to-class="transform opacity-0 scale-95">
                                <MenuItems
                                    class="absolute right-0 z-10 mt-2.5 w-48 origin-top-right rounded-sm bg-white py-2 shadow-lg ring-1 ring-gray-900/5 focus:outline-none">
                                    <MenuItem>
                                        <div class="cursor-pointer bg-gray-50 block px-3 py-3 text-sm leading-6 text-gray-900 hover:bg-gray-100"
                                            @click="selectLanguage">
                                            <div class="flex items-center gap-x-2">
                                                <img :src="identifyFlag()" alt="flag" class="w-5 h-5">
                                                {{ $t('navbar.switchLanguage') }}
                                            </div>
                                        </div>
                                    </MenuItem>
                                    <ModulesPortalMitIdMenuItem />
                                    <MenuItem>
                                        <div @click="logout()"
                                            class="cursor-pointer bg-gray-50 block px-3 py-3 text-sm leading-6 text-gray-900 hover:bg-gray-100">
                                            <div class="flex items-center gap-x-3">
                                                <Icon name="ph:sign-out" class="h-5 w-5" aria-hidden="true" />
                                                {{ $t('navbar.logout') }}
                                            </div>
                                        </div>
                                    </MenuItem>
                                </MenuItems>
                            </transition>
                        </Menu>
                    </div>
                </div>
            </div>

            <div class="relative overflow-clip">
                <img src="/img/icons/asset-01.svg" alt="Image failed to load"
                    class="w-52 md:w-1/4 absolute -top-28 -right-24 opacity-0 transition-opacity duration-500"
                    id="animatedImage">
                <main class="py-10 relative">
                    <div class="px-4 sm:px-6 lg:px-8">
                        <div>
                            <h1 class="text-2xl text-primary font-bold">
                                <slot name="header"></slot>
                            </h1>
                        </div>
                        <div class="mt-4">
                            <h3 class="text-lg text-gray-900">
                                <slot name="sub-header"></slot>
                            </h3>
                        </div>
                        <div>
                            <slot />
                        </div>
                    </div>
                    <ModulesPortalAttribution />
                </main>
            </div>
        </div>
        <ModulesPortalMitIdNotice />
        <ModulesCitizenLanguageSlideOver :isOpen="state.slideOver.isLanguageSwitcherOpen"
            @close="state.slideOver.isLanguageSwitcherOpen = false" />
        <ModulesCitizenSupportSlideOver :isOpen="state.slideOver.isSupportOpen"
            @close="state.slideOver.isSupportOpen = false" />
    </LoadingSpinner>
</template>

<script setup lang="ts">
import {
    Dialog,
    DialogPanel,
    Disclosure,
    DisclosureButton,
    DisclosurePanel,
    Menu,
    MenuButton,
    MenuItem,
    MenuItems,
    TransitionChild,
    TransitionRoot,
} from '@headlessui/vue'
import { authService } from '@/components/api/user/AuthService'
import { citizenService } from '@/components/api/citizen/CitizenService'
import { useCustomPagesStore } from '@/store/custom-pages'
import { useUserStore } from '@/store/user'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'

const userStore = useUserStore() as any
const customPagesStore = useCustomPagesStore() as any
const language = useI18n()
const router = useRouter()
const routeName = router?.currentRoute?.value?.name

const navigation = ref([
    {
        name: 'Overview',
        href: '/citizen/overview',
        icon: 'material-symbols:dashboard',
        activeRouteNames: [
            'citizen-daily-overview',
        ]
    },
    {
        name: 'Messages',
        href: '/citizen/messages',
        icon: 'heroicons:chat-bubble-left-right',
        activeRouteNames: [
            'citizen-messages',
            'citizen-messages-chat_uuid',
        ]
    },
    {
        name: 'Duty schedules',
        href: '/citizen/schedules',
        icon: 'ph:calendar-dots',
        activeRouteNames: [
            'citizen-schedules'
        ]
    },
    {
        // Roadmap #379: the citizen's own appointments, read-only.
        name: 'Calendar',
        href: '/citizen/calendar',
        icon: 'ph:calendar-blank',
        activeRouteNames: [
            'citizen-calendar'
        ]
    },
] as any[])

// Sections an admin switched off must not appear in the sidebar. The resolved
// map comes from the citizen "me" endpoint.
const visibleNavigation = computed(() => {
    const visibility = (userStore.getUser as any)?.portal_visibility ?? {}
    const sectionByName: Record<string, string> = {
        Overview: 'overview',
        Messages: 'messages',
        'Duty schedules': 'duty_schedules',
        Calendar: 'calendar',
        Surveys: 'surveys',
        Protocols: 'protocols',
    }

    // The calendar starts off (Roadmap #379), so it only shows once the server says it is on.
    const onlyWhenOn = ['calendar']

    return navigation.value.filter((item: any) => {
        const section = sectionByName[item.name]
        return onlyWhenOn.includes(section) ? visibility[section] === true : visibility[section] !== false
    })
})

const sidebarOpen = ref(false)

const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    slideOver: {
        isLanguageSwitcherOpen: false,
        isSupportOpen: false
    },
})

onMounted(() => {
    fetchUser()
    animateAssets()
})

function animateAssets() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-fade-in')
            } else {
                entry.target.classList.remove('animate-fade-in')
            }
        })
    })

    const image = document.getElementById('animatedImage') as any
    observer.observe(image)
}

watch(() => userStore.getUser, (user: any) => {
    if (user) {
        setCustomPageNames()
    }
})

watch(() => language.locale.value, () => {
    setCustomPageNames()
})

function setCustomPageNames() {
    const selectedLanguage = language.locale.value
    const customPageAddictions = customPage('addictions')
    const customPageCitizens = customPage('citizens')
    const customPageDutySchedules = customPage('duty_schedules')
    const customPageRiskAssessment = customPage('risk_assessment')
    const customNameGiveMedicine = customPage('give_medicine')
    const addictionsName = selectedLanguage === 'en' ? customPageAddictions?.en_name : customPageAddictions?.dk_name
    const citizensName = selectedLanguage === 'en' ? customPageCitizens?.en_name : customPageCitizens?.dk_name
    const dutySchedulesName = selectedLanguage === 'en' ? customPageDutySchedules?.en_name : customPageDutySchedules?.dk_name
    const riskAssessmentName = selectedLanguage === 'en' ? customPageRiskAssessment?.en_name : customPageRiskAssessment?.dk_name
    const giveMedicineName = selectedLanguage === 'en' ? customNameGiveMedicine?.en_name : customNameGiveMedicine?.dk_name
    customPagesStore.setAddictionsNaming(addictionsName)
    customPagesStore.setCitizensNaming(citizensName)
    customPagesStore.setDutySchedulesNaming(dutySchedulesName)
    customPagesStore.setRiskAssessmentNaming(riskAssessmentName)
    customPagesStore.setGiveMedicineNaming(giveMedicineName)
}

function customPage(page: String) {
    return userStore.getUser?.custom_pages?.find((item: any) => item.page_type ===
        page)
}

async function fetchUser() {
    state.error = {}
    try {
        const response = await citizenService.getCurrentLoggedInCitizen()
        if (response?.data) {
            userStore.setUser(response?.data)
            userStore.setLanguage(response?.data?.language?.code)
            language.locale.value = response?.data?.language?.code

            if (response.data?.company?.industry?.system_name === 'employment_services') {
                const alreadyAdded = navigation.value.some((n: any) => n.name === 'Protocols')
                if (!alreadyAdded) {
                    navigation.value.push({
                        name: 'Protocols',
                        href: '/citizen/protocols',
                        icon: 'ic:outline-shield',
                        activeRouteNames: ['citizen-protocols'],
                    })
                }
            }

            if (response.data?.is_surveys_active) {
                const surveysAdded = navigation.value.some((n: any) => n.name === 'Surveys')
                if (!surveysAdded) {
                    navigation.value.push({
                        name: 'Surveys',
                        href: '/citizen/surveys',
                        icon: 'ph:clipboard-text',
                        activeRouteNames: ['citizen-surveys', 'citizen-surveys-assignment_uuid'],
                    })
                }
            }
        }
    } catch (error: any) {
        state.error = error
    }
}

async function logout() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await authService.logout()
        if (response) {
            clearSessionToken()
            userStore.resetUser()
            // So the Obiyen chat bubble starts hidden again on next login, even
            // within the same tab (logout navigates client-side, so the plugin's
            // one-time boot logic doesn't get a chance to re-run and hide it).
            useObiyenChat().resetOnLogout()
            navigateTo('/')
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

function openSupport() {
    state.slideOver.isSupportOpen = true
}

function selectLanguage() {
    state.slideOver.isLanguageSwitcherOpen = true
}

function identifyFlag() {
    const selectedLanguage = userStore.getLanguage
    const flags: Record<string, string> = {
        en: '/img/icons/flags/united-kingdom.svg',
        dk: '/img/icons/flags/denmark.svg',
        no: '/img/icons/flags/norway.svg',
        sv: '/img/icons/flags/sweden.svg',
    }
    return flags[selectedLanguage] ?? '/img/icons/flags/united-kingdom.svg'
}
</script>