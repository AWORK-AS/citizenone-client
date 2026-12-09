<template>
    <div class="flex items-center gap-4" data-testid="staff-photo">
        <img :src="shown" :alt="name" @error="failed = true"
            class="w-20 h-20 shrink-0 rounded-full object-cover ring-4 ring-[#f0faf9] border border-[#2dbab2]/40" />
        <div class="min-w-0 space-y-1">
            <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-primary px-3 py-1.5 text-[12px] font-semibold text-primary hover:bg-[#f0faf9]"
                :class="{ 'opacity-60 pointer-events-none': uploading }">
                <input type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" :disabled="uploading"
                    @change="pick" data-testid="staff-photo-input" />
                <Icon name="ph:camera" class="w-4 h-4" aria-hidden="true" />
                {{ uploading ? $t('superadmin.profile.photoUploading') : $t(image ? 'superadmin.profile.photoChange' : 'superadmin.profile.photoUpload') }}
            </label>
            <p class="text-[12px] text-ink-muted">{{ hint || $t('superadmin.profile.photoRules') }}</p>
        </div>
    </div>
</template>

<script setup lang="ts">
/** A colleague's round photo with a button to choose a new one. The parent uploads it. */
import { avatarUrl } from '@/utils/avatar'

const props = defineProps<{ image?: string | null; name: string; uploading?: boolean; hint?: string }>()
const emit = defineEmits<{ (event: 'pick', photo: File): void }>()

const failed = ref(false)
watch(() => props.image, () => { failed.value = false })
const shown = computed(() => !failed.value && props.image ? props.image : avatarUrl(props.name || 'CitizenOne'))

function pick(event: Event) {
    const input = event.target as HTMLInputElement
    const photo = input.files?.[0]
    input.value = ''
    if (photo) emit('pick', photo)
}
</script>
