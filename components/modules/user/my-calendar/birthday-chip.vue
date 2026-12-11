<template>
    <!-- Roadmap #307: a birthday on its day, like the holidays. Opens the citizen or the employee. -->
    <NuxtLink :to="birthdayLink(props.birthday)" data-testid="calendar-birthday"
        :title="label"
        class="flex min-w-0 items-center gap-x-1 rounded-md bg-rose-50 px-1.5 py-0.5 font-medium text-rose-700 ring-1 ring-inset ring-rose-200 transition-colors hover:bg-rose-100"
        :class="props.compact ? 'text-[11px]' : 'text-xs'"
        @click.stop>
        <span aria-hidden="true">🎂</span>
        <span class="truncate">{{ label }}</span>
    </NuxtLink>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { birthdayLink, type CalendarBirthday } from '@/utils/calendarBirthdays'

const props = defineProps<{
    birthday: CalendarBirthday
    compact?: boolean
}>()

const { t } = useI18n()

const label = computed(() => props.birthday.age
    ? t('calendar.birthdays.withAge', { name: props.birthday.name, age: props.birthday.age })
    : props.birthday.name)
</script>
