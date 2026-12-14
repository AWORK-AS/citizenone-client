<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('roles.editRole') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>{{ $t('roles.editRole') }}</template>

            <NuxtLink class="flex items-center gap-x-2 mb-3 max-w-fit hover:cursor-pointer" to="/settings/roles">
                <Icon name="ph:arrow-left" size="20" class="text-black" />
                <span>{{ $t('back') }}</span>
            </NuxtLink>
            <LoadingSpinner :isActive="state.isPageLoading">
                <ModulesUserRoleForm formType="update" :selectedRole="state.formRole" :error="state.error"
                    @isPageLoading="(value: boolean) => state.isPageLoading = value" @submitForm="updateRole" />
            </LoadingSpinner>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { roleService } from '@/components/api/user/RoleService'
import { useAlert } from '@/composables/alert'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'

const runtimeConfig = useRuntimeConfig()
const { successAlert } = useAlert()
const { t } = useI18n()
const router = useRouter()
const roleId = router?.currentRoute?.value?.params?.id
const breadcrumbLinks = [
    {
        name: 'roles.roles',
        translate: true,
        href: '/settings/roles',
    },
    {
        name: 'roles.editRole',
        translate: true,
        href: `/settings/roles/${roleId}/edit`,
    },
]

const state = reactive({
    error: {} as Error,
    formRole: {
        name: '',
        predefined: false,
        permissions: [] as any,
        pages: [] as any,
        is_name_editable: false,
        level: 20,
    },
    isPageLoading: false,
})

onMounted(() => {
    fetchRole()
})

async function fetchRole() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await roleService.getRole(roleId)
        if (response) {
            state.formRole = {
                name: response?.data?.name ?? '',
                predefined: response?.data?.predefined ?? false,
                is_name_editable: response?.data?.is_name_editable ?? false,
                permissions: [],
                pages: response?.data?.pages ?? [],
                employee_groups: response?.data?.employee_groups ?? [],
                level: String(response?.data?.level ?? 20),
                hide_internal_journals: response?.data?.hide_internal_journals ?? false,
                sees_hr_data: response?.data?.sees_hr_data ?? false,
                hr_data_for: response?.data?.hr_data_for ?? null,
                certificate_reminder_for: response?.data?.certificate_reminder_for ?? null,
                counts_as_consultant: response?.data?.counts_as_consultant ?? false,
                only_assigned_citizens: response?.data?.only_assigned_citizens ?? false,
                only_own_intervention_events: response?.data?.only_own_intervention_events ?? false,
                only_own_care_hours: response?.data?.only_own_care_hours ?? false,
                only_own_calendar: response?.data?.only_own_calendar ?? false,
                only_shared_citizen_shifts: response?.data?.only_shared_citizen_shifts ?? false,
                plan_notifications: response?.data?.plan_notifications ?? 'all',
                care_hours_view_only: response?.data?.care_hours_view_only ?? false,
                sees_employee_note: response?.data?.sees_employee_note ?? false,
                sees_pay_bank: response?.data?.sees_pay_bank ?? false,
                contact_address_titles: response?.data?.contact_address_titles ?? null,
                contact_phone_titles: response?.data?.contact_phone_titles ?? null,
                contact_email_titles: response?.data?.contact_email_titles ?? null,
            }
            response?.data?.permissions.forEach((permission: any) => {
                state.formRole.permissions.push(permission?.uuid)
            })
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function updateRole(roleDetails: any) {
    state.error = {}
    state.isPageLoading = true
    try {
        const params = {
            name: roleDetails.name,
            level: roleDetails.level,
            hide_internal_journals: roleDetails.hide_internal_journals ?? false,
            sees_hr_data: roleDetails.sees_hr_data ?? false,
            hr_data_for: roleDetails.hr_data_for ?? null,
            certificate_reminder_for: roleDetails.certificate_reminder_for ?? null,
            counts_as_consultant: roleDetails.counts_as_consultant ?? false,
            only_assigned_citizens: roleDetails.only_assigned_citizens ?? false,
            only_own_intervention_events: roleDetails.only_own_intervention_events ?? false,
            only_own_care_hours: roleDetails.only_own_care_hours ?? false,
            only_own_calendar: roleDetails.only_own_calendar ?? false,
            only_shared_citizen_shifts: roleDetails.only_shared_citizen_shifts ?? false,
            plan_notifications: roleDetails.plan_notifications ?? 'all',
            care_hours_view_only: roleDetails.care_hours_view_only ?? false,
            sees_employee_note: roleDetails.sees_employee_note ?? false,
            sees_pay_bank: roleDetails.sees_pay_bank ?? false,
            contact_address_titles: roleDetails.contact_address_titles ?? null,
            contact_phone_titles: roleDetails.contact_phone_titles ?? null,
            contact_email_titles: roleDetails.contact_email_titles ?? null,
            permission_uuid: roleDetails.permissions,
            page_uuid: roleDetails.page_uuid ?? [],
            employee_group_uuid: roleDetails.employee_group_uuid ?? [],
        }
        const response = await roleService.updateRole(roleId, params)
        if (response.data) {
            successAlert(`${t('alert.success')}!`, `${t('roles.form.alert.roleSuccessfullyUpdated')}.`)
            navigateTo('/settings/roles')
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}
</script>