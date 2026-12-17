<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { FmkEffectuation } from '@/types/fmk'
import { fMKService } from '@/components/api/user/FMKService'
import { useFmkModifier } from '@/composables/useFmkModifier'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'

/**
 * Dispensings and administrations registered on FMK (GK 3.16, 6.2, 13.3):
 * when, how (given, handed out, pharmacy, dose dispensed), what and by whom.
 *
 * The card holds the latest 30. With `source` the rest can be fetched page by
 * page (GK 13.3.2).
 */
const props = defineProps<{
    effectuations: FmkEffectuation[]
    source?: { citizenUuid: string, drugMedicationId: string, from: string | null, total: number | null, negativeConsent: 'consent' | 'emergency' | null }
}>()

const { t } = useI18n()
const { by } = useFmkModifier()
const { formatDateTimeToReadable } = useDatetimeFormatter()

const fetched = shallowRef<FmkEffectuation[]>([])
const next = shallowRef<string | null>(null)
const pending = shallowRef(false)
const error = shallowRef<string | null>(null)
watch(() => props.effectuations, () => {
    fetched.value = []
    next.value = props.source?.from ?? null
    error.value = null
}, { immediate: true })

const all = computed(() => [...props.effectuations, ...fetched.value])

async function loadMore() {
    if (!props.source || !next.value) return
    const base = props.effectuations
    pending.value = true
    error.value = null
    try {
        const response = await fMKService.getMoreEffectuations(props.source.citizenUuid, props.source.drugMedicationId, next.value, props.source.negativeConsent)
        // Another medicine was opened meanwhile.
        if (base !== props.effectuations) return
        const data = (response?.data ?? response) as { effectuations: FmkEffectuation[], more_from: string | null }
        const known = new Set(all.value.map(e => e.identifier))
        fetched.value = [...fetched.value, ...data.effectuations.filter(e => !e.identifier || !known.has(e.identifier))]
        next.value = data.more_from
    } catch (cause: any) {
        if (base === props.effectuations) error.value = cause?.message ?? String(cause)
    } finally {
        pending.value = false
    }
}

const METHODS: Record<string, string> = {
    'indgivet': 'given',
    'udleveret': 'handedOut',
    'en- eller flergangs apoteksudlevering': 'pharmacy',
    'dosisdispenseret apoteksudlevering': 'doseDispensed',
}

function method(e: FmkEffectuation): string {
    const key = METHODS[(e.method ?? '').toLowerCase()]
    return key ? t(`fmk.effectuation.methods.${key}`) : (e.method ?? t('fmk.effectuation.methods.unknown'))
}

function what(e: FmkEffectuation): string {
    if (e.according_to_drug_medication) return t('fmk.effectuation.asOrdered')
    if (e.dose_quantity) return [e.dose_quantity, e.dose_unit, e.drug_name].filter(Boolean).join(' ')
    const packages = e.package_quantity ? t('fmk.effectuation.packages', { count: e.package_quantity }, e.package_quantity) : null
    return [packages, e.package_size && `× ${e.package_size}`, e.drug_name].filter(Boolean).join(' ')
}
</script>

<template>
    <ul class="divide-y divide-[#f1f5f9] rounded-xl border border-[#e2e8f0]">
        <li v-for="(e, i) in all" :key="e.identifier ?? i" class="px-4 py-2.5 text-sm">
            <p class="flex flex-wrap items-baseline gap-x-2">
                <span class="font-semibold text-[#1a2332]">{{ e.date_time ? formatDateTimeToReadable(e.date_time) : '–' }}</span>
                <span class="rounded-full border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-[11px] font-semibold text-[#475569]">{{ method(e) }}</span>
            </p>
            <p v-if="what(e)" class="text-[#1a2332]">{{ what(e) }}</p>
            <p v-if="e.created" class="text-xs text-[#64748b]">{{ by({ By: e.created.By }) }}</p>
        </li>
        <li v-if="next" class="flex flex-wrap items-center gap-3 px-4 py-2.5 text-xs text-[#64748b]">
            <button type="button" :disabled="pending" @click="loadMore"
                class="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0f4c75] hover:border-[#0f4c75] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2dbab2]">
                <Icon :name="pending ? 'ph:spinner' : 'ph:caret-down'" :class="['size-4', pending && 'motion-safe:animate-spin']" aria-hidden="true" />
                {{ $t('fmk.effectuation.loadMore') }}
            </button>
            <span v-if="source?.total" aria-live="polite">{{ $t('fmk.effectuation.shownOf', { shown: all.length, total: source.total }) }}</span>
        </li>
        <li v-if="error" role="alert" class="bg-[#fef2f2] px-4 py-2.5 text-sm text-[#991b1b]">{{ error }}</li>
    </ul>
</template>
