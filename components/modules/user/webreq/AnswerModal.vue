<script setup lang="ts">
import { shallowRef, watch } from 'vue'
import { webReqService } from '@/components/api/user/WebReqService'
import type { WebReqOrder } from '@/types/webreq'

/** Marks an order's answer as received; a note goes in the journal with it. */
const props = defineProps<{ order: WebReqOrder | null, citizenUuid: string }>()
const emit = defineEmits<{ close: [], saved: [] }>()

const note = shallowRef('')
const saving = shallowRef(false)
const error = shallowRef<string | null>(null)

watch(() => props.order, () => {
    note.value = ''
    error.value = null
})

async function save() {
    if (!props.order) return
    saving.value = true
    error.value = null
    try {
        await webReqService.answer(props.citizenUuid, props.order.uuid, note.value.trim() || null)
        emit('saved')
    } catch (cause: any) {
        error.value = cause?.message ?? String(cause)
    } finally {
        saving.value = false
    }
}
</script>

<template>
    <Modal :show="order !== null" :title="$t('webreq.answer.title')" size="md" @close="emit('close')">
        <template #modal-body>
            <form v-if="order" class="space-y-4" @submit.prevent="save">
                <p class="text-sm text-[#1a2332]">{{ order.analyses }}</p>
                <p class="text-sm text-[#64748b]">{{ $t('webreq.answer.hint') }}</p>
                <Alert v-if="error" type="danger" :text="error" />
                <div>
                    <FormLabel for="webreq-answer-note" :label="$t('webreq.answer.note')" />
                    <FormTextArea id="webreq-answer-note" name="webreq-answer-note" v-model="note" :rows="3"
                        :placeholder="$t('webreq.answer.notePlaceholder')" />
                </div>
                <div class="flex justify-end gap-2 pb-2">
                    <FormButton type="button" buttonStyle="action" @click="emit('close')">{{ $t('webreq.cancel') }}</FormButton>
                    <FormButton type="submit" buttonStyle="primary" :disabled="saving">
                        <Icon :name="saving ? 'ph:spinner' : 'ph:check'" :class="['size-4', saving && 'motion-safe:animate-spin']" aria-hidden="true" />
                        {{ $t('webreq.answer.save') }}
                    </FormButton>
                </div>
            </form>
        </template>
    </Modal>
</template>
