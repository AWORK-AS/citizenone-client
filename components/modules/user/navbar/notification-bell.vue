<template>
    <div v-if="bellVisible" class="relative py-1" ref="bellRef">
        <button
            class="relative w-9 h-9 rounded-full flex items-center justify-center text-primary hover:text-primary-700 hover:bg-surface-100 transition-colors"
            @click="togglePanel" type="button">
            <Icon name="ph:bell-ringing-light" class="h-5 w-5" aria-hidden="true" />
            <Badge v-if="totalBadge > 0" type="notification"
                class="w-4.5 h-4.5 flex items-center justify-center absolute -top-0.5 -right-0.5 text-[10px]">
                {{ totalBadge > 99 ? '99+' : totalBadge }}
            </Badge>
        </button>

        <div v-if="state.isOpen"
            class="absolute right-0 top-full mt-2 w-[380px] bg-white rounded-xl overflow-hidden shadow-xl ring-1 ring-gray-900/5 z-50 origin-top-right">
            <div class="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <h3 class="text-sm font-semibold text-gray-900">{{ $t('bellNotification.title') }}</h3>
                <button v-if="state.notifications.length > 0" @click="markAllAsRead" :disabled="state.isMarkingAll"
                    class="text-xs text-primary hover:text-primary-700 font-medium disabled:opacity-50" type="button">
                    {{ $t('bellNotification.markAllAsRead') }}
                </button>
            </div>

            <div class="px-3 py-2.5 border-b border-gray-100">
                <select v-model="state.activeCategory"
                    class="w-full text-xs font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary">
                    <option v-for="cat in categories" :key="cat.key" :value="cat.key">
                        {{ cat.label }}
                    </option>
                </select>
            </div>
            <div class="overflow-y-auto max-h-[340px]">
                <!-- Action reminders — surfaced here instead of blocking modals -->
                <div v-if="showCheckInReminder || showPlanReminder" class="p-2 space-y-2">
                    <!-- Check-in -->
                    <div v-if="showCheckInReminder" @click="checkIn" role="button"
                        class="group relative overflow-hidden rounded-xl border border-secondary/20 bg-gradient-to-br from-[#f0faf9] to-white p-3 cursor-pointer transition-all hover:shadow-card hover:border-secondary/40">
                        <div
                            class="absolute -right-4 -top-6 size-16 rounded-full bg-secondary/10 transition-transform group-hover:scale-110" />
                        <div class="relative flex items-start gap-3">
                            <div
                                class="flex-shrink-0 grid place-items-center size-9 rounded-lg bg-primary text-white">
                                <Icon name="ph:fingerprint" class="h-5 w-5" />
                            </div>
                            <div class="flex-1 min-w-0">
                                <p class="text-xs font-bold text-slate-800">
                                    {{ $t('bellNotification.checkInReminder.title') }}
                                </p>
                                <p class="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                    {{ $t('bellNotification.checkInReminder.description') }}
                                </p>
                                <span
                                    class="mt-2 inline-flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1 text-[11px] font-semibold text-white transition-colors group-hover:bg-secondary-700">
                                    <Icon name="ph:sign-in" class="h-3.5 w-3.5" /> {{ $t('reminders.checkIn') }}
                                </span>
                            </div>
                        </div>
                    </div>

                    <!-- Plan/goal completion -->
                    <div v-if="showPlanReminder" @click="goToPlanCompletions" role="button"
                        class="group relative overflow-hidden rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-3 cursor-pointer transition-all hover:shadow-card hover:border-amber-300">
                        <div
                            class="absolute -right-4 -top-6 size-16 rounded-full bg-amber-100/70 transition-transform group-hover:scale-110" />
                        <div class="relative flex items-start gap-3">
                            <div
                                class="flex-shrink-0 grid place-items-center size-9 rounded-lg bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-sm">
                                <Icon name="ph:calendar-check" class="h-5 w-5" />
                            </div>
                            <div class="flex-1 min-w-0">
                                <p class="text-xs font-bold text-slate-800">
                                    {{ $t('bellNotification.planReminder.title') }}
                                </p>
                                <p class="text-[11px] text-slate-500 mt-0.5 leading-snug line-clamp-2">
                                    {{ $t('bellNotification.planReminder.description', { count: overduePlansCount }) }}
                                </p>
                                <span
                                    class="mt-2 inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors group-hover:bg-amber-600">
                                    {{ $t('bellNotification.planReminder.action') }}
                                    <Icon name="ph:arrow-right" class="h-3.5 w-3.5" />
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                <template v-if="state.isLoading">
                    <div v-for="n in 5" :key="n" class="flex items-start gap-3 px-4 py-3 border-b border-gray-50">
                        <div class="w-8 h-8 rounded-full bg-gray-200 animate-pulse flex-shrink-0 mt-0.5" />
                        <div class="flex-1 space-y-1.5">
                            <div class="h-3 bg-gray-200 rounded animate-pulse w-3/4" />
                            <div class="h-2.5 bg-gray-100 rounded animate-pulse w-1/2" />
                        </div>
                    </div>
                </template>
                <template v-else-if="filteredNotifications.length === 0 && !showPlanReminder && !showCheckInReminder">
                    <div class="flex flex-col items-center justify-center py-10 px-4 text-center">
                        <Icon name="ph:bell-slash" class="h-10 w-10 text-gray-300 mb-2" />
                        <p class="text-sm text-gray-500 font-medium">
                            {{ $t('bellNotification.empty.title') }}
                        </p>
                        <p class="text-xs text-gray-400 mt-0.5">
                            {{ $t('bellNotification.empty.subtitle') }}
                        </p>
                    </div>
                </template>
                <template v-else>
                    <div v-for="notif in filteredNotifications" :key="notif.id" @click="handleNotifClick(notif)" :class="[
                        'flex items-start gap-3 px-4 py-3 border-b border-gray-50 cursor-pointer transition-colors',
                        !notif.read_at ? 'bg-primary/[0.03] hover:bg-primary/[0.06]' : 'hover:bg-gray-50'
                    ]">
                        <div :class="[
                            'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5',
                            getCategoryStyle(notif.type).bg
                        ]">
                            <Icon :name="getCategoryStyle(notif.type).icon" class="h-4 w-4"
                                :class="getCategoryStyle(notif.type).color" />
                        </div>

                        <div class="flex-1 min-w-0">
                            <p class="text-xs font-semibold text-gray-800 truncate">
                                {{ getNotifTitle(notif) }}
                            </p>
                            <p v-if="getNotifDescription(notif)" class="text-xs text-gray-500 mt-0.5 line-clamp-2">
                                {{ getNotifDescription(notif) }}
                            </p>
                            <p class="text-[11px] text-gray-400 mt-1">
                                {{ formatTime(notif.created_at) }}
                            </p>
                        </div>
                        <div v-if="!notif.read_at" class="flex-shrink-0 w-2 h-2 rounded-full bg-secondary mt-2" />
                    </div>
                    <div v-if="state.hasMore" class="px-4 py-3 text-center">
                        <button @click="loadMore" :disabled="state.isLoadingMore"
                            class="text-xs text-primary hover:text-primary-700 font-medium disabled:opacity-50"
                            type="button">
                            <span v-if="state.isLoadingMore">
                                {{ $t('bellNotification.loadingMore') }}
                            </span>
                            <span v-else>
                                {{ $t('bellNotification.loadMore') }}
                            </span>
                        </button>
                    </div>
                </template>
            </div>
            <!-- Reminders live here rather than in the sidebar: the bell already
                 shows each one, so it is also where they are made and listed. -->
            <div v-if="hasReminders" class="flex border-t border-gray-100 divide-x divide-gray-100">
                <button @click="openNewReminder" type="button" data-testid="bell-new-reminder"
                    class="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-primary hover:bg-surface-50 transition-colors">
                    <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                    {{ $t('reminders.newReminder') }}
                </button>
                <button @click="goToReminders" type="button" data-testid="bell-all-reminders"
                    class="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-primary hover:bg-surface-50 transition-colors">
                    <Icon name="ph:alarm" class="h-4 w-4" aria-hidden="true" />
                    {{ $t('bellNotification.allReminders') }}
                </button>
            </div>
        </div>

        <!-- Outside the panel, so closing the panel does not take the form with it.
             Mounted on first use: the form loads employees and citizens. -->
        <ModulesUserRemindersModalNew v-if="hasReminders && newReminderMounted" :isModalOpen="isNewReminderOpen"
            @close="isNewReminderOpen = false" @refreshReminders="remindersChanged" />
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { notificationService } from '@/components/api/user/NotificationService'
import { useUserStore } from '@/store/user'
import { usePermissions } from '@/composables/usePermissions'
import { companyHasModule } from '@/composables/pageAccess'

const { t } = useI18n()
const userStore = useUserStore() as any
const { seesHrData } = usePermissions()
const bellRef = ref<HTMLElement | null>(null)
const state = reactive({
    isOpen: false,
    activeCategory: 'all',
    notifications: [] as any[],
    error: {} as any,
    isLoading: false,
    isMarkingAll: false,
    isLoadingMore: false,
    hasMore: false,
    currentPage: 1,
})

const PAGE_LENGTH = 10

// add more categories here as needed
const categories = computed(() => [
    { key: 'all', label: t('bellNotification.categories.all'), icon: 'ph:list' },
    { key: 'duty_shift', label: t('bellNotification.categories.dutyShift'), icon: 'ph:shield-check' },
    { key: 'schedule_updated', label: t('bellNotification.categories.schedule'), icon: 'ph:calendar' },
    { key: 'birthday', label: t('bellNotification.categories.birthday'), icon: 'ph:cake' },
])

// Medication alerts: missed/upcoming dose, deviation/overdose incident, media risk.
const MEDICATION_TYPES = [
    'misseddosenotification',
    'missedmedicinedosenotification',
    'upcomingmedicinedosenotification',
    'deviatedincidentpushnotification',
    'unintendedincidentpushnotification',
    'mediarisknotification',
]

function getCategory(type: string): string {
    if (!type) return 'other'
    if (type.toLowerCase().includes('customeroffer')) return 'customer_offer'
    // FMK ordered, paid or ready: the link says where (invoices, guide, app page).
    if (type.toLowerCase().includes('fmksetup')) return 'fmk_setup'
    // FindSocialeTilbud.dk connected or ended the company's connection from its
    // own side (FstConnectedFromFstNotification, FstDisconnectedFromFstNotification).
    // Disconnected first, so the check never depends on substring order.
    if (type.toLowerCase().includes('fstdisconnectedfromfst')) return 'fst_disconnected'
    if (type.toLowerCase().includes('fstconnectedfromfst')) return 'fst_connected'
    if (type.toLowerCase().includes('dutyshiftrule')) return 'duty_shift'
    if (type.toLowerCase().includes('scheduleupdated')) return 'schedule_updated'
    if (type.toLowerCase().includes('birthday')) return 'birthday'
    if (type.toLowerCase().includes('surveyreturned')) return 'survey'
    if (type.toLowerCase().includes('formreturned')) return 'form'
    if (type.toLowerCase().includes('prescriptionrenewal')) return 'prescription_renewal'
    if (type.toLowerCase().includes('journalmention')) return 'journal_mention'
    if (type.toLowerCase().includes('carehourrejected')) return 'care_hour_rejected'
    if (type.toLowerCase().includes('shiftrequest')) return 'shift_request'
    if (type.toLowerCase().includes('ownshiftchanged')) return 'own_shift'
    if (type.toLowerCase().includes('inquiryrecruitment')) return 'inquiry_recruitment'
    if (type.toLowerCase().includes('certificateexpiry')) return 'certificate_expiry'
    if (type.toLowerCase().includes('cvoutdated')) return 'cv_outdated'
    if (type.toLowerCase().includes('whistleblowerreport')) return 'whistleblower'
    if (type.toLowerCase().includes('bookingmissingnote')) return 'booking_missing_note'
    if (type.toLowerCase().includes('calendareventreminder')) return 'calendar_event_reminder'
    // A time booked online (the app, or the widget on the clinic's own website):
    // both open Booked times on that day.
    if (type.toLowerCase().includes('patientbooking') || type.toLowerCase().includes('bookingcreated')) return 'patient_booking'
    if (type.toLowerCase().includes('dentalmanualrecall')) return 'dental_recall'
    if (type.toLowerCase().includes('employeedeletionreminder')) return 'employee_deletion_reminder'
    // Task #97: a contract sent to sign, and a contract signed.
    if (type.toLowerCase().includes('contractsignaturerequested')) return 'contract_to_sign'
    if (type.toLowerCase().includes('contractsigned')) return 'contract_signed'
    if (MEDICATION_TYPES.some((medicationType) => type.toLowerCase().includes(medicationType))) return 'medication'
    if (type.toLowerCase().includes('codyaccessrequest')) return 'cody_request'
    if (type.toLowerCase().includes('newspublished')) return 'news'
    if (type.toLowerCase().includes('inactiveemployees')) return 'inactive_employees'
    // Task #335: reminders and plans, goals and subgoals, which used to reach the phone only.
    if (type.toLowerCase().includes('plangoalsubgoal')) return 'plan_goal'
    if (type.split('\\').pop()?.toLowerCase() === 'remindernotification') return 'reminder'
    return 'other'
}

const categoryStyles: Record<string, { bg: string; icon: string; color: string }> = {
    duty_shift: { bg: 'bg-primary/10', icon: 'ph:shield-check', color: 'text-primary' },
    schedule_updated: { bg: 'bg-primary/10', icon: 'ph:calendar', color: 'text-primary' },
    birthday: { bg: 'bg-accent-orange/10', icon: 'ph:cake', color: 'text-accent-orange' },
    news: { bg: 'bg-primary/10', icon: 'ph:megaphone', color: 'text-primary' },
    survey: { bg: 'bg-primary/10', icon: 'ph:clipboard-text', color: 'text-primary' },
    form: { bg: 'bg-primary/10', icon: 'ph:note-pencil', color: 'text-primary' },
    prescription_renewal: { bg: 'bg-secondary/10', icon: 'ph:prescription', color: 'text-secondary' },
    journal_mention: { bg: 'bg-secondary/10', icon: 'ph:at', color: 'text-secondary' },
    care_hour_rejected: { bg: 'bg-accent-orange/10', icon: 'ph:prohibit', color: 'text-accent-orange' },
    shift_request: { bg: 'bg-primary/10', icon: 'mdi:calendar-plus', color: 'text-primary' },
    own_shift: { bg: 'bg-primary/10', icon: 'ph:calendar-plus', color: 'text-primary' },
    inquiry_recruitment: { bg: 'bg-secondary/10', icon: 'ph:user-plus', color: 'text-secondary' },
    certificate_expiry: { bg: 'bg-accent-orange/10', icon: 'ph:certificate', color: 'text-accent-orange' },
    cv_outdated: { bg: 'bg-accent-orange/10', icon: 'ph:file-text', color: 'text-accent-orange' },
    whistleblower: { bg: 'bg-primary/10', icon: 'ph:megaphone-simple', color: 'text-primary' },
    booking_missing_note: { bg: 'bg-accent-orange/10', icon: 'ph:notebook', color: 'text-accent-orange' },
    calendar_event_reminder: { bg: 'bg-primary/10', icon: 'ph:alarm', color: 'text-primary' },
    patient_booking: { bg: 'bg-primary/10', icon: 'ph:calendar-check', color: 'text-primary' },
    dental_recall: { bg: 'bg-accent-orange/10', icon: 'ph:phone-call', color: 'text-accent-orange' },
    employee_deletion_reminder: { bg: 'bg-accent-orange/10', icon: 'ph:user-minus', color: 'text-accent-orange' },
    contract_to_sign: { bg: 'bg-accent-orange/10', icon: 'ph:signature', color: 'text-accent-orange' },
    contract_signed: { bg: 'bg-secondary/10', icon: 'ph:seal-check', color: 'text-secondary' },
    medication: { bg: 'bg-accent-orange/10', icon: 'ph:pill', color: 'text-accent-orange' },
    cody_request: { bg: 'bg-secondary/10', icon: 'ph:sparkle', color: 'text-secondary' },
    inactive_employees: { bg: 'bg-accent-orange/10', icon: 'ph:user-minus', color: 'text-accent-orange' },
    reminder: { bg: 'bg-primary/10', icon: 'ph:alarm', color: 'text-primary' },
    plan_goal: { bg: 'bg-secondary/10', icon: 'ph:target', color: 'text-secondary' },
    customer_offer: { bg: 'bg-secondary/10', icon: 'ph:handshake', color: 'text-secondary' },
    fmk_setup: { bg: 'bg-secondary/10', icon: 'ph:pill', color: 'text-secondary' },
    fst_connected: { bg: 'bg-secondary/10', icon: 'ph:plugs-connected', color: 'text-secondary' },
    fst_disconnected: { bg: 'bg-accent-orange/10', icon: 'ph:plugs', color: 'text-accent-orange' },
    other: { bg: 'bg-gray-100', icon: 'ph:dots-three', color: 'text-gray-500' },
}

function getCategoryStyle(type: string) {
    return categoryStyles[getCategory(type)] ?? categoryStyles.other
}

const unreadCount = computed(() => userStore.getUser?.unread_system_notification_count ?? 0)

// Action reminders surfaced as bell items instead of blocking modals.
const overduePlansCount = computed(() => userStore.getUser?.plans_goals_subgoals_reached_deadline_count ?? 0)
const route = useRoute()
// Eligibility drives the bell badge/visibility (independent of the panel filter).
const planEligible = computed(() => overduePlansCount.value > 0 && route.name !== 'plans-goals-subgoals-completions')
const checkInEligible = computed(() => !!userStore.getUser?.checkin_enabled && !userStore.getIsLoggedIn)
// In-panel rows only show under the "all" category.
const showPlanReminder = computed(() => planEligible.value && state.activeCategory === 'all')
const showCheckInReminder = computed(() => checkInEligible.value && state.activeCategory === 'all')

const actionReminderCount = computed(() => (planEligible.value ? 1 : 0) + (checkInEligible.value ? 1 : 0))
// With the Reminders app the bell is the only way to the reminders page, so it stays.
const hasReminders = computed(() => companyHasModule(userStore.getUser?.company?.module_pages, 'Reminders'))
const bellVisible = computed(() => unreadCount.value > 0 || actionReminderCount.value > 0 || hasReminders.value)

function goToReminders() {
    state.isOpen = false
    navigateTo('/reminders')
}

const isNewReminderOpen = ref(false)
const newReminderMounted = ref(false)
// Bumped when a reminder is made from the bell, so an open reminders page reloads its list.
const remindersVersion = useState('reminders-version', () => 0)

function openNewReminder() {
    state.isOpen = false
    newReminderMounted.value = true
    isNewReminderOpen.value = true
}

function remindersChanged() {
    remindersVersion.value++
}
const totalBadge = computed(() => unreadCount.value + actionReminderCount.value)

function goToPlanCompletions() {
    state.isOpen = false
    navigateTo('/plans-goals-subgoals-completions')
}

function checkIn() {
    state.isOpen = false
    userStore.setIsCheckInNow(true)
}

const filteredNotifications = computed(() => state.notifications)

function splitPascalCase(str: string): string {
    let result = ''
    for (let i = 0; i < str.length; i++) {
        const char = str[i]
        if (i > 0 && char >= 'A' && char <= 'Z') {
            result += ' ' + char
        } else {
            result += char
        }
    }
    return result.trim()
}

function getNotifTitle(notif: any): string {
    const data = notif.data ?? {}
    if (getCategory(notif.type) === 'birthday') return t('bellNotification.birthday.title')
    if (getCategory(notif.type) === 'whistleblower') return t('whistleblower.bell.title')
    if (data.notification_label) return data.notification_label
    if (data.subject) return data.subject
    const className = notif.type?.split('\\')?.pop() ?? ''
    const withoutSuffix = className.endsWith('Notification')
        ? className.slice(0, -'Notification'.length)
        : className
    return splitPascalCase(withoutSuffix)
}

function getNotifDescription(notif: any): string {
    const data = notif.data ?? {}
    if (getCategory(notif.type) === 'birthday') {
        return `${data.content?.name ?? ''} · ${t('overview.birthdays.turns', { age: data.content?.age })}`.trim()
    }
    if (getCategory(notif.type) === 'whistleblower') {
        return t('whistleblower.bell.description', { reference: data.content?.reference ?? '' })
    }
    if (getCategory(notif.type) === 'news') {
        return data.content?.author ? t('bellNotification.news.description', { author: data.content.author }) : ''
    }
    // AW-2026-11672: an employee created, moved or cancelled their own shift.
    if (getCategory(notif.type) === 'own_shift') {
        const shift = data.content?.shift ?? {}
        const start = shift.date_time_start ? new Date(shift.date_time_start.replace(' ', 'T')) : null
        const end = shift.date_time_end ? new Date(shift.date_time_end.replace(' ', 'T')) : null
        const pad = (n: number) => String(n).padStart(2, '0')
        const day = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`
        const clock = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
        const when = start && end
            ? `${day(start)} ${clock(start)}–${day(start) === day(end) ? '' : day(end) + ' '}${clock(end)}`
            : ''
        const citizens = (shift.citizens ?? []).map((c: any) => c.name).join(', ')
        return [t(`bellNotification.ownShift.${data.content?.action ?? 'created'}`), citizens, when].filter(Boolean).join(' · ')
    }
    if (getCategory(notif.type) === 'journal_mention') {
        // Picked in "Notify colleagues": there is no @ in the note, so it must
        // not say "mentioned you" (AW-2026-10867).
        const key = data.content?.via === 'picker' ? 'journalNotified' : 'journalMention'
        return data.content?.citizen_name
            ? t(`bellNotification.${key}.description`, { citizen: data.content.citizen_name })
            : t(`bellNotification.${key}.title`)
    }
    if (data.content?.triggered_employee) {
        const emp = data.content.triggered_employee
        return `${emp.firstname} ${emp.lastname}`.trim()
    }
    if (data.triggered_employee) return data.triggered_employee
    if (data.note) return data.note
    if (data.message) return data.message
    if (data.body) return data.body
    return ''
}

function formatTime(dateStr: string): string {
    if (!dateStr) return ''
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return t('bellNotification.time.justNow')
    if (mins < 60) return t('bellNotification.time.minutesAgo', { count: mins })
    const hours = Math.floor(mins / 60)
    if (hours < 24) return t('bellNotification.time.hoursAgo', { count: hours })
    const days = Math.floor(hours / 24)
    if (days === 1) return t('bellNotification.time.yesterday')
    if (days < 7) return t('bellNotification.time.daysAgo', { count: days })
    return new Date(dateStr).toLocaleDateString('da-DK', { day: 'numeric', month: 'short' })
}

async function fetchAllNotifications() {
    state.isLoading = true
    try {
        const response = await notificationService.getSystemNotifications({ page_length: PAGE_LENGTH, page: 1 })
        if (response) {
            state.notifications = response?.data ?? []
            state.hasMore = (response?.last_page ?? 1) > 1
            state.currentPage = 1
        }
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}

async function fetchAllDutyShiftRuleNotifications() {
    state.isLoading = true
    try {
        const response = await notificationService.getSystemNotifications({ page_length: PAGE_LENGTH, page: 1, type: 'DutyShiftRule' })
        if (response) {
            state.notifications = response?.data ?? []
            state.hasMore = (response?.last_page ?? 1) > 1
            state.currentPage = 1
        }
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}

async function fetchAllBirthdayNotifications() {
    state.isLoading = true
    try {
        const response = await notificationService.getSystemNotifications({ page_length: PAGE_LENGTH, page: 1, type: 'Birthday' })
        if (response) {
            state.notifications = response?.data ?? []
            state.hasMore = (response?.last_page ?? 1) > 1
            state.currentPage = 1
        }
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}

async function fetchAllScheduleUpdatedNotifications() {
    state.isLoading = true
    try {
        const response = await notificationService.getSystemNotifications({ page_length: PAGE_LENGTH, page: 1, type: 'ScheduleUpdated' })
        if (response) {
            state.notifications = response?.data ?? []
            state.hasMore = (response?.last_page ?? 1) > 1
            state.currentPage = 1
        }
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}

function fetchNotificationsByCategory() {
    state.notifications = []
    if (state.activeCategory === 'duty_shift') return fetchAllDutyShiftRuleNotifications()
    if (state.activeCategory === 'schedule_updated') return fetchAllScheduleUpdatedNotifications()
    if (state.activeCategory === 'birthday') return fetchAllBirthdayNotifications()
    return fetchAllNotifications()
}

watch(() => state.activeCategory, () => {
    fetchNotificationsByCategory()
})

async function loadMore() {
    state.isLoadingMore = true
    try {
        const nextPage = state.currentPage + 1
        const params: any = { page_length: PAGE_LENGTH, page: nextPage }
        if (state.activeCategory !== 'all') params.type = state.activeCategory
        const response = await notificationService.getSystemNotifications(params)
        if (response) {
            state.notifications.push(...(response?.data ?? []))
            state.hasMore = nextPage < (response?.last_page ?? 1)
            state.currentPage = nextPage
        }
    } catch (error: any) {
        state.error = error
    }
    state.isLoadingMore = false
}

async function refreshUnreadCount() {
    try {
        const response = await notificationService.getSystemNotifications({ page_length: 1 })
        userStore.setUserSystemNotificationCount(response?.total ?? 0)
    } catch { }
}

async function handleNotifClick(notif: any) {
    // Employees who have been inactive for 3 months (admins): to the employee list, filtered to them.
    if (getCategory(notif.type) === 'inactive_employees') {
        if (!notif.read_at) {
            try {
                const response = await notificationService.markSystemNotificationAsRead(notif.id)
                if (response) {
                    const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                    if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                    await refreshUnreadCount()
                }
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        navigateTo(notif.data?.content?.link ?? '/employees?inactive=1')
        return
    }
    // An offer from CitizenOne sales (or a message about it): open the offer.
    if (getCategory(notif.type) === 'customer_offer') {
        if (!notif.read_at) {
            try {
                await notificationService.markSystemNotificationAsRead(notif.id)
                const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                await refreshUnreadCount()
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        const offerUuid = notif.data?.content?.offer_uuid
        navigateTo(offerUuid ? `/offers/${offerUuid}` : '/offers')
        return
    }
    // FMK ordered, paid or ready, or FindSocialeTilbud.dk connected or ended the
    // connection: to the page the notification links to.
    if (['fmk_setup', 'fst_connected', 'fst_disconnected'].includes(getCategory(notif.type))) {
        if (!notif.read_at) {
            try {
                await notificationService.markSystemNotificationAsRead(notif.id)
                const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                await refreshUnreadCount()
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        navigateTo(notif.data?.content?.link ?? (getCategory(notif.type) === 'fmk_setup' ? '/settings/fmk-setup' : '/settings/fst'))
        return
    }
    // Roadmap #201: a new bulletin board post opens the board.
    if (getCategory(notif.type) === 'news') {
        if (!notif.read_at) {
            try {
                await notificationService.markSystemNotificationAsRead(notif.id)
                const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                await refreshUnreadCount()
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        navigateTo(notif.data?.content?.link ?? '/news')
        return
    }
    // A colleague asked for Cody: to its app page, where the trial or a seat is.
    if (getCategory(notif.type) === 'cody_request') {
        state.isOpen = false
        const appUuid = notif.data?.content?.application?.uuid
        navigateTo(appUuid ? `/apps/${appUuid}` : '/apps')
        return
    }
    // A rejected intervention hour (AW-2026-10319): the consultant's own hours
    // in Tidslogge, where the rejected row shows its reason and is corrected.
    if (getCategory(notif.type) === 'care_hour_rejected') {
        if (!notif.read_at) {
            try {
                const response = await notificationService.markSystemNotificationAsRead(notif.id)
                if (response) {
                    const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                    if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                    await refreshUnreadCount()
                }
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        navigateTo('/settings/time-logs?open=intervention-hours')
        return
    }
    if (getCategory(notif.type) === 'duty_shift') {
        state.isOpen = false
        navigateTo('/notifications/duty-shift-rule-notifications')
        return
    }
    if (getCategory(notif.type) === 'schedule_updated') {
        if (!notif.read_at) {
            try {
                const response = await notificationService.markSystemNotificationAsRead(notif.id)
                if (response) {
                    const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                    if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                    await refreshUnreadCount()
                }
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        navigateTo('/schedules')
        return
    }
    if (getCategory(notif.type) === 'own_shift') {
        if (!notif.read_at) {
            try {
                const response = await notificationService.markSystemNotificationAsRead(notif.id)
                if (response) {
                    const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                    if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                    await refreshUnreadCount()
                }
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        navigateTo('/schedules')
        return
    }
    if (getCategory(notif.type) === 'shift_request') {
        if (!notif.read_at) {
            try {
                const response = await notificationService.markSystemNotificationAsRead(notif.id)
                if (response) {
                    const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                    if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                    await refreshUnreadCount()
                }
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        const employeeUuid = notif.data?.content?.employee?.uuid
        if (employeeUuid) {
            navigateTo(`/schedules?shiftRequestEmployee=${employeeUuid}`)
        }
        return
    }
    // A booking that ended without a journal note: the note is written from
    // the booking, so go to the calendar.
    // A reminder before a calendar event (or a booking without a note): both
    // are about an event, so go to the calendar.
    if (getCategory(notif.type) === 'booking_missing_note' || getCategory(notif.type) === 'calendar_event_reminder') {
        if (!notif.read_at) {
            try {
                const response = await notificationService.markSystemNotificationAsRead(notif.id)
                if (response) {
                    const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                    if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                    await refreshUnreadCount()
                }
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        navigateTo('/calendar')
        return
    }
    // A returned form or survey opens in the questionnaire inbox, where it is reviewed.
    if (getCategory(notif.type) === 'survey' || getCategory(notif.type) === 'form') {
        if (!notif.read_at) {
            try {
                const response = await notificationService.markSystemNotificationAsRead(notif.id)
                if (response) {
                    const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                    if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                    await refreshUnreadCount()
                }
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        const content = notif.data?.content
        const questionnaireType = content?.type === 'form' || content?.type === 'survey'
            ? content.type
            : (getCategory(notif.type) === 'form' ? 'form' : 'survey')
        if (content?.assignment_uuid) {
            navigateTo(`/questionnaire-inbox/${questionnaireType}/${content.assignment_uuid}`)
        } else if (content?.citizen_uuid) {
            // An older notification without the assignment: the patient's own list.
            navigateTo(`/citizens/${content.citizen_uuid}/${questionnaireType === 'form' ? 'patient-forms' : 'surveys'}`)
        }
        return
    }
    if (getCategory(notif.type) === 'prescription_renewal') {
        if (!notif.read_at) {
            try {
                const response = await notificationService.markSystemNotificationAsRead(notif.id)
                if (response) {
                    const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                    if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                    await refreshUnreadCount()
                }
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        const renewalUuid = notif.data?.content?.prescription_renewal_uuid
        navigateTo(renewalUuid ? `/prescription-renewals/${renewalUuid}` : '/prescription-renewals')
        return
    }
    if (getCategory(notif.type) === 'medication') {
        if (!notif.read_at) {
            try {
                const response = await notificationService.markSystemNotificationAsRead(notif.id)
                if (response) {
                    const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                    if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                    await refreshUnreadCount()
                }
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        // A media risk alert has no citizen to open.
        const citizenUuid = notif.data?.content?.citizen_uuid
        if (citizenUuid) {
            navigateTo(`/citizens/${citizenUuid}/medicine-journals`)
        }
        return
    }
    if (getCategory(notif.type) === 'birthday') {
        if (!notif.read_at) {
            try {
                const response = await notificationService.markSystemNotificationAsRead(notif.id)
                if (response) {
                    const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                    if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                    await refreshUnreadCount()
                }
            } catch (error: any) {
                state.error = error
            }
        }
        state.isOpen = false
        const uuid = notif.data?.content?.uuid
        if (uuid) {
            navigateTo(notif.data?.content?.person_type === 'staff'
                ? `/employees/${uuid}/view-details`
                : `/citizens/${uuid}/journals`)
        }
        return
    }
    if (!notif.read_at) {
        try {
            const response = await notificationService.markSystemNotificationAsRead(notif.id)
            if (response) {
                const index = state.notifications.findIndex((n: any) => n.id === notif.id)
                if (index !== -1) state.notifications[index].read_at = new Date().toISOString()
                await refreshUnreadCount()
            }
        } catch (error: any) {
            state.error = error
        }
    }
    if (getCategory(notif.type) === 'journal_mention') {
        const citizenUuid = notif.data?.content?.uuid
        const journalUuid = notif.data?.content?.journal_uuid
        if (citizenUuid) {
            state.isOpen = false
            // Straight to the note itself, not just the journal list.
            navigateTo({
                path: `/citizens/${citizenUuid}/journals`,
                query: journalUuid ? { open_journal: journalUuid } : {},
            })
        }
    }
    // A new whistleblower report: straight to it in the handlers' inbox.
    if (getCategory(notif.type) === 'whistleblower') {
        const reportUuid = notif.data?.content?.uuid
        if (reportUuid) {
            state.isOpen = false
            navigateTo(`/whistleblower-reports/${reportUuid}`)
        }
    }
    // A case that needs a consultant recruited: straight to the inquiry.
    if (getCategory(notif.type) === 'inquiry_recruitment') {
        const inquiryUuid = notif.data?.content?.inquiry_uuid
        if (inquiryUuid) {
            state.isOpen = false
            navigateTo(`/inquiries/${inquiryUuid}`)
        }
    }
    // A certificate about to expire: those who see HR data (Admins and roles
    // with the HR setting) go to the certificate overview, which is theirs only.
    // The holder has no page of their own documents, so for them the item is
    // only marked read (above).
    if (getCategory(notif.type) === 'certificate_expiry') {
        if (seesHrData()) {
            state.isOpen = false
            navigateTo('/employees/certificates')
        }
    }
    // An outdated CV: to the employee's profile, where the CV box is, for those
    // who see HR data; the holder's item is only marked read, as above.
    if (getCategory(notif.type) === 'cv_outdated') {
        const holderUuid = notif.data?.content?.holder_uuid
        if (seesHrData() && holderUuid && !notif.data?.content?.is_holder) {
            state.isOpen = false
            navigateTo(`/employees/${holderUuid}/view-details`)
        }
    }
    // A patient booked or cancelled a time online: to Booked times on that
    // day. An event booking is in no calendar, so this is where it shows.
    if (getCategory(notif.type) === 'patient_booking') {
        state.isOpen = false
        const date = notif.data?.content?.date
        navigateTo({ path: '/calendar/bookings/appointments', query: date ? { from: date, to: date } : {} })
    }
    // A patient due for a check-up who wants a call or a letter: to the
    // patient's card, where the phone number and address are.
    if (getCategory(notif.type) === 'dental_recall') {
        const citizenUuid = notif.data?.content?.citizen_uuid
        if (citizenUuid) {
            state.isOpen = false
            navigateTo(`/citizens/${citizenUuid}/view-edit`)
        }
    }
    // Former employees whose data can now be deleted: the archived list, filtered to them.
    if (getCategory(notif.type) === 'employee_deletion_reminder') {
        state.isOpen = false
        navigateTo('/settings/archived/employees?filter=deletable')
    }
    // Task #97: a contract to sign opens it for signing; a signed one opens the
    // employee's contracts.
    if (getCategory(notif.type) === 'contract_to_sign') {
        state.isOpen = false
        const documentUuid = notif.data?.content?.document_uuid
        navigateTo({ path: '/my-contracts', query: documentUuid ? { contract: documentUuid } : {} })
    }
    if (getCategory(notif.type) === 'contract_signed') {
        const employeeUuid = notif.data?.content?.employee_uuid
        if (employeeUuid) {
            state.isOpen = false
            navigateTo({ path: `/employees/${employeeUuid}/view-details`, query: { contracts: '1' } })
        }
    }
    // Task #335: a reminder opens the reminders - or, for an employment case
    // reminder, the citizen's employment cases. A plan, goal or subgoal opens
    // the citizen's plans and goals.
    if (getCategory(notif.type) === 'reminder') {
        state.isOpen = false
        const citizenUuid = notif.data?.content?.citizen_uuid
        navigateTo(citizenUuid ? `/citizens/${citizenUuid}/employment-cases` : '/reminders')
    }
    if (getCategory(notif.type) === 'plan_goal') {
        const citizenUuid = notif.data?.content?.citizen_uuid
        if (citizenUuid) {
            state.isOpen = false
            navigateTo(`/citizens/${citizenUuid}/plans-and-goals/active`)
        }
    }
}

async function markAllAsRead() {
    state.isMarkingAll = true
    try {
        const response = await notificationService.markAllSystemNotificationsAsRead()
        if (response) {
            state.notifications.forEach((n: any) => { n.read_at = n.read_at ?? new Date().toISOString() })
            await refreshUnreadCount()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isMarkingAll = false
}

function togglePanel() {
    state.isOpen = !state.isOpen
    if (state.isOpen && state.notifications.length === 0) {
        fetchNotificationsByCategory()
    }
}

function handleClickOutside(e: MouseEvent) {
    if (bellRef.value && !bellRef.value.contains(e.target as Node)) {
        state.isOpen = false
    }
}

// The notification email's button lands on ?notifications=open, so the
// panel is open on arrival. The query is dropped so a reload does not reopen it.
function openFromQuery() {
    if (route.query.notifications !== 'open') return
    state.isOpen = true
    fetchNotificationsByCategory()
    const query = { ...route.query }
    delete query.notifications
    navigateTo({ path: route.path, query }, { replace: true })
}

watch(() => route.query.notifications, openFromQuery)

onMounted(() => {
    document.addEventListener('mousedown', handleClickOutside)
    openFromQuery()
})
onBeforeUnmount(() => document.removeEventListener('mousedown', handleClickOutside))
</script>
