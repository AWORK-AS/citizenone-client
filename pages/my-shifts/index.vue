<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('myShifts.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <div class="mx-auto max-w-3xl space-y-5">
                <div class="flex flex-wrap items-center gap-3">
                    <div class="min-w-0 flex-1">
                        <h1 class="text-xl font-semibold text-gray-900">{{ $t('myShifts.title') }}</h1>
                        <p class="text-sm text-gray-500">{{ $t('myShifts.subtitle') }}</p>
                    </div>
                    <FormButton buttonStyle="primary" @click="openNew" class="inline-flex items-center gap-2">
                        <Icon name="ph:plus" class="size-4" aria-hidden="true" />
                        {{ $t('myShifts.newShift') }}
                    </FormButton>
                </div>

                <Alert type="danger" :text="state.error?.message" v-if="state.error?.message" />

                <LoadingSpinner :isActive="state.isLoading">
                    <div v-if="days.length" class="space-y-5">
                        <section v-for="day in days" :key="day.date" :aria-label="day.label">
                            <h2 class="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{{ day.label }}</h2>
                            <ul class="space-y-2">
                                <li v-for="shift in day.shifts" :key="shift.uuid"
                                    class="flex flex-wrap items-center gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-gray-200">
                                    <span class="h-10 w-1 shrink-0 rounded-full" :style="{ backgroundColor: shift.shift_type?.color || '#94a3b8' }" aria-hidden="true"></span>
                                    <div class="min-w-0 flex-1">
                                        <p class="text-sm font-medium text-gray-900 tabular-nums">
                                            {{ timeRange(shift) }}
                                            <span class="ml-1 font-normal text-gray-500">· {{ shiftTypeName(shift.shift_type) }}</span>
                                        </p>
                                        <p v-if="shift.citizens?.length" class="truncate text-xs text-gray-500">
                                            {{ shift.citizens.map((c: any) => c.name).join(', ') }}
                                        </p>
                                    </div>
                                    <div v-if="shift.can_change" class="flex gap-2">
                                        <FormButton buttonStyle="cancel" class="!w-auto !px-3 !py-1.5 text-xs" @click="openMove(shift)">
                                            {{ $t('myShifts.move') }}
                                        </FormButton>
                                        <FormButton buttonStyle="cancel" class="!w-auto !px-3 !py-1.5 text-xs text-red-600" @click="askCancel(shift)">
                                            {{ $t('myShifts.cancel') }}
                                        </FormButton>
                                    </div>
                                </li>
                            </ul>
                        </section>
                    </div>
                    <div v-else-if="!state.isLoading" class="rounded-xl bg-white p-8 text-center ring-1 ring-gray-200">
                        <Icon name="ph:calendar-blank" class="mx-auto size-8 text-gray-300" aria-hidden="true" />
                        <p class="mt-2 text-sm text-gray-500">{{ $t('myShifts.empty') }}</p>
                    </div>
                </LoadingSpinner>
            </div>

            <ModulesUserMyShiftsModalForm :isModalOpen="state.isFormOpen" :shift="state.selected"
                @close="state.isFormOpen = false" @saved="fetchShifts" />

            <DialogConfirmation :isModalOpen="state.isCancelOpen" :title="$t('myShifts.cancelTitle')"
                :message="state.selected ? $t('myShifts.cancelConfirm', { time: `${dayLabel(state.selected.date_time_start)} ${timeRange(state.selected)}` }) : ''"
                :confirmLabel="$t('myShifts.cancel')" :cancelLabel="$t('myShifts.keep')"
                @close="state.isCancelOpen = false" @confirm="cancelShift" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { useI18n } from 'vue-i18n'
import { ownShiftService } from '@/components/api/user/OwnShiftService'
import { useAlert } from '@/composables/alert'
import { usePermissions } from '@/composables/usePermissions'
import { useUserStore } from '@/store/user'

// AW-2026-11672: an employee's own shifts for the next weeks. With manage_own_schedule they
// add a visit agreed with a citizen, move it or cancel it; the admins are told each time.

const runtimeConfig = useRuntimeConfig()
const { t, locale } = useI18n()
const { successAlert } = useAlert()
const { can } = usePermissions()

const state = reactive({
    shifts: [] as any[],
    error: {} as any,
    isLoading: false,
    isFormOpen: false,
    isCancelOpen: false,
    selected: null as any,
})

const days = computed(() => {
    const groups: Record<string, any[]> = {}
    for (const shift of state.shifts) {
        const date = moment(shift.date_time_start).format('YYYY-MM-DD')
        ;(groups[date] ??= []).push(shift)
    }
    return Object.entries(groups).map(([date, shifts]) => ({ date, label: dayLabel(date), shifts }))
})

function dayLabel(date: string): string {
    const day = moment(date)
    if (day.isSame(moment(), 'day')) return t('myShifts.today')
    if (day.isSame(moment().add(1, 'day'), 'day')) return t('myShifts.tomorrow')
    const intlLocale = ({ dk: 'da-DK', no: 'nb-NO', sv: 'sv-SE' } as Record<string, string>)[locale.value] ?? 'en-GB'
    return new Intl.DateTimeFormat(intlLocale, { weekday: 'long', day: 'numeric', month: 'long' }).format(day.toDate())
}

function timeRange(shift: any): string {
    const start = moment(shift.date_time_start)
    const end = moment(shift.date_time_end)
    return start.isSame(end, 'day')
        ? `${start.format('HH:mm')}–${end.format('HH:mm')}`
        : `${start.format('HH:mm')}–${end.format('D/M HH:mm')}`
}

function shiftTypeName(type: any): string {
    const key = ({ en: 'en_name', no: 'no_name', sv: 'sv_name' } as Record<string, string>)[locale.value] ?? 'dk_name'
    return type?.[key] || type?.dk_name || type?.en_name || ''
}

// On a direct load the signed-in user arrives after mount: decide once it is there.
const userStore = useUserStore() as any
let decided = false
watch(() => userStore.getUser?.uuid, (uuid) => {
    if (!uuid || decided) return
    decided = true
    if (!can('manage_own_schedule')) {
        navigateTo('/my-day')
        return
    }
    fetchShifts()
}, { immediate: true })

async function fetchShifts() {
    state.isLoading = true
    state.error = {}
    try {
        const response = await ownShiftService.getOwnShifts({ weeks: 4 })
        state.shifts = response?.data ?? []
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}

function openNew() {
    state.selected = null
    state.isFormOpen = true
}

function openMove(shift: any) {
    state.selected = shift
    state.isFormOpen = true
}

function askCancel(shift: any) {
    state.selected = shift
    state.isCancelOpen = true
}

async function cancelShift() {
    if (!state.selected) return
    state.isLoading = true
    state.error = {}
    try {
        const response = await ownShiftService.cancelOwnShift(state.selected.uuid)
        if (response) {
            successAlert(`${t('alert.success')}!`, t('myShifts.alert.cancelled'))
        }
    } catch (error: any) {
        state.error = error
    }
    state.selected = null
    await fetchShifts()
}
</script>
