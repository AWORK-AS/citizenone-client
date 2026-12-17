<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('forms.editForm') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>{{ $t('forms.editForm') }}</template>

            <NuxtLink class="flex items-center gap-x-2 mb-3 max-w-fit hover:cursor-pointer" to="/forms">
                <Icon name="ph:arrow-left" size="20" class="text-black" />
                <span>{{ $t('back') }}</span>
            </NuxtLink>

            <Tabs v-if="isEmploymentServices" :tabs="tabs" />

            <div :class="isEmploymentServices ? 'mt-6' : ''">
                <LoadingSpinner :isActive="state.isPageLoading">
                    <ModulesUserForm formType="update" :selectedForm="state.formForm" :error="state.error"
                        @isPageLoading="(value: boolean) => state.isPageLoading = value" @submitForm="updateForm" />
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { formService } from '@/components/api/user/FormService'
import { useUserStore } from '@/store/user'
import { useI18n } from "vue-i18n"
import { useAlert } from '@/composables/alert'
import type { Error } from '@/types'

const runtimeConfig = useRuntimeConfig()
const { successAlert } = useAlert()
const { t } = useI18n()
const router = useRouter()
const formUuid = router?.currentRoute?.value?.params?.form_uuid
const userStore = useUserStore()

const isEmploymentServices = computed(() =>
    userStore.getUser?.company?.industry?.system_name === 'employment_services'
)
const breadcrumbLinks = [
    {
        name: 'forms.forms',
        translate: true,
        href: '/forms',
    },
    {
        name: 'forms.editForm',
        translate: true,
        href: `/forms/${formUuid}/edit`,
    },
]

const tabs = computed(() => [
    {
        name: 'forms.tabs.formBuilder',
        isTranslateName: true,
        href: `/forms/${formUuid}/edit`,
        routeNames: ['forms-form_uuid-edit'],
    },
    {
        name: 'forms.tabs.predefinedEvents',
        isTranslateName: true,
        href: `/forms/${formUuid}/predefined-events`,
        routeNames: ['forms-form_uuid-predefined-events'],
    },
])

const state = reactive({
    error: {} as Error,
    formForm: {
        description: '',
        fields: [] as any,
        title: '',
        document_title: '',
        is_follow_up_enabled: false,
        follow_up_duration: '',
        show_citizen_profile_data: true,
        citizen_profile_fields: ['citizen_name'] as string[],
    },
    isPageLoading: false,
})

onMounted(() => {
    fetchForm()
})

async function fetchForm() {
    state.isPageLoading = true
    state.error = {}
    try {
        const response = await formService.getForm(formUuid)
        if (response) {
            state.formForm = {
                title: response.data?.title ?? '',
                description: response.data?.description ?? '',
                document_title: response.data?.document_title ?? '',
                is_follow_up_enabled: Boolean(response.data?.is_follow_up_enabled),
                follow_up_duration: response.data?.follow_up_duration ?? '',
                show_citizen_profile_data: response.data?.show_citizen_profile_data ?? true,
                citizen_profile_fields: response.data?.citizen_profile_fields ?? ['citizen_name'],
                share_with_community: Boolean(response.data?.is_shared_with_community),
                // Roadmap #408: the signature switch and the logo, so the builder shows what is saved.
                signature_enabled: Boolean(response.data?.signature_enabled),
                logo_url: response.data?.logo_url ?? null,
                display_logo_url: response.data?.display_logo_url ?? null,
                fields: [],
            }
            response?.data?.form_fields?.forEach((field: any) => {
                const parsedField = JSON.parse(field?.field)
                state.formForm.fields.push({
                    ...parsedField,
                    uuid: field?.uuid,
                })
            })
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function updateForm(formDetails: any) {
    state.error = {}
    state.isPageLoading = true
    try {
        const params = {
            title: formDetails.title,
            description: formDetails.description,
            document_title: formDetails.document_title,
            fields: formDetails.fields,
            is_follow_up_enabled: formDetails.is_follow_up_enabled,
            follow_up_duration: formDetails.follow_up_duration,
            show_citizen_profile_data: formDetails.show_citizen_profile_data,
            citizen_profile_fields: formDetails.citizen_profile_fields,
            share_with_community: formDetails.share_with_community,
            signature_enabled: formDetails.signature_enabled,
            is_active: true,
        }
        const response = await formService.updateForm(formUuid, params)
        if (response.data) {
            await saveLogo(String(formUuid), formDetails)
            successAlert(`${t('alert.success')}!`, `${t('forms.alert.formSuccessfullyUpdated')}.`)
            navigateTo('/forms')
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

/** Roadmap #408: saves the logo picked in the builder once the form exists. */
async function saveLogo(uuid: string, formDetails: any) {
    if (formDetails.logo_file) {
        await formService.uploadLogo(uuid, formDetails.logo_file)
    } else if (formDetails.remove_logo) {
        await formService.removeLogo(uuid)
    }
}
</script>
