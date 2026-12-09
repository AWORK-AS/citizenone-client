<template>
    <section class="bg-white border border-line rounded-xl shadow-sm p-5 space-y-4" data-testid="offer-testimonials">
        <h2 class="text-[13px] font-semibold text-ink">Det siger andre bosteder</h2>
        <div class="grid gap-3 sm:grid-cols-3">
            <figure v-for="item in OFFER_TESTIMONIALS" :key="item.name" class="flex flex-col rounded-lg bg-[#f8fafc] border border-line p-4">
                <blockquote class="flex-1 text-[13px] leading-relaxed text-ink-body">“{{ item.quote }}”</blockquote>
                <figcaption class="mt-3 flex items-center gap-2">
                    <img :src="avatarUrl(item.name)" alt="" class="w-8 h-8 rounded-full shrink-0" />
                    <span class="min-w-0">
                        <span class="block text-[12px] font-semibold text-ink">{{ item.name }}</span>
                        <span class="block text-[11px] text-ink-muted">{{ item.role }}</span>
                    </span>
                </figcaption>
            </figure>
        </div>
        <a :href="OFFER_TRUSTPILOT_URL" target="_blank" rel="noopener" class="inline-flex items-center gap-1 text-[12px] text-secondary hover:underline">
            Se alle anmeldelser på Trustpilot
            <Icon name="ph:arrow-square-out" class="w-3.5 h-3.5" aria-hidden="true" />
        </a>
    </section>
</template>

<script setup lang="ts">
/** Quotes from other care homes for a new customer's offer. Danish only; see composables/offerTestimonials. */
import { OFFER_TESTIMONIALS, OFFER_TRUSTPILOT_URL } from '@/composables/offerTestimonials'
import { avatarUrl } from '@/utils/avatar'
</script>
