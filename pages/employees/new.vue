<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('employees.newEmployee') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>{{ $t('employees.newEmployee') }}</template>

            <div>
                <NuxtLink class="flex items-center gap-x-2 mb-3 max-w-fit hover:cursor-pointer" to="/employees">
                    <Icon name="ph:arrow-left" size="20" class="text-black" />
                    <span>{{ $t('back') }}</span>
                </NuxtLink>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <ModulesUserEmployeeForm formType="create" :selectedEmployee="state.formEmployee"
                        :error="state.error" @isPageLoading="(value: boolean) => state.isPageLoading = value"
                        @submitForm="saveEmployee" />
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { isNoUserLicense } from '@/utils/licenseError'
import { employeeService } from '@/components/api/user/EmployeeService'
import { salaryIdDuplicateMessage } from '@/utils/salaryIdDuplicate'
import { useI18n } from "vue-i18n"
import { useAlert } from '@/composables/alert'
import type { EmployeeForm, Error } from '@/types'

const runtimeConfig = useRuntimeConfig()
const { successAlert } = useAlert()
const { t } = useI18n()
const breadcrumbLinks = [
    {
        name: 'employees.employees',
        translate: true,
        href: '/employees',
    },
    {
        name: 'employees.newEmployee',
        translate: true,
        href: '/employees/new',
    },
]

const state = reactive({
    error: {} as Error,
    formEmployee: {
        profile_image: '',
        firstname: '',
        lastname: '',
        email: '',
        password: '',
        phone: '',
        birthday: '',
        note: '',
        union_membership: '',
        seniority_date: '',
        departments: [],
        roles: [],
        street: '',
        region_uuid: '',
        municipality_uuid: '',
        city: '',
        post_code: '',
        permissions: [],
        show_working_hours: false,
        show_compensatory_hours: false,
        do_not_count_sick_leave: false,
        media_risks: [],
        pages: [],
        spoken_languages: [],
        primary_spoken_language: '',
        employment: {
            salary_id: '',
            employment_date: '',
            termination_date: '',
            job_titles_uuid: [],
            working_hours: '',
            employment_status: '',
            annual_norm_hours: '',
            annual_norm_hours_disabled: false,
            vacation_days: '',
            hourly_rate: '',
        },
        emergencyInfo: {
            emergency_contacts: [],
            trustees: [],
        },
    } as EmployeeForm,
    isPageLoading: false,
})

async function saveEmployee(employeeDetails: any) {
    state.error = {}
    state.isPageLoading = true
    try {
        let params = new FormData()
        params.append('profile_image', employeeDetails.profile_image)
        params.append('firstname', employeeDetails.firstname)
        params.append('lastname', employeeDetails.lastname)
        params.append('email', employeeDetails.email)
        params.append('phone', employeeDetails.phone)
        params.append('birthday', employeeDetails.birthday)
        params.append('note', employeeDetails.note ?? '')
        params.append('union_membership', employeeDetails.union_membership ?? '')
        params.append('seniority_date', employeeDetails.seniority_date)
        params.append('departments_uuid', JSON.stringify(employeeDetails.departments))
        employeeDetails.roles.forEach((role: string) => params.append('roles[]', role))
        params.append('permission', JSON.stringify(employeeDetails.permissions))
        params.append('show_working_hours', employeeDetails.show_working_hours)
        params.append('show_compensatory_hours', employeeDetails.show_compensatory_hours)
        params.append('do_not_count_sick_leave', employeeDetails.do_not_count_sick_leave)
        params.append('mediarisk_uuid', JSON.stringify(employeeDetails.media_risks))
        params.append('street', employeeDetails.street)
        params.append('region_uuid', employeeDetails.region_uuid)
        params.append('municipality_uuid', employeeDetails.municipality_uuid)
        params.append('city', employeeDetails.city)
        params.append('post_code', employeeDetails.post_code)
        params.append('salary_id', employeeDetails.employment.salary_id)
        if (employeeDetails.salary_id_confirmed) params.append('salary_id_confirmed', '1')
        params.append('employment_date', employeeDetails.employment.employment_date)
        params.append('termination_date', employeeDetails.employment.termination_date)
        params.append('job_titles_uuid', JSON.stringify(employeeDetails.employment.job_titles_uuid ?? []))
        params.append('spoken_languages_uuid', JSON.stringify(employeeDetails.spoken_languages ?? []))
        params.append('primary_spoken_language_uuid', employeeDetails.primary_spoken_language ?? '')
        params.append('job_specialties_uuid', JSON.stringify(employeeDetails.employment.job_specialties))
        params.append('working_hours', employeeDetails.employment.working_hours)
        params.append('employment_status', employeeDetails.employment.employment_status)
        params.append('annual_norm_hours', String(employeeDetails.employment.annual_norm_hours ?? '').replace(',', '.'))
        params.append('annual_norm_hours_disabled', employeeDetails.employment.annual_norm_hours_disabled ? '1' : '0')
        params.append('vacation_days', employeeDetails.employment.vacation_days)
        params.append('hourly_rate', String(employeeDetails.employment.hourly_rate ?? '').replace(',', '.'))
        params.append('emergency_contacts', JSON.stringify(employeeDetails.emergencyInfo.emergency_contacts))
        params.append('trustees', JSON.stringify(employeeDetails.emergencyInfo.trustees))
        const response = await employeeService.saveEmployee(params)
        if (response.data) {
            successAlert(`${t('alert.success')}!`, `${t('employees.form.alert.newEmployeeSuccessfullySaved')}.`)
            navigateTo('/employees')
        }
    } catch (error: any) {
        const duplicate = salaryIdDuplicateMessage(error)
        if (duplicate) {
            state.isPageLoading = false
            if (window.confirm(duplicate)) {
                return saveEmployee({ ...employeeDetails, salary_id_confirmed: true })
            }
            return
        }
        state.error = error
        // All user licenses are taken: straight to where more are bought, with a
        // message that says so instead of the bare error.
        if (isNoUserLicense(error)) {
            navigateTo(`/subscription?error=${encodeURIComponent(t('subscription.noUserLicense'))}`)
        }
    }
    state.isPageLoading = false
}
</script>