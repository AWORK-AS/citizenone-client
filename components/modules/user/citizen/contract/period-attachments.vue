<template>
    <div class="space-y-1.5" data-testid="contract-period-attachments">
        <!-- Each contract opens in the app's viewer through the API, not the stored file's address. -->
        <div v-for="file in attachments" :key="file.uuid" class="group flex min-w-0 items-center gap-1.5">
            <Icon :name="iconFor(file)" class="size-4 shrink-0 text-slate-400" aria-hidden="true" />
            <Tooltip :text="metaOf(file)" wrap position="top" class="min-w-0">
                <button type="button" @click="open(file)" :aria-label="$t('socialWelfare.contract.attachments.open', { name: file.file_name })"
                    class="block max-w-[14rem] truncate text-left text-[13px] font-medium text-secondary hover:underline focus-visible:underline focus-visible:outline-none"
                    data-testid="contract-attachment-open">
                    {{ file.file_name }}
                </button>
            </Tooltip>
            <button v-if="props.canWrite" type="button" @click="confirmRemove(file)"
                :aria-label="$t('socialWelfare.contract.attachments.remove')"
                class="shrink-0 rounded p-0.5 text-slate-300 transition hover:text-red-600 focus-visible:text-red-600 focus-visible:outline-none sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                data-testid="contract-attachment-remove">
                <Icon name="ph:x" class="size-3.5" />
            </button>
        </div>

        <p v-if="!attachments.length && !props.canWrite" class="text-[13px] text-slate-400">-</p>

        <template v-if="props.canWrite">
            <input ref="fileInput" type="file" class="hidden" :accept="ACCEPT" multiple @change="onPick" />
            <Tooltip :text="$t('socialWelfare.contract.attachments.hint')" wrap position="top">
                <button type="button" :disabled="state.isUploading" @click="fileInput?.click()"
                    class="inline-flex items-center gap-1 whitespace-nowrap rounded-md text-[12px] font-medium text-slate-500 transition hover:text-primary focus-visible:text-primary focus-visible:outline-none disabled:cursor-wait disabled:opacity-60"
                    data-testid="contract-attachment-add">
                    <Icon :name="state.isUploading ? 'ph:circle-notch' : 'ph:paperclip'" class="size-3.5"
                        :class="state.isUploading ? 'animate-spin' : ''" aria-hidden="true" />
                    {{ state.isUploading
                        ? $t('socialWelfare.contract.attachments.uploading')
                        : attachments.length ? $t('socialWelfare.contract.attachments.attachAnother') : $t('socialWelfare.contract.attachments.attach') }}
                </button>
            </Tooltip>
        </template>

        <DialogConfirmation :isModalOpen="state.isRemoveOpen"
            :message="$t('socialWelfare.contract.attachments.confirmRemove', { name: state.selected?.file_name ?? '' }) + '?'"
            @close="state.isRemoveOpen = false" @confirm="remove" />
        <ModulesUserDocumentDocsFileModalPreview :isModalOpen="preview.isOpen" :selectedDocument="preview.document"
            :loadFile="loadFile" :downloadFile="downloadFile" :canDownload="true"
            @close="preview.isOpen = false" />
    </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { socialWelfareService } from '@/components/api/user/SocialWelfareService'
import { useAlert } from '@/composables/alert'

/**
 * The signed contracts on one contract period (AW-2026-11312): open, attach,
 * remove. Used in the period history and for the period in force.
 */

// Mirrors the server: PDF, Word or an image, at most 20 MB.
const ACCEPT = '.pdf,.doc,.docx,.odt,.jpg,.jpeg,.png'
const MAX_BYTES = 20 * 1024 * 1024

const props = defineProps({
    period: {
        type: Object as () => Record<string, any>,
        required: true,
    },
    canWrite: {
        type: Boolean,
        default: false,
    },
})
const emit = defineEmits(['changed'])

const { t } = useI18n()
const { successAlert, errorAlert } = useAlert()
const { formatDateToReadable } = useDatetimeFormatter()

const fileInput = ref<HTMLInputElement | null>(null)

const state = reactive({
    isUploading: false,
    isRemoveOpen: false,
    selected: null as any,
})

const preview = reactive({
    isOpen: false,
    document: {} as any,
})

const attachments = computed<any[]>(() => props.period?.attachments ?? [])

function iconFor(file: any): string {
    const type = String(file?.mime_type ?? '')
    if (type.startsWith('image/')) return 'ph:image'
    if (type === 'application/pdf') return 'ph:file-pdf'

    return 'ph:file-text'
}

function metaOf(file: any): string {
    return [
        file?.uploaded_by ? t('socialWelfare.contract.attachments.uploadedBy', { name: file.uploaded_by }) : null,
        file?.created_at ? formatDateToReadable(file.created_at) : null,
    ].filter(Boolean).join(' · ') || file?.file_name
}

function open(file: any) {
    // The viewer reads the type from the name, and fetches through our loaders.
    preview.document = { uuid: file.uuid, name: file.file_name }
    preview.isOpen = true
}

function loadFile(document: any): Promise<Blob | null> {
    return socialWelfareService.viewContractAttachment(document?.uuid)
}

function downloadFile(document: any): Promise<Blob | null> {
    return socialWelfareService.downloadContractAttachment(document?.uuid)
}

async function onPick(event: Event) {
    const input = event.target as HTMLInputElement
    const files = Array.from(input.files ?? [])
    input.value = ''
    if (!files.length || !props.period?.uuid) return

    const tooLarge = files.filter(file => file.size > MAX_BYTES)
    if (tooLarge.length) {
        errorAlert(t('alert.warning'), `${t('socialWelfare.contract.attachments.tooLarge')}: ${tooLarge.map(file => file.name).join(', ')}`)
    }

    const toSend = files.filter(file => file.size <= MAX_BYTES)
    if (!toSend.length) return

    state.isUploading = true
    let added = 0
    try {
        for (const file of toSend) {
            await socialWelfareService.uploadContractAttachment(props.period.uuid, file)
            added++
        }
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('alert.error'))
    }
    state.isUploading = false

    if (added) {
        successAlert(`${t('alert.success')}!`, t('socialWelfare.contract.attachments.added') + '.')
        emit('changed')
    }
}

function confirmRemove(file: any) {
    state.selected = file
    state.isRemoveOpen = true
}

async function remove() {
    state.isRemoveOpen = false
    if (!state.selected?.uuid) return
    try {
        await socialWelfareService.deleteContractAttachment(state.selected.uuid)
        successAlert(`${t('alert.success')}!`, t('socialWelfare.contract.attachments.removed') + '.')
        emit('changed')
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('alert.error'))
    }
}
</script>
