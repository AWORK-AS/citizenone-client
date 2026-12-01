<template>
    <!-- Getting started on My day, for admins: the one step to take next, the
         same one Discover's card and the activation mails name. The topbar pill
         only counted; this says what to do. Gone once the checklist is done or
         the Discover journey has been completed. -->
    <section v-if="visible && next" data-testid="my-day-next-step" aria-labelledby="my-day-next-step-title"
        class="rounded-2xl border-1.5 border-primary/20 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="min-w-0">
            <p class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
                {{ $t('discover.next.label') }}
                <span class="rounded-full bg-secondary-25 px-2 py-0.5 normal-case tracking-normal text-[11px] font-medium text-primary tabular-nums">
                    {{ $t('discover.pill', { done: progress.done, total: progress.total }) }}
                </span>
            </p>
            <p id="my-day-next-step-title" class="mt-1 text-lg font-semibold text-slate-900">{{ $t(`discover.next.${next.key}.title`) }}</p>
            <p class="mt-1 text-sm text-slate-600">{{ $t(`discover.next.${next.key}.desc`) }}</p>
            <div class="mt-3 h-1.5 w-full max-w-xs rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
                <div class="h-full rounded-full bg-secondary-400 transition-all duration-500"
                    :style="{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }" />
            </div>
        </div>
        <div class="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
            <button type="button" @click="navigateTo(next.route)"
                class="inline-flex items-center justify-center gap-x-1.5 rounded-lg bg-primary text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#0d3f61] transition-colors">
                {{ $t(`discover.next.${next.key}.cta`) }}
                <Icon name="ph:arrow-right" class="h-4 w-4" aria-hidden="true" />
            </button>
            <NuxtLink to="/discover" class="text-center text-sm font-medium text-primary hover:underline sm:text-right">
                {{ $t('discover.showAllSetup') }}
            </NuxtLink>
        </div>
    </section>
</template>

<script setup lang="ts">
import { userService } from '@/components/api/user/UserService'
import { usePermissions } from '@/composables/usePermissions'
import { useDiscoverDone } from '@/composables/useDiscoverDone'
import { onboardingProgress, showProgressPill, type ChecklistStep } from '@/composables/onboardingProgress'
import { nextStep } from '@/composables/discoverNextStep'

const route = useRoute()
const { isAtLeast } = usePermissions()
const { completed } = useDiscoverDone()

const steps = ref<ChecklistStep[]>([])

const progress = computed(() => onboardingProgress(steps.value))
const next = computed(() => nextStep(steps.value))

// Same rule as the topbar pill: admins, until done or Discover is completed.
const visible = computed(() => showProgressPill({
    isAdmin: isAtLeast('Admin'),
    discoverCompleted: completed.value,
    steps: steps.value,
    path: route.path,
}))

onMounted(async () => {
    if (!isAtLeast('Admin') || completed.value) return
    try {
        const response: any = await userService.getOnboardingChecklist()
        const checklist = response?.steps ? response : response?.data
        steps.value = Array.isArray(checklist?.steps) ? checklist.steps : []
    } catch (e) { /* an older backend has no checklist: show nothing */ }
})
</script>
