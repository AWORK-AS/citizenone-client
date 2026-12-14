<template>
    <Popover class="relative" v-slot="{ close }">
        <PopoverButton :disabled="props.disabled" data-testid="chat-schedule-button"
            class="flex h-10 w-7 items-center justify-center rounded-lg text-primary hover:bg-primary-50 disabled:text-primary-300 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            :title="$t('messages.schedule.button')" :aria-label="$t('messages.schedule.button')">
            <Icon name="ph:clock" class="h-4 w-4" aria-hidden="true" />
        </PopoverButton>
        <PopoverPanel data-testid="chat-schedule-menu"
            class="absolute bottom-full right-0 z-30 mb-2 w-64 rounded-xl border border-surface-200 bg-white py-1.5 shadow-lg">
            <p class="px-3 pb-1 pt-0.5 text-xs font-medium text-slate-500">{{ $t('messages.schedule.title') }}</p>
            <button v-for="option in options" :key="option.iso" type="button"
                class="flex w-full items-center justify-between px-3 py-2 text-sm text-slate-700 hover:bg-surface-50 focus:bg-surface-50 focus:outline-none"
                @click="pick(option.iso, close)">
                <span>{{ option.label }}</span>
                <span class="text-xs text-slate-400">{{ option.hint }}</span>
            </button>
            <form class="mt-1 border-t border-surface-100 px-3 pb-1 pt-2" @submit.prevent="pick(customIso, close)">
                <label class="block text-xs text-slate-500" for="chat-schedule-custom">{{ $t('messages.schedule.custom') }}</label>
                <div class="mt-1 flex gap-1.5">
                    <input id="chat-schedule-custom" v-model="custom" type="datetime-local" :min="minLocal"
                        class="min-w-0 flex-1 rounded-md border border-surface-200 px-2 py-1 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/30" />
                    <button type="submit" :disabled="!customIso"
                        class="rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-white disabled:bg-primary-100">{{ $t('messages.schedule.plan') }}</button>
                </div>
            </form>
        </PopoverPanel>
    </Popover>
</template>

<script setup lang="ts">
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'
import { useI18n } from 'vue-i18n'

/**
 * "Send senere": the times people on a shift plan use most, and a field for
 * any other time within the next 30 days (the backend's limit).
 */
const props = defineProps({ disabled: { type: Boolean, default: false } })
const emit = defineEmits<{ (e: 'schedule', iso: string): void }>()
const { t } = useI18n()
const custom = ref('')

function at(daysAhead: number, hour: number): Date {
    const d = new Date()
    d.setDate(d.getDate() + daysAhead)
    d.setHours(hour, 0, 0, 0)
    return d
}

const pad = (n: number) => String(n).padStart(2, '0')
const toLocalInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
const minLocal = computed(() => toLocalInput(new Date(Date.now() + 60_000)))

const options = computed(() => {
    const now = new Date()
    const list = [
        { label: t('messages.schedule.inOneHour'), date: new Date(now.getTime() + 3_600_000) },
        { label: t('messages.schedule.tomorrowAt', { time: '07:00' }), date: at(1, 7) },
        { label: t('messages.schedule.tomorrowAt', { time: '15:00' }), date: at(1, 15) },
    ]
    // Before 15:00 today, the afternoon handover is the most likely target.
    if (now.getHours() < 14) list.splice(1, 0, { label: t('messages.schedule.todayAt', { time: '15:00' }), date: at(0, 15) })
    return list.map((o) => ({ label: o.label, hint: `${pad(o.date.getHours())}:${pad(o.date.getMinutes())}`, iso: o.date.toISOString() }))
})

const customIso = computed(() => {
    if (!custom.value) return ''
    const d = new Date(custom.value)
    return isNaN(d.getTime()) || d.getTime() <= Date.now() ? '' : d.toISOString()
})

function pick(iso: string, close: () => void) {
    if (!iso) return
    emit('schedule', iso)
    custom.value = ''
    close()
}
</script>
