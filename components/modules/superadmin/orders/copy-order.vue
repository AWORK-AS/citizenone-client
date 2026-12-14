<template>
    <Modal size="sm" :show="show" :title="$t('superadmin.companyOrders.copy.title')" @close="$emit('close')">
        <template #modal-body>
            <div class="space-y-4 text-[13px]" data-testid="order-copy">
                <p class="text-ink-muted">{{ $t('superadmin.companyOrders.copy.intro') }}</p>

                <fieldset class="space-y-2">
                    <legend class="sr-only">{{ $t('superadmin.companyOrders.copy.who') }}</legend>
                    <label class="flex items-center gap-2">
                        <input v-model="state.target" type="radio" value="same" class="text-accent focus:ring-accent" data-testid="order-copy-same" />
                        {{ $t('superadmin.companyOrders.copy.same', { company: order?.company?.name || '' }) }}
                    </label>
                    <label class="flex items-center gap-2">
                        <input v-model="state.target" type="radio" value="other" class="text-accent focus:ring-accent" data-testid="order-copy-other" />
                        {{ $t('superadmin.companyOrders.copy.other') }}
                    </label>
                </fieldset>

                <div v-if="state.target === 'other'" class="space-y-2">
                    <FormLabel for="order_copy_search" :label="$t('superadmin.offersPage.create.label')" />
                    <input id="order_copy_search" v-model="state.search" @input="search" type="search" autocomplete="off"
                        :placeholder="$t('superadmin.offersPage.create.placeholder')" data-testid="order-copy-search"
                        class="w-full text-sm border border-line rounded-lg px-3 py-2 bg-white text-ink outline-none focus:border-accent" />
                    <ul v-if="state.results.length" class="divide-y divide-line border border-line rounded-lg max-h-56 overflow-y-auto">
                        <li v-for="company in state.results" :key="company.uuid">
                            <button type="button" @click="state.company = company"
                                class="w-full flex items-center justify-between gap-3 px-3 py-2 text-left hover:bg-surface-canvas"
                                :class="state.company?.uuid === company.uuid && 'bg-[#f0faf9]'" data-testid="order-copy-result">
                                <span class="font-medium text-ink">{{ company.name }}</span>
                                <Icon v-if="state.company?.uuid === company.uuid" name="ph:check" class="h-4 w-4 text-accent" aria-hidden="true" />
                            </button>
                        </li>
                    </ul>
                </div>

                <p class="text-[12px] text-ink-muted">{{ $t('superadmin.companyOrders.copy.note') }}</p>

                <div class="flex justify-end gap-2 pb-2">
                    <FormButton buttonStyle="link" @click="$emit('close')">{{ $t('superadmin.companyOrders.copy.cancel') }}</FormButton>
                    <FormButton buttonStyle="primary" :disabled="!ready || state.busy" @click="copy" data-testid="order-copy-confirm">
                        <Icon name="ph:copy" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('superadmin.companyOrders.copy.confirm') }}
                    </FormButton>
                </div>
            </div>
        </template>
    </Modal>
</template>

<script setup lang="ts">
/**
 * "Kopiér tilbud": a new draft with this order's lines and discounts, for the
 * same customer or another, opened at once. What can no longer be sold is
 * left out, and said so.
 */
import { useI18n } from 'vue-i18n'
import { companyOrderService } from '@/components/api/superadmin/CompanyOrderService'
import { companyService } from '@/components/api/superadmin/CompanyService'
import { responseRows } from '@/composables/dataTable'
import { apiSearchParam } from '@/composables/listQuery'

const props = defineProps<{ show: boolean; order: any }>()
defineEmits<{ close: [] }>()

const { t } = useI18n()
const { successAlert, errorAlert } = useAlert()

const state = reactive({
    target: 'same' as 'same' | 'other',
    search: '',
    results: [] as any[],
    company: null as any,
    busy: false,
})

const ready = computed(() => state.target === 'same' || !!state.company)

watch(() => props.show, (open) => {
    if (!open) return
    Object.assign(state, { target: 'same', search: '', results: [], company: null, busy: false })
})

let timer: ReturnType<typeof setTimeout> | undefined
function search() {
    clearTimeout(timer)
    const term = state.search.trim()
    state.company = null
    if (term.length < 2) {
        state.results = []
        return
    }
    timer = setTimeout(async () => {
        try {
            const response = await companyService.getCompanies({ page: 1, search: apiSearchParam(term) })
            if (state.search.trim() === term) state.results = responseRows(response).slice(0, 8)
        } catch (error: any) {
            errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companyOrders.loadFailed'))
        }
    }, 250)
}

async function copy() {
    if (!ready.value || state.busy) return
    state.busy = true
    try {
        const response = await companyOrderService.copy(props.order.uuid, state.target === 'other' ? state.company.uuid : null)
        const copy = response?.data
        const skipped: string[] = copy?.skipped ?? []
        successAlert(`${t('alert.success')}!`, skipped.length
            ? t('superadmin.companyOrders.copy.doneSkipped', { products: skipped.join(', ') })
            : t('superadmin.companyOrders.copy.done'))
        await navigateTo(`/superadmin/companies/${copy?.company?.uuid}/orders/${copy?.uuid}`)
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.companyOrders.saveFailed'))
    }
    state.busy = false
}
</script>
