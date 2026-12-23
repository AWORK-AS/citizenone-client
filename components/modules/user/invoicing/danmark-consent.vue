<template>
    <!-- danmark only takes bills for patients who agreed to it. -->
    <section id="danmark-consent" class="rounded-lg bg-white px-4 py-3 shadow-sm ring-1 ring-gray-900/5 sm:px-6" v-if="state.data || state.error">
        <div class="flex items-start justify-between gap-4" v-if="state.data">
            <div>
                <p class="text-sm font-medium text-gray-900">{{ $t('danmark.consent.label') }}</p>
                <p class="text-xs text-gray-500">{{ $t('danmark.consent.help') }}</p>
                <p class="mt-1 text-xs text-gray-500" v-if="state.data.answered_at" aria-live="polite">
                    {{ $t(state.data.given ? 'danmark.consent.given' : 'danmark.consent.refused', { date: answeredAt, name: state.data.answered_by || '-' }) }}
                </p>
            </div>
            <FormSwitch :value="state.data.given" :disabled="state.isBusy" :label="$t('danmark.consent.label')" @toggleSwitch="toggle" />
        </div>
        <Alert type="danger" :text="state.error" v-if="state.error" />
    </section>
</template>

<script setup lang="ts">
import moment from 'moment'
import { danmarkService } from '@/components/api/user/DanmarkService'

const props = defineProps<{ citizenUuid: string }>()
const emit = defineEmits(['changed'])

const state = reactive({ data: null as any, isBusy: false, error: '' })
const answeredAt = computed(() => moment.utc(state.data?.answered_at).local().format('DD.MM.YYYY HH:mm'))

async function run(action: () => Promise<any>): Promise<boolean> {
    state.isBusy = true
    state.error = ''
    try {
        state.data = (await action())?.data
        return true
    } catch (error: any) {
        state.error = error?.message || ''
        return false
    } finally {
        state.isBusy = false
    }
}

async function toggle() {
    if (await run(() => danmarkService.updateConsent(props.citizenUuid, !state.data.given))) emit('changed')
}

onMounted(() => run(() => danmarkService.getConsent(props.citizenUuid)))
</script>
