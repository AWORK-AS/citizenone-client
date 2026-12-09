<template>
    <section class="bg-white border border-line rounded-xl shadow-sm p-5" data-testid="offer-seller">
        <div class="flex items-center gap-4">
            <img :src="sellerImage" :alt="offer.seller?.name || ''" @error="imageFailed = true"
                class="w-16 h-16 shrink-0 rounded-full object-cover ring-4 ring-[#f0faf9] border border-[#2dbab2]/40"
                data-testid="offer-seller-photo" />
            <div class="min-w-0">
                <p class="text-[17px] font-semibold text-ink leading-tight">{{ offer.seller?.name || 'CitizenOne' }}</p>
                <p class="text-[12px] text-ink-muted">{{ $t('offers.sellerRole') }}</p>
                <p class="text-[12px] mt-0.5 flex flex-col">
                    <a v-if="offer.seller?.phone" :href="`tel:${offer.seller.phone}`" class="text-secondary hover:underline truncate">
                        <Icon name="ph:phone" class="w-3.5 h-3.5 inline -mt-px" aria-hidden="true" /> {{ offer.seller.phone }}
                    </a>
                    <a v-if="offer.seller?.email" :href="`mailto:${offer.seller.email}`" class="text-secondary hover:underline truncate">
                        <Icon name="ph:envelope-simple" class="w-3.5 h-3.5 inline -mt-px" aria-hidden="true" /> {{ offer.seller.email }}
                    </a>
                </p>
            </div>
        </div>

        <figure v-if="offer.message" class="mt-4 rounded-lg bg-[#f0faf9] border-l-4 border-[#2dbab2] px-4 py-3" data-testid="offer-message">
            <blockquote class="text-[14px] leading-relaxed text-ink-body whitespace-pre-line">{{ offer.message }}</blockquote>
            <figcaption class="mt-2 text-[12px] font-semibold text-ink">— {{ firstName }}</figcaption>
        </figure>

        <button v-if="write" type="button" @click="emit('write')" data-testid="offer-write-to-seller"
            class="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2dbab2] bg-[#f0faf9] px-3 py-2 text-[12px] font-semibold text-primary hover:bg-[#2dbab2] hover:text-white transition-colors">
            <Icon name="ph:chat-circle-text" class="w-4 h-4" aria-hidden="true" />
            {{ $t('offers.writeToMe') }}
        </button>
    </section>
</template>

<script setup lang="ts">
/** Who the offer is from: the seller's face, how to reach them and their own words. */
import { avatarUrl } from '@/utils/avatar'

const props = withDefaults(defineProps<{ offer: any; write?: boolean }>(), { write: false })
const emit = defineEmits<{ (event: 'write'): void }>()

const imageFailed = ref(false)
const sellerImage = computed(() => !imageFailed.value && props.offer?.seller?.profile_image
    ? props.offer.seller.profile_image
    : avatarUrl(props.offer?.seller?.name || 'CitizenOne'))
const firstName = computed(() => String(props.offer?.seller?.name || 'CitizenOne').trim().split(/\s+/)[0])
</script>
