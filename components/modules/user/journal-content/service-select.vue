<template>
    <!-- Which service from the price list a dental text puts on the price estimate.
         Only for someone who can see the price list; for others the text keeps what it has. -->
    <div v-if="options.length > 0" class="space-y-1">
        <FormLabel for="text_service" :label="$t('journalContents.priceEstimate.service')" />
        <select id="text_service" data-testid="text-service" :value="props.modelValue ?? ''"
            class="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-[#174560]"
            @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value || null)">
            <option value="">{{ $t('journalContents.priceEstimate.none') }}</option>
            <option v-for="service in options" :key="service.uuid" :value="service.uuid">
                {{ service.code ? `${service.code} - ${service.name}` : service.name }}
            </option>
        </select>
        <p class="text-xs text-gray-500">{{ $t('journalContents.priceEstimate.serviceHelp') }}</p>
        <FormError :error="props.error" />
    </div>
</template>

<script setup lang="ts">
import { citizenInvoiceService } from '@/components/api/user/CitizenInvoiceService'
import { useUserStore } from '@/store/user'

const props = defineProps<{ modelValue?: string | null; error?: string }>()
const emit = defineEmits<{ (event: 'update:modelValue', value: string | null): void }>()

const userStore = useUserStore() as any
const usesPriceEstimates = usePriceEstimates()
const services = ref<any[]>([])

// One that left the price list stays in sight while the text still points at it.
const options = computed(() => services.value.filter((service) => service.is_active !== false || service.uuid === props.modelValue))

onMounted(async () => {
    if (!usesPriceEstimates.value || !userStore.getUser?.has_invoice_app) return
    try {
        services.value = (await citizenInvoiceService.getServices())?.data ?? []
    } catch {
        services.value = []
    }
})
</script>
