<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('departments.editDepartment') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>{{ $t('departments.editDepartment') }}</template>

            <div>
                <NuxtLink class="flex items-center gap-x-2 mb-3 max-w-fit hover:cursor-pointer"
                    to="/settings/departments">
                    <Icon name="ph:arrow-left" size="20" class="text-black" />
                    <span>{{ $t('back') }}</span>
                </NuxtLink>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <ModulesUserDepartmentForm formType="update" :selectedDepartment="state.formDepartment"
                        :error="state.error" @isPageLoading="(value: boolean) => state.isPageLoading = value"
                        @submitForm="updateDepartment" />
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { departmentService } from '@/components/api/user/DepartmentService'
import { weatherPlaceParams } from '@/utils/weather'
import { useI18n } from "vue-i18n"
import { useAlert } from '@/composables/alert'
import type { Error } from '@/types'

const runtimeConfig = useRuntimeConfig()
const { successAlert } = useAlert()
const { t } = useI18n()
const router = useRouter()
const departmentUuid = router?.currentRoute?.value?.params?.uuid
const breadcrumbLinks = [
    {
        name: 'departments.departments',
        translate: true,
        href: '/settings/departments',
    },
    {
        name: 'departments.editDepartment',
        translate: true,
        href: `/settings/departments/${departmentUuid}/edit`,
    },
]

const state = reactive({
    error: {} as Error,
    formDepartment: {
        name: '',
        shift_type_uuid: [],
        color: '#000000',
        street: '',
        post_code: '',
        city: '',
        phone: '',
        minimum_staff_count: '',
    } as any,
    isPageLoading: false,
})

onMounted(() => {
    fetchDepartment()
})

async function fetchDepartment() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await departmentService.getDepartment(departmentUuid)
        if (response) {
            state.formDepartment = {
                name: response?.data?.name ?? '',
                shift_type_uuid: [],
                color: response?.data?.color ?? '',
                street: response?.data?.street ?? '',
                post_code: response?.data?.post_code ?? '',
                city: response?.data?.city ?? '',
                phone: response?.data?.phone ?? '',
                minimum_staff_count: response?.data?.minimum_staff_count ?? '',
                weather_place: response?.data?.weather_place ?? '',
                weather_latitude: response?.data?.weather_latitude ?? null,
                weather_longitude: response?.data?.weather_longitude ?? null,
            }
            response?.data?.shifts?.forEach((shift: any) => {
                state.formDepartment.shift_type_uuid.push(shift.uuid)
            })
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function updateDepartment(departmentDetails: any) {
    state.error = {}
    state.isPageLoading = true
    try {
        const params = {
            name: departmentDetails.name,
            shift_type_uuid: departmentDetails.shift_type_uuid,
            color: departmentDetails.color,
            street: departmentDetails.street || null,
            post_code: departmentDetails.post_code || null,
            city: departmentDetails.city || null,
            phone: departmentDetails.phone || null,
            minimum_staff_count: departmentDetails.minimum_staff_count || null,
            // Roadmap #252: a place only counts with a point picked from the list.
            ...weatherPlaceParams(departmentDetails),
        }
        const response = await departmentService.updateDepartment(departmentUuid, params)
        if (response.data) {
            successAlert(`${t('alert.success')}!`, `${t('departments.form.alert.departmentSuccessfullyUpdated')}.`)
            navigateTo('/settings/departments')
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}
</script>