<template>
    <div>
        <LoadingSpinner :isActive="state.isPageLoading">
            <Alert v-if="state.inquiry" type="default" class="mb-4" data-testid="from-inquiry"
                :text="$t('superadmin.companies.form.fromInquiry', { name: state.inquiry.company_name || state.inquiry.name || state.inquiry.email })" />
            <ModulesSuperadminCompanyForm formType="create" :error="state.error" :initial="initial"
                @isPageLoading="(value: boolean) => state.isPageLoading = value" @submitForm="saveCompany" />
        </LoadingSpinner>
    </div>
</template>

<script setup lang="ts">
import { companyService } from '@/components/api/superadmin/CompanyService'
import { salesInquiryService } from '@/components/api/superadmin/SalesInquiryService'
import { useAlert } from '@/composables/alert'
import { useI18n } from 'vue-i18n'
import type { Error } from '@/types'

const { successAlert } = useAlert()
const { t } = useI18n()

const route = useRoute()

const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    inquiry: null as any,
})

/** From a sales inquiry: the company, its contact as administrator, invited by the offer mail. */
const initial = computed(() => {
    const inquiry = state.inquiry
    if (!inquiry) return undefined
    const [firstname, ...rest] = String(inquiry.name ?? '').trim().split(/\s+/)
    return {
        name: inquiry.company_name ?? '',
        firstname: firstname ?? '',
        lastname: rest.join(' '),
        email: inquiry.email ?? '',
        phone: inquiry.phone ?? '',
        invite_admin: true,
        send_welcome_email: false,
    }
})

onMounted(async () => {
    const uuid = route.query.inquiry
    if (typeof uuid !== 'string' || !uuid) return
    state.isPageLoading = true
    try {
        const response = await salesInquiryService.getInquiry(uuid)
        // An inquiry that already has its customer is not made into a second one.
        state.inquiry = response?.data?.company ? null : (response?.data ?? null)
    } catch (_) { }
    state.isPageLoading = false
})

async function saveCompany(formData: Record<string, any>) {
    state.error = {} as Error
    state.isPageLoading = true
    try {
        const params = {
            address: formData.address,
            cvr: formData.cvr,
            email: formData.email,
            facility_type_uuid: formData.facility_type_uuid || undefined,
            firstname: formData.firstname,
            industry_uuid: formData.industry_uuid,
            is_active: formData.is_active,
            lastname: formData.lastname,
            name: formData.name,
            password: formData.password,
            password_confirmation: formData.password_confirmation,
            phone: formData.phone,
            send_welcome_email: formData.send_welcome_email,
            website: formData.website,
            sales_inquiry_uuid: state.inquiry?.uuid,
        } as any
        const response = await companyService.saveCompany(params)
        if (response?.data) {
            successAlert(`${t('alert.success')}!`, `${t('superadmin.companies.form.alert.newCompanySuccessfullySaved')}.`)
            // From an inquiry: on to the company, where the offer is built.
            navigateTo(state.inquiry && response.data.uuid
                ? `/superadmin/companies/${response.data.uuid}/license-overview`
                : '/superadmin/companies')
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}
</script>
