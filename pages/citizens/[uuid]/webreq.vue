<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAlert } from '@/composables/alert'
import { webReqService } from '@/components/api/user/WebReqService'
import type { WebReqOrder } from '@/types/webreq'

/**
 * Lab tests in WebReq for one citizen. There is no integration yet: "Åbn
 * WebReq" copies the CPR number and opens WebReq, where staff sign in with
 * MitID Erhverv and paste it. Afterwards they register the order here, so it
 * is in the journal and the missing answer is seen.
 */
definePageMeta({ middleware: 'require-application', requiredApplication: 'webreq_enabled' })

const runtimeConfig = useRuntimeConfig()
const route = useRoute()
const { t } = useI18n()
const { successAlert, errorAlert } = useAlert()

const citizenUuid = route.params.uuid as string
const breadcrumbLinks = [{ name: 'webreq.title', translate: true, href: `/citizens/${citizenUuid}/webreq` }]

const orders = shallowRef<WebReqOrder[]>([])
const loading = shallowRef(true)
const opening = shallowRef(false)
const copiedCpr = shallowRef<string | null>(null)
const registerOpen = shallowRef(false)
const answering = shallowRef<WebReqOrder | null>(null)

const waiting = computed(() => orders.value.filter(o => !o.answered_at))
const answered = computed(() => orders.value.filter(o => o.answered_at))

function date(value: string | null) {
    return value ? new Date(value).toLocaleDateString('da-DK', { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''
}

async function load() {
    loading.value = true
    try {
        const response = await webReqService.orders(citizenUuid)
        orders.value = (response?.data ?? []) as WebReqOrder[]
    } catch (cause: any) {
        errorAlert(`${t('alert.somethingWentWrong')}!`, cause?.message ?? '')
    } finally {
        loading.value = false
    }
}

/**
 * The tab is opened before the request, while the click still counts as the
 * user's, so a popup blocker lets it through; it gets its address after.
 */
async function openWebReq() {
    opening.value = true
    const tab = window.open('', '_blank')
    try {
        const response = await webReqService.open(citizenUuid)
        const { url, cpr } = response?.data ?? {}
        try {
            await navigator.clipboard.writeText(cpr)
            copiedCpr.value = cpr
        } catch {
            copiedCpr.value = null
        }
        if (tab) {
            tab.opener = null
            tab.location.href = url
        } else {
            window.open(url, '_blank', 'noopener')
        }
        if (!copiedCpr.value) copiedCpr.value = cpr
    } catch (cause: any) {
        tab?.close()
        errorAlert(`${t('alert.somethingWentWrong')}!`, cause?.message ?? '')
    } finally {
        opening.value = false
    }
}

async function registered() {
    registerOpen.value = false
    copiedCpr.value = null
    successAlert(`${t('alert.success')}!`, t('webreq.register.saved'))
    await load()
}

async function answerSaved() {
    answering.value = null
    successAlert(`${t('alert.success')}!`, t('webreq.answer.saved'))
    await load()
}

onMounted(load)
</script>

<template>
    <div>
        <NuxtLayout name="user">
            <Head>
                <Title>{{ $t('webreq.title') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks">
                    <template #custom-link>
                        <ModulesUserCitizenBreadcrumbTrail />
                    </template>
                </Breadcrumb>
            </template>

            <div class="space-y-5">
                <ModulesUserCitizenDetailsHeader />
                <ModulesUserCitizenJournalTabs />

                <header class="rounded-2xl border border-[#e2e8f0] bg-white px-4 py-4 sm:px-6">
                    <div class="flex flex-wrap items-start justify-between gap-4">
                        <div class="min-w-0 flex-1 basis-80">
                            <div class="flex flex-wrap items-center gap-2">
                                <span class="rounded-full bg-[#0f4c75] px-2.5 py-0.5 text-[11px] font-semibold text-white" translate="no">WebReq</span>
                                <h1 class="text-xl font-light text-[#1a2332]">{{ $t('webreq.title') }}</h1>
                            </div>
                            <p class="mt-2 max-w-2xl text-sm text-[#64748b]">{{ $t('webreq.intro') }}</p>
                        </div>
                        <div class="flex flex-wrap items-center gap-2 sm:shrink-0">
                            <FormButton buttonStyle="action" class="rounded-md" @click="registerOpen = true">
                                <Icon name="ph:clipboard-text" class="size-4" aria-hidden="true" />
                                {{ $t('webreq.registerButton') }}
                            </FormButton>
                            <FormButton buttonStyle="primary" class="rounded-md" :disabled="opening" @click="openWebReq">
                                <Icon :name="opening ? 'ph:spinner' : 'ph:arrow-square-out'" :class="['size-4', opening && 'motion-safe:animate-spin']" aria-hidden="true" />
                                {{ $t('webreq.open') }}
                            </FormButton>
                        </div>
                    </div>

                    <div v-if="copiedCpr" class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2dbab2]/40 bg-[#f0faf9] px-4 py-3" aria-live="polite">
                        <div class="text-sm text-[#1a2332]">
                            <p>
                                <Icon name="ph:copy" class="mr-1 inline size-4 align-text-bottom text-[#1b6d8a]" aria-hidden="true" />
                                {{ $t('webreq.copied') }} <span translate="no" class="font-semibold">{{ copiedCpr }}</span>
                            </p>
                            <p class="mt-0.5 text-[#64748b]">{{ $t('webreq.copiedHint') }}</p>
                        </div>
                        <FormButton buttonStyle="primary" class="rounded-md" @click="registerOpen = true">
                            {{ $t('webreq.afterOpen') }}
                        </FormButton>
                    </div>
                </header>

                <LoadingSpinner :isActive="loading">
                    <section class="rounded-2xl border border-[#e2e8f0] bg-white px-4 py-4 sm:px-6">
                        <h2 class="font-semibold text-[#1a2332]">{{ $t('webreq.waiting.title') }}</h2>
                        <p v-if="!waiting.length" class="mt-2 text-sm text-[#64748b]">{{ $t('webreq.waiting.empty') }}</p>
                        <ul v-else class="mt-3 divide-y divide-[#e2e8f0]">
                            <li v-for="order in waiting" :key="order.uuid" class="flex flex-wrap items-start justify-between gap-3 py-3">
                                <div class="min-w-0 flex-1">
                                    <p class="text-sm font-semibold text-[#1a2332]">{{ order.analyses }}</p>
                                    <p class="mt-0.5 text-xs text-[#64748b]">
                                        {{ $t('webreq.orderedBy', { date: date(order.ordered_on), name: order.ordered_by || '–' }) }}
                                        <template v-if="order.sample_on"> · {{ $t('webreq.sampleOn', { date: date(order.sample_on) }) }}</template>
                                    </p>
                                    <p v-if="order.note" class="mt-1 text-sm text-[#64748b]">{{ order.note }}</p>
                                </div>
                                <FormButton buttonStyle="action" class="rounded-md" @click="answering = order">
                                    <Icon name="ph:check-circle" class="size-4" aria-hidden="true" />
                                    {{ $t('webreq.answer.button') }}
                                </FormButton>
                            </li>
                        </ul>
                    </section>

                    <section v-if="answered.length" class="mt-5 rounded-2xl border border-[#e2e8f0] bg-white px-4 py-4 sm:px-6">
                        <h2 class="font-semibold text-[#1a2332]">{{ $t('webreq.answered.title') }}</h2>
                        <ul class="mt-3 divide-y divide-[#e2e8f0]">
                            <li v-for="order in answered" :key="order.uuid" class="py-3">
                                <p class="text-sm text-[#1a2332]">{{ order.analyses }}</p>
                                <p class="mt-0.5 text-xs text-[#64748b]">
                                    {{ $t('webreq.orderedBy', { date: date(order.ordered_on), name: order.ordered_by || '–' }) }}
                                    · {{ $t('webreq.answeredBy', { date: date(order.answered_at), name: order.answered_by || '–' }) }}
                                </p>
                                <p v-if="order.answer_note" class="mt-1 text-sm text-[#64748b]">{{ order.answer_note }}</p>
                            </li>
                        </ul>
                    </section>
                </LoadingSpinner>
            </div>

            <ModulesUserWebreqRegisterOrderModal :show="registerOpen" :citizenUuid="citizenUuid" @close="registerOpen = false" @saved="registered" />
            <ModulesUserWebreqAnswerModal :order="answering" :citizenUuid="citizenUuid" @close="answering = null" @saved="answerSaved" />
        </NuxtLayout>
    </div>
</template>
