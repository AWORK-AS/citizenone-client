<script setup lang="ts">
import type { FmkPharmacy } from '@/types/fmk'
import { FMK_DELIVERY } from '@/composables/useFmkPharmacyForm'
import type { FmkPharmacyForm } from '@/composables/useFmkPharmacyForm'

/** Pharmacy, delivery and message: the fields of useFmkPharmacyForm. The limits are FMK's. name: unique on the page, for the radio group. */
defineProps<{ form: FmkPharmacyForm, suggestions: FmkPharmacy[], name: string }>()
const inputClass = 'w-full rounded-lg border border-[#e2e8f0] px-3 py-2 text-sm focus:border-[#0f4c75] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2dbab2]'
</script>

<template>
    <div class="space-y-4">
        <fieldset class="space-y-2">
            <legend class="mb-1 text-sm font-semibold text-[#1a2332]">{{ $t('fmk.basket.pharmacy') }}</legend>
            <label v-for="(p, i) in suggestions" :key="p.id" class="flex cursor-pointer items-center gap-3 text-sm">
                <input v-model="form.pharmacy" type="radio" :name="`${name}-pharmacy`" :value="String(i)" class="size-4 accent-[#0f4c75]" />
                <span>{{ p.name }} <span class="text-[#64748b]">({{ p.id_source }} {{ p.id }})</span></span>
            </label>
            <label v-if="suggestions.length" class="flex cursor-pointer items-center gap-3 text-sm">
                <input v-model="form.pharmacy" type="radio" :name="`${name}-pharmacy`" value="other" class="size-4 accent-[#0f4c75]" />
                {{ $t('fmk.basket.otherPharmacy') }}
            </label>
            <div v-if="form.pharmacy === 'other' || !suggestions.length" class="grid gap-2 sm:grid-cols-3">
                <input v-model="form.other.name" :class="inputClass" class="sm:col-span-3" maxlength="200" :placeholder="$t('fmk.basket.pharmacyName')" :aria-label="$t('fmk.basket.pharmacyName')" />
                <select v-model="form.other.id_source" :class="inputClass" :aria-label="$t('fmk.request.idType')">
                    <option value="SOR">SOR</option>
                    <option value="EAN-Lokationsnummer">EAN</option>
                    <option value="CVR-P">CVR-P</option>
                </select>
                <input v-model="form.other.id" :class="inputClass" class="sm:col-span-2" inputmode="numeric" maxlength="20" :placeholder="$t('fmk.request.number')" :aria-label="$t('fmk.request.number')" />
            </div>
        </fieldset>

        <label class="block text-sm">
            <span class="mb-1 block font-semibold text-[#1a2332]">{{ $t('fmk.basket.delivery') }}</span>
            <select v-model="form.delivery" :class="inputClass">
                <option value="pickup">{{ $t('fmk.basket.pickup') }}</option>
                <option v-for="d in FMK_DELIVERY" :key="d" :value="d">{{ $t(`fmk.basket.priorities.${FMK_DELIVERY.indexOf(d)}`) }}</option>
            </select>
        </label>
        <div v-if="form.delivery.includes('anden adresse')" class="grid gap-2 sm:grid-cols-3">
            <input v-model="form.street" :class="inputClass" class="sm:col-span-2" maxlength="70" :placeholder="$t('fmk.basket.street')" :aria-label="$t('fmk.basket.street')" />
            <input v-model="form.postCode" :class="inputClass" inputmode="numeric" maxlength="4" :placeholder="$t('fmk.basket.postCode')" :aria-label="$t('fmk.basket.postCode')" />
            <input v-model="form.contact" :class="inputClass" class="sm:col-span-3" maxlength="70" :placeholder="$t('fmk.basket.contact')" :aria-label="$t('fmk.basket.contact')" />
        </div>
        <input v-model="form.instruction" :class="inputClass" maxlength="70" :placeholder="$t('fmk.basket.instruction')" :aria-label="$t('fmk.basket.instruction')" />
    </div>
</template>
