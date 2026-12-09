<template>
    <div>
        <NuxtLayout name="superadmin">

            <Head>
                <Title>{{ $t('superadmin.users.editUser') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #header>{{ $t('superadmin.users.editUser') }}</template>

            <div>
                <NuxtLink class="flex items-center gap-x-2 mb-3 max-w-fit hover:cursor-pointer" to="/superadmin/users">
                    <Icon name="ph:arrow-left" size="20" class="text-black" />
                    <span>{{ $t('back') }}</span>
                </NuxtLink>
                <section v-if="state.loaded" class="mb-4 bg-white border border-line rounded-xl shadow-sm p-5 space-y-3">
                    <div>
                        <h2 class="text-[15px] font-semibold text-ink">{{ $t('superadmin.profile.photoTitle') }}</h2>
                        <p class="text-[13px] text-ink-body mt-1">{{ $t('superadmin.profile.colleaguePhotoText') }}</p>
                    </div>
                    <ModulesSuperadminStaffPhoto :image="state.profileImage" :name="`${state.formUser.firstname} ${state.formUser.lastname}`"
                        :uploading="state.uploading" @pick="uploadPhoto" />
                </section>
                <LoadingSpinner :isActive="state.isPageLoading">
                    <ModulesSuperadminUserForm formType="update" :selectedUser="state.formUser" :error="state.error"
                        @isPageLoading="(value: boolean) => state.isPageLoading = value" @submitForm="updateUser" />
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { userService } from '@/components/api/superadmin/UserService'
import { useAlert } from '@/composables/alert'
import { useI18n } from "vue-i18n"
import type { UserForm, Error } from '@/types'
import { useUserStore } from '@/store/user'

const runtimeConfig = useRuntimeConfig()
const { successAlert, errorAlert } = useAlert()
const userStore = useUserStore()
const { t } = useI18n()
const router = useRouter()
const uuid = router?.currentRoute?.value?.params?.uuid

const state = reactive({
    error: {} as Error,
    formUser: {
        firstname: '',
        lastname: '',
        email: '',
        phone: '',
        birthday: '',
    } as UserForm,
    isPageLoading: false,
    loaded: false,
    uploading: false,
    profileImage: null as string | null,
})

/** The colleague's photo: shown in the team list and to customers on the offers they send. */
async function uploadPhoto(photo: File) {
    state.uploading = true
    try {
        const response = await userService.uploadUserPhoto(String(uuid), photo)
        state.profileImage = response?.data?.profile_image ?? null
        if ((userStore.getUser as any)?.uuid === uuid) {
            userStore.setUser({ ...userStore.getUser, profile_image: state.profileImage })
        }
        successAlert(`${t('alert.success')}!`, t('superadmin.profile.photoSaved'))
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.profile.photoFailed'))
    } finally {
        state.uploading = false
    }
}

onMounted(() => {
    fetchUser()
})

async function fetchUser() {
    state.isPageLoading = true
    state.error = {}
    try {
        const response = await userService.getUser(uuid)
        if (response) {
            state.formUser = {
                firstname: response?.data?.firstname ?? '',
                lastname: response?.data?.lastname ?? '',
                email: response?.data?.email ?? '',
                phone: response?.data?.phone ?? '',
                birthday: response?.data?.birthday ?? '',
            }
            state.profileImage = response?.data?.profile_image ?? null
            state.loaded = true
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function updateUser(userDetails: any) {
    state.error = {}
    state.isPageLoading = true
    try {
        const params = {
            firstname: userDetails.firstname,
            lastname: userDetails.lastname,
            email: userDetails.email,
            phone: userDetails.phone,
            birthday: userDetails.birthday,
        }
        const response = await userService.updateUser(uuid, params)
        if (response.data) {
            successAlert(`${t('alert.success')}!`, `${t('superadmin.users.form.alert.userSuccessfullyUpdated')}.`)
            navigateTo('/superadmin/users')
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}
</script>