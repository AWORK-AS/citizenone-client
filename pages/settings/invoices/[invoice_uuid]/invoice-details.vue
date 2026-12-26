<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>
                    {{ $t('invoiceDetails.invoiceDetails') }} - {{ runtimeConfig?.public?.appName }}
                </Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>{{ $t('invoiceDetails.invoiceDetails') }}</template>

            <div class="mt-10">
                <LoadingSpinner :isActive="state.isPageLoading">
                    <NuxtLink class="flex items-center gap-x-2 mb-3 max-w-fit hover:cursor-pointer"
                        to="/settings/invoices">
                        <Icon name="ph:arrow-left" size="20" class="text-black" />
                        <span>{{ $t('back') }}</span>
                    </NuxtLink>
                    <div class="flex items-center gap-x-2 justify-end">
                        <FormButton buttonStyle="action" @click="downloadInvoiceDetails">
                            <Icon name="ph:download" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('invoiceDetails.download') }}
                        </FormButton>
                    </div>
                    <div class="grid grid-cols-1 gap-1 md:grid-cols-2">
                        <div>
                            <p>
                                {{ $t('invoiceDetails.invoiceNumber') }}:
                                {{ state.invoice?.data?.invoice_number }}
                            </p>
                            <p>
                                {{ $t('invoiceDetails.date') }}:
                                {{ formatDateToReadable(state.invoice?.data?.created_at) }}
                            </p>
                        </div>
                        <div>
                            <div>
                                {{ $t('invoiceDetails.billTo') }}:
                                <p class="text-lg">
                                    {{ state.invoice?.data?.user?.company?.name }}
                                </p>
                                <p class="text-sm">
                                    {{ state.invoice?.data?.user?.firstname }}
                                    {{ state.invoice?.data?.user?.lastname }}
                                </p>
                                <p class="text-sm">
                                    {{ state.invoice?.data?.user?.email }}
                                </p>
                            </div>
                        </div>
                    </div>
                    <div class="mt-5 space-y-5">
                        <Alert type="danger" :text="state?.error?.message"
                            v-if="state.error?.message && state.error.message.length > 0" />
                        <div class="table-responsive">
                            <Table :columnHeaders="state.columnHeaders" :data="state.invoice"
                                :isLoading="state.isPageLoading">
                                <template #body
                                    v-if="!(state.isPageLoading || (state.invoice?.data?.invoice_details?.length === 0))">
                                    <tr v-for="(data, index) in state.invoice?.data?.invoice_details" :key="index">
                                        <td width="20%">
                                            <div>
                                                {{ data?.deal?.name }}
                                                {{ data?.other }}
                                            </div>
                                        </td>
                                        <td width="20%">
                                            <div>
                                                <template v-if="data?.discount_percent > 0 && data?.list_price != null">
                                                    <span class="block text-xs text-gray-500 line-through">{{ formatAmount(data.list_price) }}</span>
                                                    <span class="block text-xs text-gray-500">
                                                        {{ $t('invoiceDetails.discount', { percent: String(Math.round(data.discount_percent * 100) / 100).replace('.', ',') }) }}
                                                    </span>
                                                </template>
                                                {{ formatAmount(data?.price ?? 0) }}
                                            </div>
                                        </td>
                                        <td width="20%">
                                            <div>
                                                {{ data?.quantity }}
                                            </div>
                                        </td>
                                        <td width="20%">
                                            <div>
                                                {{ formatAmount(data?.tax_amount ?? 0) }}
                                            </div>
                                        </td>
                                        <td width="20%">
                                            <div>
                                                {{ formatAmount(data?.total ?? 0) }}
                                            </div>
                                        </td>
                                    </tr>
                                </template>
                            </Table>
                        </div>
                    </div>
                    <ModulesSuperadminAgreementInvoiceTotals :invoice="state.invoice?.data" />
                    <ModulesSuperadminAgreementInvoicePaymentNotice :invoice="state.invoice?.data"
                        paidViaMethodKey="invoiceDetails.thisInvoiceHasAlreadyBeenPaid" />
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { invoiceService } from '@/components/api/user/InvoiceService'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'
import { saveAs } from 'file-saver'
import { useAmountFormatter } from '@/composables/amountFormatter'

const runtimeConfig = useRuntimeConfig()
const { formatAmount } = useAmountFormatter()
const { formatDateToReadable } = useDatetimeFormatter()
const router = useRouter()
const invoiceUuid = router?.currentRoute?.value?.params?.invoice_uuid
const language = useI18n()
const breadcrumbLinks = [
    {
        name: 'invoices.invoices',
        translate: true,
        href: '/settings/invoices',
    },
    {
        name: 'invoiceDetails.invoiceDetails',
        translate: true,
        href: `/settings/invoices/${invoiceUuid}`,
    },
]

const state = reactive({
    columnHeaders: [
        { name: 'invoiceDetails.table.description', isTranslateName: true, },
        { name: 'invoiceDetails.table.price', isTranslateName: true, },
        { name: 'invoiceDetails.table.quantity', isTranslateName: true, },
        { name: 'invoiceDetails.table.tax', isTranslateName: true, },
        { name: 'invoiceDetails.table.amount', isTranslateName: true, },
    ],
    error: {} as Error,
    invoice: [] as any,
    isPageLoading: false,
})

onMounted(() => {
    fetchInvoice()
})

watch(() => language.locale.value, (language: any) => {
    if (language) {
        fetchInvoice()
    }
})

async function fetchInvoice() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await invoiceService.getInvoiceDetails(invoiceUuid)
        if (response) {
            state.invoice = response
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function downloadInvoiceDetails() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await invoiceService.downloadInvoiceDetails(invoiceUuid)
        if (response) {
            if (response) {
                saveAs(response, state?.invoice?.data?.invoice_number ?? invoiceUuid.toString())
            }
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}
</script>