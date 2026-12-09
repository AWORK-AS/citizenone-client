<template>
    <NuxtLink v-if="open.length" :to="open.length === 1 ? `/offers/${open[0].uuid}` : '/offers'" data-testid="offer-banner"
        class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent bg-accent-soft px-5 py-4 hover:shadow-sm">
        <span class="flex items-center gap-3">
            <Icon name="ph:paper-plane-tilt" class="h-6 w-6 text-secondary flex-shrink-0" aria-hidden="true" />
            <span>
                <span class="block text-[14px] font-semibold text-ink">
                    {{ open.length === 1
                        ? $t('offers.banner.one', { seller: open[0].seller?.name || 'CitizenOne' })
                        : $t('offers.banner.many', { count: open.length }) }}
                </span>
                <span class="block text-[12px] text-ink-body">{{ $t('offers.banner.cta') }}</span>
            </span>
        </span>
        <span class="inline-flex items-center gap-1 text-[13px] font-semibold text-secondary">
            {{ $t('offers.banner.open') }}
            <Icon name="ph:arrow-right" class="h-4 w-4" aria-hidden="true" />
        </span>
    </NuxtLink>
</template>

<script setup lang="ts">
/**
 * "Laurits har sammensat et tilbud til jer. Gennemgå det, når det passer jer": open offers from
 * CitizenOne sales, on the overview for Admins. Quiet when there are none or
 * the user is not an Admin (the API would refuse anyway).
 */
import { customerOfferService } from '@/components/api/user/CustomerOfferService'
import { usePermissions } from '@/composables/usePermissions'

const { isAtLeast } = usePermissions()
const offers = ref<any[]>([])

const open = computed(() => offers.value.filter(offer => offer.status === 'sent'))

let loaded = false

// On a cold load the user arrives after this mounts, so wait for the role.
watch(() => isAtLeast('Admin'), async (admin) => {
    if (!admin || loaded) return
    loaded = true
    try {
        const response = await customerOfferService.list()
        offers.value = response?.data ?? []
    } catch {
        // A banner is a hint; the offer is still in the bell and the mail.
    }
}, { immediate: true })
</script>
