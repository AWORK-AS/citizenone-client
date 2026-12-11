<template>
    <!-- "Tilknyttet indsats": the mail is tagged to these interventions (Memox 18/11).
         A span, not a link: it sits inside the row's button, where an <a> is not allowed. -->
    <!-- In the reading pane it is the answer to "is this mail on the citizen's file yet?", so it gets room. -->
    <div v-if="props.links.length > 0 && props.variant === 'pane'"
        class="flex flex-wrap items-center gap-2 rounded-xl border border-primary-100 bg-primary-25 px-3 py-2">
        <Icon name="ph:user-circle-check" class="size-5 shrink-0 text-primary" aria-hidden="true" />
        <span class="text-[13px] text-slate-600">{{ $t('mail.linkedCitizen.label') }}</span>
        <NuxtLink v-for="link in props.links" :key="link.citizen_uuid" :to="`/citizens/${link.citizen_uuid}/emails`"
            :title="$t('mail.linkedCitizen.open')"
            class="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[13px] font-semibold text-primary ring-1 ring-primary-100 hover:ring-primary-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
            {{ link.citizen_name }}<span v-if="link.case_number" class="font-normal text-slate-500">{{ link.case_number }}</span>
            <Icon name="ph:arrow-up-right" class="size-3.5" aria-hidden="true" />
        </NuxtLink>
    </div>
    <div v-else-if="props.links.length > 0" class="mt-1 flex flex-wrap gap-1">
        <span v-for="link in props.links" :key="link.citizen_uuid" role="link" tabindex="0"
            :title="$t('mail.linkedCitizen.open')"
            class="inline-flex max-w-full items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/20 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            @click.stop="open(link)" @keydown.enter.stop.prevent="open(link)">
            <Icon name="ph:link-simple" class="size-3 shrink-0" aria-hidden="true" />
            <span class="truncate">
                {{ $t('mail.linkedCitizen.label') }}: {{ link.citizen_name }}<template v-if="link.case_number"> ({{ link.case_number }})</template>
            </span>
        </span>
    </div>
</template>

<script setup lang="ts">
import type { PropType } from 'vue'
import type { LinkedCitizen } from '@/composables/useLinkedCitizens'

const props = defineProps({
    links: {
        type: Array as PropType<LinkedCitizen[]>,
        default: () => [],
    },
    variant: {
        type: String as PropType<'row' | 'pane'>,
        default: 'row',
    },
})

function open(link: LinkedCitizen) {
    navigateTo(`/citizens/${link.citizen_uuid}/emails`)
}
</script>
