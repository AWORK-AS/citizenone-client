<script setup lang="ts">
import { onMounted, reactive, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { webReqService } from '@/components/api/user/WebReqService'
import { useAlert } from '@/composables/alert'
import type { WebReqSettings } from '@/types/webreq'

/**
 * WebReq app settings: which WebReq address staff open (the region may give
 * its own), and the clinic's ydernummer and lokationsnummer, used when WebReq
 * is integrated. Admins only (the API refuses others).
 */
const runtimeConfig = useRuntimeConfig()
const { t } = useI18n()
const { successAlert } = useAlert()
const breadcrumbLinks = [{ name: 'settings.webreq.title', translate: true, href: '/settings/webreq' }]

const loaded = shallowRef<WebReqSettings | null>(null)
const notPurchased = shallowRef(false)
const form = reactive({ url: '', provider_number: '', location_number: '' })
const loading = shallowRef(false)
const saving = shallowRef(false)
const error = shallowRef<string | null>(null)
const fieldErrors = shallowRef<Record<string, string[]>>({})

function fill(s: WebReqSettings) {
    loaded.value = s
    form.url = s.custom_url ?? ''
    form.provider_number = s.provider_number ?? ''
    form.location_number = s.location_number ?? ''
}

async function load() {
    loading.value = true
    error.value = null
    try {
        const response = await webReqService.getSettings()
        fill((response?.data ?? response) as WebReqSettings)
    } catch (cause: any) {
        if (cause?.code === 'webreq_no_app') notPurchased.value = true
        else error.value = cause?.message ?? String(cause)
    } finally {
        loading.value = false
    }
}

async function save() {
    saving.value = true
    error.value = null
    fieldErrors.value = {}
    try {
        const response = await webReqService.saveSettings({
            url: form.url.trim() || null,
            provider_number: form.provider_number.trim() || null,
            location_number: form.location_number.trim() || null,
        })
        fill((response?.data ?? response) as WebReqSettings)
        successAlert(`${t('alert.success')}!`, t('settings.webreq.saved'))
    } catch (cause: any) {
        fieldErrors.value = cause?.errors ?? {}
        error.value = cause?.message ?? String(cause)
    } finally {
        saving.value = false
    }
}

onMounted(load)
</script>

<template>
    <div>
        <NuxtLayout name="user">
            <Head>
                <Title>{{ $t('settings.webreq.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>
            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>
            <template #header>{{ $t('settings.webreq.title') }}</template>

            <LoadingSpinner :isActive="loading">
                <div class="mt-8 max-w-3xl space-y-5">
                    <p class="text-sm text-[#64748b]">{{ $t('settings.webreq.subtitle') }}</p>
                    <Alert v-if="error" type="danger" :text="error" />

                    <div v-if="notPurchased" class="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] p-8 text-center">
                        <Icon name="ph:lock-key" class="mx-auto size-6 text-[#0f4c75]" aria-hidden="true" />
                        <p class="mt-3 text-sm text-[#64748b]">{{ $t('settings.webreq.notPurchased') }}</p>
                    </div>

                    <form v-else-if="loaded" class="space-y-5" @submit.prevent="save">
                        <section class="space-y-4 rounded-xl border border-[#e2e8f0] bg-white p-5">
                            <div>
                                <h2 class="font-semibold text-[#1a2332]">{{ $t('settings.webreq.urlTitle') }}</h2>
                                <p class="mt-1 text-sm text-[#64748b]">{{ $t('settings.webreq.urlHint') }}</p>
                            </div>
                            <div>
                                <FormLabel for="webreq-url" :label="$t('settings.webreq.url')" />
                                <FormTextField id="webreq-url" name="url" v-model="form.url" :maxLength="255" :placeholder="loaded.default_url" />
                                <FormError v-if="fieldErrors.url" :error="fieldErrors.url[0]" />
                            </div>
                        </section>

                        <section class="space-y-4 rounded-xl border border-[#e2e8f0] bg-white p-5">
                            <div>
                                <h2 class="font-semibold text-[#1a2332]">{{ $t('settings.webreq.numbersTitle') }}</h2>
                                <p class="mt-1 text-sm text-[#64748b]">{{ $t('settings.webreq.numbersHint') }}</p>
                            </div>
                            <div class="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <FormLabel for="webreq-provider" :label="$t('settings.webreq.providerNumber')" />
                                    <FormTextField id="webreq-provider" name="webreq-provider" v-model="form.provider_number" :maxLength="20" />
                                    <FormError v-if="fieldErrors.provider_number" :error="fieldErrors.provider_number[0]" />
                                </div>
                                <div>
                                    <FormLabel for="webreq-location" :label="$t('settings.webreq.locationNumber')" />
                                    <FormTextField id="webreq-location" name="webreq-location" v-model="form.location_number" :maxLength="20" />
                                    <FormError v-if="fieldErrors.location_number" :error="fieldErrors.location_number[0]" />
                                </div>
                            </div>
                        </section>

                        <div class="flex justify-end">
                            <FormButton type="submit" buttonStyle="primary" :disabled="saving">
                                <Icon :name="saving ? 'ph:spinner' : 'ph:floppy-disk'" :class="['size-4', saving && 'motion-safe:animate-spin']" aria-hidden="true" />
                                {{ $t('settings.webreq.save') }}
                            </FormButton>
                        </div>
                    </form>
                </div>
            </LoadingSpinner>
        </NuxtLayout>
    </div>
</template>
