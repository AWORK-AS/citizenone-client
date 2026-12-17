<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import type { FmkBasketItem, FmkCardSummary } from '@/types/fmk'
import { fmkPharmacySuggestions } from '@/utils/fmk'
import { fMKService } from '@/components/api/user/FMKService'
import { useAlert } from '@/composables/alert'
import { useFmkPharmacyForm } from '@/composables/useFmkPharmacyForm'

/**
 * GK 16.2/16.5: the order basket. Medicines with an open prescription are
 * ordered from one pharmacy in one order; those waiting for a new
 * prescription stay in the basket (and staff are told) until the doctor
 * has issued it.
 */
const props = defineProps<{ citizenUuid: string, card: FmkCardSummary, canEdit?: boolean }>()
const emit = defineEmits<{ cardChanged: [], ordered: [] }>()

const { t } = useI18n()
const { successAlert, errorAlert } = useAlert()

const items = shallowRef<FmkBasketItem[] | null>(null)
const pending = shallowRef(false)
const ordering = shallowRef(false)
const error = shallowRef<string | null>(null)

const suggestions = computed(() => fmkPharmacySuggestions(props.card))
const { form, valid, payload } = useFmkPharmacyForm(() => suggestions.value)
const ready = computed(() => (items.value ?? []).filter(i => i.state === 'ready'))
const waiting = computed(() => (items.value ?? []).filter(i => i.state === 'waiting'))
const canOrder = computed(() => ready.value.length > 0 && valid.value && !ordering.value)

async function run(call: () => Promise<any>) {
    pending.value = true
    error.value = null
    try {
        const response = await call()
        items.value = ((response?.data ?? response) ?? []) as FmkBasketItem[]
    } catch (cause: any) {
        if (cause?.code === 'fmk_card_changed') emit('cardChanged')
        else error.value = cause?.message ?? String(cause)
    } finally {
        pending.value = false
    }
}
const load = () => run(() => fMKService.getBasket(props.citizenUuid))
const add = (identifier: string) => run(() => fMKService.addToBasket(props.citizenUuid, identifier, props.card.version))
const remove = (item: FmkBasketItem) => run(() => fMKService.removeFromBasket(props.citizenUuid, item.uuid))

async function order() {
    if (!valid.value) return
    ordering.value = true
    try {
        const response = await fMKService.orderBasket(props.citizenUuid, {
            ...payload(),
            card_version: props.card.version ?? undefined,
        })
        const result = (response?.data ?? response) as { ordered: string[], waiting: string[] }
        successAlert(`${t('alert.success')}!`, t('fmk.basket.ordered', { drugs: result.ordered.join(', ') }))
        emit('ordered')
        await load()
    } catch (cause: any) {
        if (cause?.code === 'fmk_card_changed') emit('cardChanged')
        else errorAlert(`${t('alert.somethingWentWrong')}!`, cause?.message ?? '')
    } finally {
        ordering.value = false
    }
}

defineExpose({ load, add })
</script>

<template>
    <section class="rounded-2xl border border-[#e2e8f0] bg-white" :aria-label="$t('fmk.basket.title')">
        <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <h2 class="flex items-center gap-2 text-base font-semibold text-[#1a2332]">
                <Icon name="ph:shopping-cart-simple" class="size-5 text-[#0f4c75]" aria-hidden="true" />
                {{ $t('fmk.basket.title') }}
                <span v-if="items?.length" class="rounded-full bg-[#0f4c75] px-2 py-0.5 text-[11px] font-semibold text-white">{{ items.length }}</span>
            </h2>
            <button type="button" :disabled="pending" @click="load"
                class="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0f4c75] hover:border-[#0f4c75] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2dbab2]">
                <Icon :name="pending ? 'ph:spinner' : 'ph:arrows-clockwise'" :class="['size-4', pending && 'motion-safe:animate-spin']" aria-hidden="true" />
                {{ items ? $t('fmk.header.refresh') : $t('fmk.basket.open') }}
            </button>
        </div>
        <p v-if="error" role="alert" class="mx-4 mb-3 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-sm text-[#991b1b] sm:mx-6">{{ error }}</p>
        <p v-if="items && !items.length" class="px-4 pb-4 text-sm text-[#64748b] sm:px-6">{{ $t('fmk.basket.empty') }}</p>

        <template v-if="items?.length">
            <ul class="divide-y divide-[#f1f5f9] border-t border-[#f1f5f9]">
                <li v-for="item in items" :key="item.uuid" class="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm sm:px-6">
                    <span class="flex flex-wrap items-center gap-2">
                        <span class="font-semibold text-[#1a2332]">{{ item.drug_name }}</span>
                        <span class="rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                            :class="item.state === 'ready' ? 'border-[#2dbab2]/40 bg-[#f0faf9] text-[#1b6d8a]' : 'border-[#fed7aa] bg-[#fff7ed] text-[#c2410c]'">
                            {{ $t(`fmk.basket.states.${item.state}`) }}
                        </span>
                    </span>
                    <button v-if="canEdit" type="button" :aria-label="$t('fmk.basket.remove', { drug: item.drug_name })" @click="remove(item)"
                        class="rounded p-1 text-[#64748b] hover:text-[#b91c1c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2dbab2]">
                        <Icon name="ph:trash" class="size-4" aria-hidden="true" />
                    </button>
                </li>
            </ul>

            <form v-if="canEdit" class="space-y-4 border-t border-[#f1f5f9] px-4 py-4 sm:px-6" @submit.prevent="order">
                <ModulesUserFmkPharmacyFields name="fmk-basket" :form="form" :suggestions="suggestions" />

                <!-- GK 16.5.4: say that waiting medicines are not in this order. -->
                <p v-if="waiting.length" role="status" class="rounded-lg border border-[#fed7aa] bg-[#fff7ed] px-3 py-2 text-xs text-[#9a3412]">
                    {{ $t('fmk.basket.waitingNote', { drugs: waiting.map(i => i.drug_name).join(', ') }) }}
                </p>
                <div class="flex justify-end">
                    <button type="submit" :disabled="!canOrder"
                        class="inline-flex items-center gap-2 rounded-lg bg-[#2dbab2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1b6d8a] disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2dbab2] focus-visible:ring-offset-2">
                        <Icon :name="ordering ? 'ph:spinner' : 'ph:storefront'" :class="['size-4', ordering && 'motion-safe:animate-spin']" aria-hidden="true" />
                        {{ $t('fmk.basket.order', { count: ready.length }, ready.length) }}
                    </button>
                </div>
            </form>
        </template>
    </section>
</template>
