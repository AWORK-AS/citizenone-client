<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { fMKService } from '@/components/api/user/FMKService'
import {
    FMK_STEPS, SEB_PAGE, fmkCustomerDone, fmkHelpUrl, fmkStepDone, fmkStepLocked,
    type FmkSetupState, type FmkStep,
} from '@/composables/fmkSetup'

/**
 * "Get started with FMK": what the customer does while FMK is set up. Opens
 * after the setup is paid or invoiced. Admins only (the API refuses others).
 * Only a yes/no and dates are saved, never the RID number or the form.
 */
const runtimeConfig = useRuntimeConfig()
const { locale } = useI18n()

const breadcrumbLinks = [
    { name: 'settings.fmk.title', translate: true, href: '/settings/fmk' },
    { name: 'settings.fmkSetup.title', translate: true, href: '/settings/fmk-setup' },
]

const setup = shallowRef<FmkSetupState | null>(null)
const loading = shallowRef(true)
const saving = shallowRef<string | null>(null)
const error = shallowRef<string | null>(null)

const isOpen = computed(() => ['ordered', 'live'].includes(setup.value?.status ?? ''))
const isDone = computed(() => !!setup.value && fmkCustomerDone(setup.value))

async function load() {
    try {
        setup.value = (await fMKService.getSetup())?.data ?? null
    } catch (cause: any) {
        error.value = cause?.message ?? String(cause)
    }
    loading.value = false
}

async function save(answers: Record<string, boolean>) {
    if (saving.value) return
    saving.value = Object.keys(answers)[0]
    error.value = null
    try {
        setup.value = (await fMKService.saveSetup(answers))?.data ?? setup.value
    } catch (cause: any) {
        error.value = cause?.message ?? String(cause)
    }
    saving.value = null
}

function toggle(step: FmkStep) {
    if (!setup.value || fmkStepLocked(setup.value, step)) return
    save({ [step]: !fmkStepDone(setup.value, step) })
}

onMounted(load)
</script>

<template>
    <div>
        <NuxtLayout name="user">
            <Head>
                <Title>{{ $t('settings.fmkSetup.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>
            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>
            <template #header>{{ $t('settings.fmkSetup.title') }}</template>

            <LoadingSpinner :isActive="loading">
                <div class="mt-8 max-w-3xl space-y-5">
                    <Alert v-if="error" type="danger" :text="error" />

                    <!-- Not bought, or bought by a seller and not paid yet -->
                    <div v-if="setup && !isOpen" class="rounded-xl border border-dashed border-[#e2e8f0] bg-[#f8fafc] p-8 text-center">
                        <Icon name="ph:lock-key" class="mx-auto size-6 text-[#0f4c75]" aria-hidden="true" />
                        <p class="mt-3 text-sm text-[#64748b]">
                            {{ setup.status === 'awaiting_payment' ? $t('settings.fmkSetup.payFirst') : $t('settings.fmkSetup.notOrdered') }}
                        </p>
                        <FormButton buttonStyle="primary" class="mx-auto mt-4"
                            @click="navigateTo(setup.status === 'awaiting_payment' ? '/settings/invoices' : '/apps/fmk')">
                            {{ setup.status === 'awaiting_payment' ? $t('apps.fmkOrder.payInvoice') : $t('settings.fmkSetup.seeApp') }}
                        </FormButton>
                    </div>

                    <template v-else-if="setup">
                        <p class="text-sm text-[#64748b]">{{ $t('settings.fmkSetup.intro') }}</p>

                        <div v-if="setup.status === 'live'" role="status"
                            class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2dbab2] bg-[#f0faf9] p-5">
                            <div>
                                <p class="font-semibold text-[#1a2332]">{{ $t('settings.fmkSetup.liveTitle') }}</p>
                                <p class="mt-1 text-sm text-[#1a2332]">{{ $t('settings.fmkSetup.liveBody') }}</p>
                            </div>
                            <FormButton buttonStyle="primary" @click="navigateTo('/apps/fmk')">{{ $t('settings.fmkSetup.chooseLicences') }}</FormButton>
                        </div>

                        <!-- 1: is the form needed at all? -->
                        <section class="rounded-xl border border-[#e2e8f0] bg-white p-5">
                            <fieldset :disabled="!!saving">
                                <legend class="font-semibold text-[#1a2332]">{{ $t('settings.fmkSetup.question') }}</legend>
                                <p class="mt-1 text-sm text-[#64748b]">{{ $t('settings.fmkSetup.questionHint') }}</p>
                                <div class="mt-4 grid gap-3 sm:grid-cols-2">
                                    <label v-for="answer in [true, false]" :key="String(answer)"
                                        class="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm text-[#1a2332] focus-within:ring-2 focus-within:ring-[#0f4c75]"
                                        :class="setup.needs_seb_form === answer ? 'border-[#2dbab2] bg-[#f0faf9]' : 'border-[#e2e8f0]'">
                                        <input type="radio" name="needs-seb-form" class="mt-0.5" :checked="setup.needs_seb_form === answer"
                                            @change="save({ needs_seb_form: answer })" />
                                        {{ answer ? $t('settings.fmkSetup.yes') : $t('settings.fmkSetup.no') }}
                                    </label>
                                </div>
                            </fieldset>
                        </section>

                        <!-- 2: the form, step by step -->
                        <section v-if="setup.needs_seb_form" class="rounded-xl border border-[#e2e8f0] bg-white p-5">
                            <h2 class="font-semibold text-[#1a2332]">{{ $t('settings.fmkSetup.formTitle') }}</h2>
                            <p class="mt-1 text-sm text-[#64748b]">{{ $t('settings.fmkSetup.formHint') }}</p>
                            <div class="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                                <a :href="SEB_PAGE" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center gap-1.5 text-[#0f4c75] hover:underline">
                                    <Icon name="ph:file-arrow-down" class="size-4" aria-hidden="true" />{{ $t('settings.fmkSetup.getForm') }}
                                </a>
                                <a :href="fmkHelpUrl(locale)" target="_blank" rel="noopener" class="inline-flex min-h-11 items-center gap-1.5 text-[#0f4c75] hover:underline">
                                    <Icon name="ph:book-open-text" class="size-4" aria-hidden="true" />{{ $t('settings.fmkSetup.readGuide') }}
                                </a>
                            </div>

                            <ol class="mt-3 divide-y divide-[#e2e8f0] border-t border-[#e2e8f0]">
                                <li v-for="step in FMK_STEPS" :key="step" class="py-4">
                                    <label class="flex items-start gap-3" :class="fmkStepLocked(setup, step) ? 'cursor-not-allowed' : 'cursor-pointer'">
                                        <input type="checkbox" class="mt-0.5 size-5 shrink-0 rounded border-[#e2e8f0] text-[#2dbab2] focus:ring-[#0f4c75]"
                                            :checked="fmkStepDone(setup, step)" :disabled="!!saving || fmkStepLocked(setup, step)"
                                            :aria-describedby="`fmk-${step}`" @change="toggle(step)" />
                                        <span>
                                            <span class="block text-sm font-semibold text-[#1a2332]">{{ $t(`settings.fmkSetup.steps.${step}.title`) }}</span>
                                            <span :id="`fmk-${step}`" class="mt-1 block text-sm text-[#64748b]">
                                                {{ $t(`settings.fmkSetup.steps.${step}.body`) }}
                                            </span>
                                        </span>
                                    </label>
                                    <p v-if="step === 'form_sent' && fmkStepLocked(setup, step)"
                                        class="ml-8 mt-2 rounded-lg border border-[#fed7aa] bg-[#fff7ed] px-3 py-2 text-sm text-[#c2410c]">
                                        {{ $t('settings.fmkSetup.waitToSend') }}
                                    </p>
                                </li>
                            </ol>
                        </section>

                        <div v-if="isDone && setup.status !== 'live'" role="status" class="rounded-xl border border-[#2dbab2] bg-[#f0faf9] p-5 text-sm text-[#1a2332]">
                            <p class="font-semibold">{{ $t('settings.fmkSetup.doneTitle') }}</p>
                            <p class="mt-1">{{ $t('settings.fmkSetup.doneBody') }}</p>
                        </div>
                    </template>
                </div>
            </LoadingSpinner>
        </NuxtLayout>
    </div>
</template>
