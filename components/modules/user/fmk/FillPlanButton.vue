<script setup lang="ts">
/** For a medicine taken over from FMK: it can not be given until its dosage plan is filled in. */
</script>

<template>
    <button type="button"
        class="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#fed7aa] bg-[#fff7ed] px-3 py-1.5 text-xs font-semibold text-[#c2410c] transition-colors hover:border-[#c2410c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2dbab2]">
        <Icon name="ph:pencil-simple-line" class="size-4" aria-hidden="true" />
        {{ $t('fmk.compare.fillDosage') }}
    </button>
</template>
