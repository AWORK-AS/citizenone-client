<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ tt('citizens.newCitizen') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks">
                    <template #custom-link>
                        <div class="flex items-center">
                            <Icon name="heroicons:chevron-right" class="size-3 shrink-0 text-gray-400"
                                aria-hidden="true" />
                            <button @click="navigateTo('/citizens')"
                                class="ml-4 text-sm font-medium text-gray-500 hover:text-gray-700">
                                {{ customPagesStore.getCustomPagesName?.citizens }}
                            </button>
                        </div>
                    </template>
                </Breadcrumb>
            </template>

            <template #header>{{ tt('citizens.newCitizen') }}</template>

            <div>
                <NuxtLink class="flex items-center gap-x-2 mb-3 max-w-fit hover:cursor-pointer" to="/citizens">
                    <Icon name="ph:arrow-left" size="20" class="text-black" />
                    <span>{{ $t('back') }}</span>
                </NuxtLink>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <ModulesUserCitizenDetailsForm formType="create" :selectedCitizen="state.formCitizen"
                        :error="state.error" @isPageLoading="(value: boolean) => state.isPageLoading = value"
                        @submitForm="saveCitizen" />
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { citizenService } from '@/components/api/user/CitizenService'
import { useCustomPagesStore } from '@/store/custom-pages'
import { useI18n } from "vue-i18n"
import { useAlert } from '@/composables/alert'
import { useNumberFormatter } from '@/composables/numberFormatter'
import type { CitizenForm, Error } from '@/types'

const runtimeConfig = useRuntimeConfig()
const { tt } = useTerminology()
const customPagesStore = useCustomPagesStore() as any
const { successAlert } = useAlert()
const { t } = useI18n()
const language = useI18n()
const { parseLocaleNumber } = useNumberFormatter()
const breadcrumbLinks = [
    {
        name: 'citizens.newCitizen',
        translate: true,
        href: '/citizens/new',
    },
]

const state = reactive({
    error: {} as Error,
    formCitizen: {
        image: '',
        firstname: '',
        lastname: '',
        gender: '',
        email: '',
        social_security_number: '',
        case_number: '',
        birthday: '',
        phone: '',
        departments: [],
        rooms: [],
        street: '',
        foreign_city_uuid: '',
        region_uuid: '',
        municipality_uuid: '',
        city: '',
        post_code: '',
        latitude: '',
        longitude: '',
        origin: '',
        spoken_languages: [],
        primary_spoken_language: '',
        requires_interpreter: false,
        has_special_language: false,
        diagnoses: [],
        medication_allergies: [],
        addictions: [],
        date_admitted: '',
        date_discharged: '',
        is_discharge_reminded: false,
        section: '',
        pricing: '',
        pricing_start_date: '',
        primary_case_worker_uuid: '',
        secondary_case_worker_uuid: '',
        paying_municipality: '',
        assessment_municipality: '',
        responsible_municipality: '',
        ean_number: '',
        transportation: '',
        hourly_rate: '',
        allocated_daily_hours: '',
        allocated_weekly_hours: '',
        allocated_monthly_hours: '',
        note: '',
        note_attention: false,
        green: '',
        yellow: '',
        red: '',
        has_system_access: false,
        has_chat_access: false,
        has_patient_journal_access: false,
        has_duty_schedule_access: false,
        has_bullet_board_access: false,
        inquiryData: {
            conversation_summary: '',
            inquiry_date: '',
            inquirer_name: '',
            outcome: '',
            purpose: '',
        },
        stayData: {
            accommodation_end_date: '',
            accommodation_start_date: '',
            journal_number: '',
            contract_price: '',
            contract_hours: '',
            contract_hours_interval: 'weekly',
            primary_split_percentage: '',
            accompanying_children: [{
                name: '',
                gender: '',
                age: '',
                origin: '',
            }],
            residence_before_uuid: '',
            residence_after_uuid: '',
            discharge_reason: '',
            discharge_reason_uuid: null as string | null,
            consent_declarations: [],
            photo: false,
            parent_collaboration: false,
            student_collaboration: false,
            general_consent: false,
            personal_guardianship: false,
            financial_guardianship: false,
        },
        employmentData: {
            employment_case_type_uuid: '',
            employment_status_type_uuid: '',
            financial_support_basis: '',
            primary_consultant_uuid: '',
            secondary_consultant_uuid: '',
            referrer_name: '',
            referrer_phone: '',
            referrer_email: '',
            referrer_organization: '',
            referral_date: '',
            case_start_date: '',
            case_end_date: '',
            total_weeks: '',
            weeks_used: '',
            reporting_requirements: '',
            activation_deadline: '',
            referral_reason: '',
            internship_company: '',
        },
        dentalData: {
            is_member_of_sygeforsikring_danmark: false,
            danmark_group: '',
            sygesikring_group: '',
            is_foreign_patient: false,
            risk_profile: '',
            risk_profile_note: '',
            recall_channel: '',
            auto_reminder: true,
            patient_number: '',
            municipal_subsidy: '',
            last_checkup_date: '',
            checkup_interval_months: '',
        },
    } as CitizenForm,
    isPageLoading: false,
})

async function saveCitizen(citizenDetails: any) {
    state.error = {}
    state.isPageLoading = true
    try {
        let pricingStr = citizenDetails.pricing

        let params = new FormData()
        params.append('image', citizenDetails.image)
        params.append('firstname', citizenDetails.firstname)
        params.append('lastname', citizenDetails.lastname)
        params.append('gender', citizenDetails.gender)
        params.append('email', citizenDetails.email)
        params.append('social_security_number', citizenDetails.social_security_number)
        params.append('case_number', citizenDetails.case_number ?? '')
        // Sent even when empty: clearing the frequency is how a reporting
        // requirement is lifted, and the reminder goes with it.
        params.append('reporting_frequency', citizenDetails.reporting_frequency ?? '')
        params.append('reporting_starts_on', citizenDetails.reporting_starts_on ?? '')
        // Only meaningful with a frequency; cleared with it.
        params.append('report_draft_days_before', citizenDetails.reporting_frequency ? (citizenDetails.report_draft_days_before ?? '') : '')
        params.append('birthday', citizenDetails.birthday)
        params.append('phone', citizenDetails.phone)
        params.append('departments_uuid', JSON.stringify(citizenDetails.departments))
        if (citizenDetails.rooms) {
            params.append('room_uuid', JSON.stringify(citizenDetails.rooms))
        }
        params.append('street', citizenDetails.street)
        params.append('region_uuid', citizenDetails.region)
        params.append('municipality_uuid', citizenDetails.municipality)
        params.append('city', citizenDetails.city)
        params.append('post_code', citizenDetails.post_code)
        if (citizenDetails.latitude && citizenDetails.longitude) {
            params.append('latitude', citizenDetails.latitude)
            params.append('longitude', citizenDetails.longitude)
        }
        if (citizenDetails.is_foreign_city) {
            params.append('foreign_city_uuid', citizenDetails.foreign_city)
        } else {
            params.append('origin_uuid', citizenDetails.origin)
        }
        params.append('spoken_languages_uuid', JSON.stringify(citizenDetails.spoken_languages ?? []))
        params.append('primary_spoken_language_uuid', citizenDetails.primary_spoken_language ?? '')
        params.append('requires_interpreter', citizenDetails.requires_interpreter ? 'true' : 'false')
        params.append('has_special_language', citizenDetails.has_special_language ? 'true' : 'false')
        params.append('diagnoses_uuid', JSON.stringify(citizenDetails.diagnoses))
        params.append('medication_allergies_uuid', JSON.stringify(citizenDetails.medication_allergies))
        params.append('addictions_uuid', JSON.stringify(citizenDetails.addictions))
        params.append('date_admitted', citizenDetails.date_admitted != 'Invalid date' ? citizenDetails.date_admitted : '')
        params.append('date_discharged', citizenDetails.date_discharged != 'Invalid date' ? citizenDetails.date_discharged : '')
        params.append('is_discharge_reminded', citizenDetails.is_discharge_reminded)
        params.append('section', citizenDetails.section)

        if (citizenDetails.pricing) {
            const normalizedPricing = parseLocaleNumber(language.locale.value, pricingStr) as any
            params.append('pricing', normalizedPricing)
        }

        params.append('pricing_start_date', citizenDetails.pricing_start_date)
        params.append('primary_case_worker_uuid', citizenDetails.primary_case_worker_uuid)
        params.append('secondary_case_worker_uuid', citizenDetails.secondary_case_worker_uuid)
        params.append('paying_municipality', citizenDetails.paying_municipality)
        params.append('assessment_municipality', citizenDetails.assessment_municipality)
        params.append('responsible_municipality', citizenDetails.responsible_municipality)
        params.append('ean_number', citizenDetails.ean_number)
        params.append('transportation', citizenDetails.transportation)
        params.append('hourly_rate', citizenDetails.hourly_rate ? parseLocaleNumber(language.locale.value, citizenDetails.hourly_rate) : citizenDetails.hourly_rate)
        params.append('allocated_daily_hours', citizenDetails.allocated_daily_hours)
        params.append('allocated_weekly_hours', citizenDetails.allocated_weekly_hours)
        params.append('allocated_monthly_hours', citizenDetails.allocated_monthly_hours)
        params.append('note', citizenDetails.note)
        params.append('note_attention', citizenDetails.note_attention ? 'true' : 'false')
        params.append('green', citizenDetails.green)
        params.append('yellow', citizenDetails.yellow)
        params.append('red', citizenDetails.red)
        params.append('conversation_summary', citizenDetails.inquiryData.conversation_summary)
        params.append('inquiry_date', citizenDetails.inquiryData.inquiry_date)
        params.append('inquirer_name', citizenDetails.inquiryData.inquirer_name)
        params.append('outcome', citizenDetails.inquiryData.outcome)
        params.append('purpose', citizenDetails.inquiryData.purpose)
        params.append('end_date', citizenDetails.stayData.accommodation_end_date)
        params.append('start_date', citizenDetails.stayData.accommodation_start_date)
        params.append('journal_number', citizenDetails.stayData.journal_number)
        params.append('contract_price', citizenDetails.stayData.contract_price ? parseLocaleNumber(language.locale.value, citizenDetails.stayData.contract_price) : citizenDetails.stayData.contract_price)
        params.append('contract_hours', citizenDetails.stayData.contract_hours ?? '')
        params.append('contract_hours_interval', citizenDetails.stayData.contract_hours_interval ?? '')
        params.append('primary_split_percentage', citizenDetails.stayData.primary_split_percentage)
        params.append('accompanying_children', JSON.stringify(citizenDetails.stayData.accompanying_children))
        if (citizenDetails.stayData.residence_before_uuid) {
            params.append('residence_before_uuid', citizenDetails.stayData.residence_before_uuid)
        }
        if (citizenDetails.stayData.residence_after_uuid) {
            params.append('residence_after_uuid', citizenDetails.stayData.residence_after_uuid)
        }
        params.append('discharge_reason', citizenDetails.stayData.discharge_reason)
        params.append('discharge_reason_uuid', citizenDetails.stayData.discharge_reason_uuid ?? '')
        params.append('consent_declarations', JSON.stringify(citizenDetails.stayData.consent_declarations))
        params.append('photo', citizenDetails.stayData.photo)
        params.append('parent_collaboration', citizenDetails.stayData.parent_collaboration)
        params.append('student_collaboration', citizenDetails.stayData.student_collaboration)
        params.append('general_consent', citizenDetails.stayData.general_consent)
        params.append('personal_guardianship', citizenDetails.stayData.personal_guardianship)
        params.append('financial_guardianship', citizenDetails.stayData.financial_guardianship)
        if (citizenDetails.employmentData) {
            params.append('employment_case_type_uuid', citizenDetails.employmentData.employment_case_type_uuid)
            params.append('employment_status_type_uuid', citizenDetails.employmentData.employment_status_type_uuid)
            params.append('financial_support_basis', citizenDetails.employmentData.financial_support_basis)
            params.append('primary_consultant_uuid', citizenDetails.employmentData.primary_consultant_uuid)
            params.append('secondary_consultant_uuid', citizenDetails.employmentData.secondary_consultant_uuid)
            params.append('referrer_name', citizenDetails.employmentData.referrer_name)
            params.append('referrer_phone', citizenDetails.employmentData.referrer_phone)
            params.append('referrer_email', citizenDetails.employmentData.referrer_email)
            params.append('referrer_organization', citizenDetails.employmentData.referrer_organization)
            params.append('referral_date', citizenDetails.employmentData.referral_date != 'Invalid date' ? citizenDetails.employmentData.referral_date : '')
            params.append('case_start_date', citizenDetails.employmentData.case_start_date != 'Invalid date' ? citizenDetails.employmentData.case_start_date : '')
            params.append('case_end_date', citizenDetails.employmentData.case_end_date != 'Invalid date' ? citizenDetails.employmentData.case_end_date : '')
            params.append('total_weeks', citizenDetails.employmentData.total_weeks)
            params.append('weeks_used', citizenDetails.employmentData.weeks_used)
            params.append('reporting_requirements', citizenDetails.employmentData.reporting_requirements)
            params.append('activation_deadline', citizenDetails.employmentData.activation_deadline != 'Invalid date' ? citizenDetails.employmentData.activation_deadline : '')
            params.append('referral_reason', citizenDetails.employmentData.referral_reason)
            params.append('internship_company', citizenDetails.employmentData.internship_company)
        }
        if (citizenDetails.dentalData) {
            params.append('is_member_of_sygeforsikring_danmark', citizenDetails.dentalData.is_member_of_sygeforsikring_danmark)
            params.append('sygesikring_group', citizenDetails.dentalData.sygesikring_group)
            params.append('patient_number', citizenDetails.dentalData.patient_number)
            params.append('municipal_subsidy', citizenDetails.dentalData.municipal_subsidy)
            params.append('last_checkup_date', citizenDetails.dentalData.last_checkup_date != 'Invalid date' ? citizenDetails.dentalData.last_checkup_date : '')
            params.append('checkup_interval_months', citizenDetails.dentalData.checkup_interval_months)
            params.append('danmark_group', citizenDetails.dentalData.danmark_group)
            params.append('is_foreign_patient', citizenDetails.dentalData.is_foreign_patient)
            params.append('risk_profile', citizenDetails.dentalData.risk_profile)
            params.append('risk_profile_note', citizenDetails.dentalData.risk_profile_note)
            params.append('recall_channel', citizenDetails.dentalData.recall_channel)
            params.append('auto_reminder', citizenDetails.dentalData.auto_reminder)
        }
        const response = await citizenService.saveCitizen(params)
        if (response.data) {
            successAlert(`${t('alert.success')}!`, `${t('citizens.form.alert.successfullyAdded')}.`)
            navigateTo('/citizens')
        }
    } catch (error: any) {
        state.error = error
        // The free account's citizen limit: the backend sends a stable code, the message is translated.
        if (error?.code === 'free_account_citizen_limit') {
            navigateTo(`/subscription?error=${encodeURIComponent(error?.message ?? '')}`)
        }
    }
    state.isPageLoading = false
}
</script>