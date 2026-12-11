<template>
    <div role="dialog" :aria-label="$t('meetings.room.background')"
        class="w-80 rounded-xl bg-white p-3 shadow-lg text-left" @keydown.esc="$emit('close')">
        <div class="flex items-center justify-between pb-2">
            <p class="text-sm font-semibold text-[#1a2332]">{{ $t('meetings.room.background') }}</p>
            <button type="button" class="rounded p-1 text-gray-500 hover:bg-gray-100" :aria-label="$t('meetings.room.closeBackground')"
                @click="$emit('close')">
                <Icon name="ph:x" class="h-4 w-4" />
            </button>
        </div>

        <div class="grid grid-cols-3 gap-2">
            <button type="button" :class="tileClass('none')" :aria-pressed="modelValue === 'none'" data-background="none"
                :title="$t('meetings.room.backgroundNone')" @click="$emit('select', 'none')">
                <span class="flex h-full w-full flex-col items-center justify-center gap-0.5 bg-gray-50 text-gray-600">
                    <Icon name="ph:prohibit" class="h-5 w-5" />
                    <span class="text-[11px]">{{ $t('meetings.room.backgroundNone') }}</span>
                </span>
            </button>
            <button type="button" :class="tileClass('blur')" :aria-pressed="modelValue === 'blur'" data-background="blur"
                :title="$t('meetings.room.backgroundBlur')" @click="$emit('select', 'blur')">
                <span class="flex h-full w-full flex-col items-center justify-center gap-0.5 bg-gradient-to-br from-gray-200 to-gray-400 text-gray-700">
                    <Icon name="ph:person-simple-circle" class="h-5 w-5" />
                    <span class="text-[11px]">{{ $t('meetings.room.backgroundBlur') }}</span>
                </span>
            </button>
            <button v-for="name in BUILT_IN_BACKGROUNDS" :key="name" type="button" :class="tileClass(name)"
                :aria-pressed="modelValue === name" :data-background="name" :title="$t(`meetings.room.backgrounds.${name}`)" @click="$emit('select', name)">
                <img :src="backgroundThumb(name)" alt="" class="h-full w-full object-cover" loading="lazy">
            </button>
            <div v-if="custom" class="relative">
                <button type="button" :class="tileClass('custom')" class="w-full" :aria-pressed="modelValue === 'custom'" data-background="custom"
                    :title="$t('meetings.room.backgroundOwn')" @click="$emit('select', 'custom')">
                    <img :src="custom" alt="" class="h-full w-full object-cover">
                </button>
                <button type="button" class="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#111827] text-white shadow"
                    :aria-label="$t('meetings.room.backgroundRemoveOwn')" :title="$t('meetings.room.backgroundRemoveOwn')"
                    data-background-remove @click="$emit('remove-custom')">
                    <Icon name="ph:x" class="h-3 w-3" />
                </button>
            </div>
            <label :class="tileClass('upload')" class="cursor-pointer" :title="$t('meetings.room.backgroundUpload')">
                <span class="flex h-full w-full flex-col items-center justify-center gap-0.5 border border-dashed border-gray-300 text-[#0f4c75] hover:bg-[#f0faf9]">
                    <Icon :name="busy ? 'ph:spinner' : 'ph:upload-simple'" class="h-5 w-5" :class="busy && 'animate-spin'" />
                    <span class="text-[11px]">{{ $t('meetings.room.backgroundUploadShort') }}</span>
                </span>
                <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" data-background-upload :disabled="busy" @change="pick">
            </label>
        </div>

        <p v-if="error" data-background-error class="pt-2 text-xs text-red-600">{{ error }}</p>
        <p class="pt-2 text-xs text-gray-500">{{ $t('meetings.room.backgroundPrivacy') }}</p>
    </div>
</template>

<script setup lang="ts">
import { BUILT_IN_BACKGROUNDS, backgroundThumb, type MeetingBackground } from '@/utils/meetingBackgrounds'

const props = defineProps<{
    modelValue: MeetingBackground
    custom: string
    busy?: boolean
    error?: string
}>()

const emit = defineEmits<{
    select: [choice: MeetingBackground]
    upload: [file: File]
    'remove-custom': []
    close: []
}>()

function tileClass(name: string) {
    const active = props.modelValue === name
    return [
        'relative block aspect-video overflow-hidden rounded-lg transition',
        active ? 'ring-2 ring-[#2dbab2] ring-offset-1' : 'ring-1 ring-gray-200 hover:ring-gray-400',
    ]
}

function pick(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (file) emit('upload', file)
}
</script>
