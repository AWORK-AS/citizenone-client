<template>
    <div>
        <NuxtLayout name="superadmin">
            <Head>
                <Title>{{ $t('superadmin.profile.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #header>{{ $t('superadmin.profile.title') }}</template>

            <div class="max-w-2xl space-y-4" data-testid="superadmin-profile">
                <section class="bg-white border border-line rounded-xl shadow-sm p-5 space-y-3">
                    <div>
                        <h2 class="text-[15px] font-semibold text-ink">{{ $t('superadmin.profile.photoTitle') }}</h2>
                        <p class="text-[13px] text-ink-body mt-1">{{ $t('superadmin.profile.photoText') }}</p>
                    </div>
                    <ModulesSuperadminStaffPhoto :image="me?.profile_image" :name="fullName" :uploading="state.uploading" @pick="uploadPhoto" />
                </section>

                <section class="bg-white border border-line rounded-xl shadow-sm p-5 space-y-4">
                    <h2 class="text-[15px] font-semibold text-ink">{{ $t('superadmin.profile.detailsTitle') }}</h2>
                    <div class="grid gap-4 sm:grid-cols-2">
                        <div>
                            <FormLabel for="profile_firstname" :label="$t('superadmin.profile.firstname')" />
                            <input id="profile_firstname" v-model="state.form.firstname" maxlength="255" autocomplete="given-name"
                                class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent" />
                        </div>
                        <div>
                            <FormLabel for="profile_lastname" :label="$t('superadmin.profile.lastname')" />
                            <input id="profile_lastname" v-model="state.form.lastname" maxlength="255" autocomplete="family-name"
                                class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent" />
                        </div>
                        <div>
                            <FormLabel for="profile_phone" :label="$t('superadmin.profile.phone')" />
                            <input id="profile_phone" v-model="state.form.phone" maxlength="30" autocomplete="tel" inputmode="tel"
                                class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-white text-ink outline-none focus:border-accent" />
                            <p class="text-[11px] text-ink-muted mt-1">{{ $t('superadmin.profile.phoneHint') }}</p>
                        </div>
                        <div>
                            <FormLabel for="profile_email" :label="$t('superadmin.profile.email')" />
                            <input id="profile_email" :value="me?.email" disabled
                                class="w-full text-sm border border-line rounded-lg px-2 py-1.5 bg-surface-canvas text-ink-muted" />
                            <p class="text-[11px] text-ink-muted mt-1">{{ $t('superadmin.profile.emailHint') }}</p>
                        </div>
                    </div>
                    <div class="flex justify-end">
                        <FormButton buttonStyle="primary" :disabled="!canSave || state.saving" @click="save" data-testid="superadmin-profile-save">
                            {{ $t('superadmin.profile.save') }}
                        </FormButton>
                    </div>
                </section>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
/**
 * The signed-in colleague's own profile: photo, name and phone. Open to every
 * role on the team; the photo and phone are what customers see on offers.
 */
import { useI18n } from 'vue-i18n'
import { userService } from '@/components/api/superadmin/UserService'
import { useUserStore } from '@/store/user'

const runtimeConfig = useRuntimeConfig()
const { t } = useI18n()
const { successAlert, errorAlert } = useAlert()
const userStore = useUserStore()

const me = computed<any>(() => userStore.getUser)
const fullName = computed(() => `${me.value?.firstname ?? ''} ${me.value?.lastname ?? ''}`.trim())

const state = reactive({
    saving: false,
    uploading: false,
    form: { firstname: '', lastname: '', phone: '' },
})

watch(me, (user) => {
    if (!user) return
    state.form.firstname = user.firstname ?? ''
    state.form.lastname = user.lastname ?? ''
    state.form.phone = user.phone ?? ''
}, { immediate: true })

const canSave = computed(() => state.form.firstname.trim() !== '' && state.form.lastname.trim() !== '')

async function save() {
    state.saving = true
    try {
        const response = await userService.updateMe({
            firstname: state.form.firstname.trim(),
            lastname: state.form.lastname.trim(),
            phone: state.form.phone.trim() || null,
        })
        userStore.setUser({ ...userStore.getUser, ...pick(response?.data) })
        successAlert(`${t('alert.success')}!`, t('superadmin.profile.saved'))
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.profile.saveFailed'))
    } finally {
        state.saving = false
    }
}

async function uploadPhoto(photo: File) {
    state.uploading = true
    try {
        const response = await userService.uploadMyPhoto(photo)
        userStore.setUser({ ...userStore.getUser, profile_image: response?.data?.profile_image })
        successAlert(`${t('alert.success')}!`, t('superadmin.profile.photoSaved'))
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('superadmin.profile.photoFailed'))
    } finally {
        state.uploading = false
    }
}

/** Only what this page changes: the rest of the signed-in user stays as the layout loaded it. */
function pick(user: any) {
    return { firstname: user?.firstname, lastname: user?.lastname, phone: user?.phone }
}
</script>
