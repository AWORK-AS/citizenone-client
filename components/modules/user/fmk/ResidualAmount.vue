<script setup lang="ts">
import { shallowRef, watch } from 'vue'
import { fMKService } from '@/components/api/user/FMKService'
import type { FmkResidualAmount } from '@/types/fmk'

/** GK 6.1.6: what is dispensed and what is left on a prescription, fetched from FMK when staff ask. */
const props = defineProps<{ citizenUuid: string, prescriptionId: string }>()

const amount = shallowRef<FmkResidualAmount | null>(null)
const pending = shallowRef(false)
const error = shallowRef<string | null>(null)

watch(() => props.prescriptionId, () => { amount.value = null; error.value = null })

async function load() {
    const id = props.prescriptionId
    pending.value = true
    error.value = null
    try {
        const response = await fMKService.getResidualAmount(props.citizenUuid, id)
        if (id === props.prescriptionId) amount.value = (response?.data ?? response) as FmkResidualAmount
    } catch (cause: any) {
        if (id === props.prescriptionId) error.value = cause?.message ?? String(cause)
    } finally {
        pending.value = false
    }
}
</script>

<template>
    <p v-if="amount" class="text-sm text-[#1a2332]" aria-live="polite">
        <span class="font-semibold">{{ $t('fmk.residual.left', { amount: amount.residual ?? '–', unit: amount.unit ?? '' }) }}</span>
        <span class="text-[#64748b]"> · {{ $t('fmk.residual.dispensed', { amount: amount.effectuated ?? '–', unit: amount.unit ?? '' }) }}</span>
    </p>
    <template v-else>
        <button type="button" :disabled="pending" @click="load"
            class="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0f4c75] hover:border-[#0f4c75] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2dbab2]">
            <Icon :name="pending ? 'ph:spinner' : 'ph:package'" :class="['size-4', pending && 'motion-safe:animate-spin']" aria-hidden="true" />
            {{ $t('fmk.residual.show') }}
        </button>
        <p v-if="error" role="alert" class="mt-2 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-sm text-[#991b1b]">{{ error }}</p>
    </template>
</template>
