<template>
    <dl v-if="totals" class="ml-auto mt-5 w-full max-w-xs space-y-1 text-sm">
        <template v-if="totals.subtotal !== null">
            <div class="flex justify-between gap-x-4">
                <dt class="text-gray-600">{{ $t('invoicePayment.subtotal') }}</dt>
                <dd class="tabular-nums">{{ formatAmount(totals.subtotal) }}</dd>
            </div>
            <div class="flex justify-between gap-x-4">
                <dt class="text-gray-600">{{ $t('invoicePayment.vat') }}</dt>
                <dd class="tabular-nums">{{ formatAmount(totals.vat) }}</dd>
            </div>
        </template>
        <div class="flex justify-between gap-x-4 border-t border-gray-200 pt-2 text-base font-semibold">
            <dt>{{ $t('invoicePayment.total') }}</dt>
            <dd class="tabular-nums">{{ formatAmount(totals.total) }}</dd>
        </div>
    </dl>
</template>

<script setup lang="ts">
import { useAmountFormatter } from '@/composables/amountFormatter'

/**
 * Subtotal, VAT and total under an invoice's lines, as the API sends them.
 * Subtotal and VAT are null when the lines do not add up to the total; then
 * only the total is shown.
 */
const props = defineProps({
    invoice: { type: Object as () => any, default: null },
})

const { formatAmount } = useAmountFormatter()

const totals = computed(() => props.invoice?.totals ?? null)
</script>
