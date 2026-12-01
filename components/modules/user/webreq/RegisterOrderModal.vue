<script setup lang="ts">
import { reactive, shallowRef, watch } from 'vue'
import { webReqService } from '@/components/api/user/WebReqService'

/**
 * Registers a requisition made in WebReq, so it is in the journal and the
 * answer is waited for. WebReq itself does not tell CitizenOne yet.
 */
const props = defineProps<{ show: boolean, citizenUuid: string }>()
const emit = defineEmits<{ close: [], saved: [] }>()

const form = reactive({ analyses: '', sample_on: '', note: '' })
const saving = shallowRef(false)
const error = shallowRef<string | null>(null)
const fieldErrors = shallowRef<Record<string, string[]>>({})

watch(() => props.show, (open) => {
    if (!open) return
    form.analyses = ''
    form.sample_on = ''
    form.note = ''
    error.value = null
    fieldErrors.value = {}
})

async function save() {
    saving.value = true
    error.value = null
    fieldErrors.value = {}
    try {
        await webReqService.register(props.citizenUuid, {
            analyses: form.analyses.trim(),
            sample_on: form.sample_on || null,
            note: form.note.trim() || null,
        })
        emit('saved')
    } catch (cause: any) {
        fieldErrors.value = cause?.errors ?? {}
        error.value = cause?.message ?? String(cause)
    } finally {
        saving.value = false
    }
}
</script>

<template>
    <Modal :show="show" :title="$t('webreq.register.title')" size="md" :allowOverflow="true" @close="emit('close')">
        <template #modal-body>
            <form class="space-y-4" @submit.prevent="save">
                <p class="text-sm text-[#64748b]">{{ $t('webreq.register.hint') }}</p>
                <Alert v-if="error && !Object.keys(fieldErrors).length" type="danger" :text="error" />
                <div>
                    <FormLabel for="webreq-analyses" :label="$t('webreq.register.analyses')" />
                    <FormTextField id="webreq-analyses" name="webreq-analyses" v-model="form.analyses" :maxLength="500"
                        :placeholder="$t('webreq.register.analysesPlaceholder')" />
                    <FormError v-if="fieldErrors.analyses" :error="fieldErrors.analyses[0]" />
                </div>
                <div>
                    <FormLabel for="webreq-sample-on" :label="$t('webreq.register.sampleOn')" />
                    <FormDateField id="webreq-sample-on" name="webreq-sample-on" v-model="form.sample_on" />
                    <FormError v-if="fieldErrors.sample_on" :error="fieldErrors.sample_on[0]" />
                </div>
                <div>
                    <FormLabel for="webreq-note" :label="$t('webreq.register.note')" />
                    <FormTextArea id="webreq-note" name="webreq-note" v-model="form.note" :rows="3"
                        :placeholder="$t('webreq.register.notePlaceholder')" />
                    <FormError v-if="fieldErrors.note" :error="fieldErrors.note[0]" />
                </div>
                <div class="flex justify-end gap-2 pb-2">
                    <FormButton type="button" buttonStyle="action" @click="emit('close')">{{ $t('webreq.cancel') }}</FormButton>
                    <FormButton type="submit" buttonStyle="primary" :disabled="saving || !form.analyses.trim()">
                        <Icon :name="saving ? 'ph:spinner' : 'ph:check'" :class="['size-4', saving && 'motion-safe:animate-spin']" aria-hidden="true" />
                        {{ $t('webreq.register.save') }}
                    </FormButton>
                </div>
            </form>
        </template>
    </Modal>
</template>
