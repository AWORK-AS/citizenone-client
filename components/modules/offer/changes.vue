<template>
    <!-- What changed since the version sent before: both sides see the same, as it was sent -->
    <section class="bg-white border border-line rounded-xl shadow-sm" data-testid="offer-changes">
        <div class="px-5 py-4 border-b border-line">
            <h2 class="text-[13px] font-semibold text-ink">{{ $t('offers.changes.title', { version: previous.version }) }}</h2>
            <p class="text-[12px] text-ink-muted">{{ $t('offers.changes.intro', { date: formatDate(previous.sent_at) }) }}</p>
        </div>
        <ul class="px-5 py-3 divide-y divide-surface-canvas text-[13px]">
            <li v-for="line in previous.lines" :key="line.name + line.change" class="py-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"
                data-testid="offer-change">
                <span class="flex items-center gap-2 min-w-0">
                    <span class="font-medium text-ink">{{ line.name }}</span>
                    <span class="px-2 py-0.5 rounded-full border text-[11px] font-semibold" :class="BADGE[line.change]">
                        {{ $t(`offers.changes.${line.change}`) }}
                    </span>
                </span>
                <span class="tabular-nums text-ink-body whitespace-nowrap">
                    <span v-if="line.before" :class="{ 'line-through text-ink-muted': line.change === 'removed' }">{{ describe(line.before) }}</span>
                    <template v-if="line.before && line.now"> <Icon name="ph:arrow-right" class="inline h-3 w-3 text-ink-muted" aria-hidden="true" /><span class="sr-only">{{ $t('offers.changes.to') }}</span> </template>
                    <span v-if="line.now" class="font-medium text-ink">{{ describe(line.now) }}</span>
                </span>
            </li>
            <li class="py-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-semibold text-ink" data-testid="offer-change-total">
                <span>{{ $t('offers.changes.total') }}</span>
                <span class="tabular-nums whitespace-nowrap">
                    <span class="font-normal text-ink-muted">{{ dkk(previous.total_before) }}</span>
                    <Icon name="ph:arrow-right" class="inline h-3 w-3 mx-1 text-ink-muted" aria-hidden="true" /><span class="sr-only">{{ $t('offers.changes.to') }}</span>
                    {{ dkk(previous.total_now) }}
                </span>
            </li>
        </ul>
    </section>
</template>

<script setup lang="ts">
/**
 * The difference between this version of an offer and the one sent before
 * it, from the API's `previous`: lines added, removed or with another
 * quantity or price, and the total including VAT before and now.
 */
import { useAmountFormatter } from '@/composables/amountFormatter'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'

defineProps<{ previous: { version: number, sent_at: string | null, lines: any[], total_before: number, total_now: number } }>()

const { formatAmount } = useAmountFormatter()
const { formatDateToReadable } = useDatetimeFormatter()

const BADGE: Record<string, string> = {
    added: 'bg-success-soft text-success-ink border-success-line',
    removed: 'bg-surface-canvas text-ink-body border-line',
    changed: 'bg-info-soft text-info border-info-line',
}

const dkk = (value: unknown) => formatAmount(Number(value ?? 0), 'DKK')
const formatDate = (value?: string | null) => value ? formatDateToReadable(value) : '—'
const describe = (side: { quantity: number, unit_price: number }) => `${side.quantity} × ${dkk(side.unit_price)}`
</script>
