<script setup lang="ts">
import type { FmkPharmacyOrder } from '@/types/fmk'
import { fmkOrganisation } from '@/utils/fmk'
import { useFmkModifier } from '@/composables/useFmkModifier'

/**
 * Orders at the pharmacy for one prescription (GK 3.14.2, 16.2.2, 16.5.3):
 * FMK's status, which pharmacy, who ordered and when.
 */
defineProps<{ orders: FmkPharmacyOrder[] }>()
const { by } = useFmkModifier()
</script>

<template>
    <ul class="divide-y divide-[#f1f5f9] rounded-xl border border-[#e2e8f0]">
        <li v-for="(o, i) in orders" :key="o.identifier ?? i" class="px-4 py-2.5 text-sm">
            <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span class="font-semibold text-[#1a2332]">{{ fmkOrganisation(o.pharmacy).name || $t('fmk.order.unknownPharmacy') }}</span>
                <span class="rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                    :class="o.is_open ? 'border-[#2dbab2]/40 bg-[#f0faf9] text-[#1b6d8a]' : 'border-[#e2e8f0] bg-[#f8fafc] text-[#475569]'">{{ o.status ?? '–' }}</span>
            </p>
            <p v-if="o.ordered_by" class="text-xs text-[#64748b]">{{ $t('fmk.order.orderedBy', { by: by(o.ordered_by) }) }}</p>
            <p v-if="o.delivery.length || o.instructions.length" class="text-xs text-[#64748b]">{{ [...o.delivery, ...o.instructions].join(' · ') }}</p>
        </li>
    </ul>
</template>
