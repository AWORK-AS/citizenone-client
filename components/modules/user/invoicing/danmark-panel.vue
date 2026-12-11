<template>
    <!-- Sygeforsikringen "danmark" for one invoice: what goes, what stops it,
         and what danmark answered. -->
    <div class="mt-3 rounded-lg border border-gray-200 p-3 space-y-2" v-if="state.data || state.error">
        <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-sm font-semibold text-gray-900">
                <Icon name="ph:first-aid-kit" class="size-4 align-text-bottom text-primary" aria-hidden="true" />
                {{ $t('danmark.panel.title') }}
            </p>
            <div class="flex items-center gap-2">
                <FormButton buttonStyle="action" buttonSize="xs" @click="refresh" :disabled="state.isBusy"
                    v-if="latest?.status === 'sent'">
                    <Icon name="ph:arrows-clockwise" class="size-4" aria-hidden="true" />
                    {{ $t('danmark.panel.refresh') }}
                </FormButton>
                <FormButton buttonStyle="primary" buttonSize="xs" @click="submit" :disabled="state.isBusy"
                    v-if="state.data?.can_submit && state.data?.connected">
                    <Icon name="ph:paper-plane-tilt" class="size-4" aria-hidden="true" />
                    {{ latest ? $t('danmark.panel.sendAgain') : $t('danmark.panel.send') }}
                </FormButton>
            </div>
        </div>

        <Alert type="danger" :text="state.error" v-if="state.error" />

        <template v-if="state.data">
            <p v-if="latest" class="text-sm" :class="tone(latest.status)">
                {{ $t(`danmark.panel.status.${latest.status}`, { date: formatDate(latest.checked_at || latest.submitted_at) }) }}
                <span v-if="latest.credit_note" class="text-gray-500">&middot; {{ $t('danmark.panel.creditNote') }}</span>
            </p>
            <ul v-if="latest?.errors?.length" class="list-disc pl-5 text-[13px] text-red-700">
                <li v-for="error in latest.errors" :key="`${error.code}-${error.field}`">
                    {{ error.message }} <span class="text-red-400 tabular-nums">({{ error.code }})</span>
                </li>
            </ul>

            <ul v-if="!isSent && state.data.problems.length" class="space-y-1 text-[13px] text-amber-900">
                <li v-for="problem in state.data.problems" :key="problem.key">{{ problem.message }}</li>
            </ul>

            <p v-if="!isSent && !state.data.connected" class="text-[13px] text-gray-500">{{ $t('danmark.panel.notConnected') }}</p>

            <!-- The practitioner's own ydernummer is picked; another can be chosen before sending. -->
            <div v-if="!isSent && state.data.provider_numbers?.length > 1" class="flex flex-wrap items-center gap-2 text-[13px] text-gray-600">
                <label for="danmark_provider">{{ $t('danmark.panel.provider') }}</label>
                <select id="danmark_provider" v-model="state.providerUuid"
                    class="rounded-md border-gray-300 py-1 pl-2 pr-8 text-[13px] focus:border-primary focus:ring-primary">
                    <option v-for="number in state.data.provider_numbers" :key="number.uuid" :value="number.uuid">
                        {{ number.provider_id }}{{ number.name ? ` · ${number.name}` : '' }}
                    </option>
                </select>
            </div>
            <p v-else-if="state.data.provider && !latest" class="text-[13px] text-gray-600">
                {{ $t('danmark.panel.provider') }}
                <span class="tabular-nums">{{ state.data.provider.provider_id }}</span>
                <template v-if="state.data.provider.name"> &middot; {{ state.data.provider.name }}</template>
            </p>

            <p v-if="state.data.treatments.length && !latest" class="text-[13px] text-gray-600">
                {{ $t('danmark.panel.willSend', { count: state.data.treatments.length }) }}
                <span class="tabular-nums">{{ state.data.treatments.map((line: any) => line.treatment_type_number).join(', ') }}</span>
            </p>
            <p v-if="state.data.skipped_lines.length" class="text-[13px] text-gray-500">
                {{ $t('danmark.panel.skipped', { lines: state.data.skipped_lines.join(', ') }) }}
            </p>
        </template>
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { danmarkService } from '@/components/api/user/DanmarkService'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ invoiceUuid: string }>()
const emit = defineEmits(['changed'])
const { t } = useI18n()

const state = reactive({
    data: null as any,
    providerUuid: null as string | null,
    isBusy: false,
    error: '',
})

const latest = computed(() => state.data?.submissions?.[0] || null)
const isSent = computed(() => latest.value?.status === 'sent')

function tone(status: string): string {
    if (status === 'sent') return 'text-green-700'
    if (status === 'rejected' || status === 'failed') return 'text-red-700'

    return 'text-gray-600'
}

function formatDate(date: string): string {
    return date ? moment(date).format('DD.MM.YYYY HH:mm') : ''
}

async function load() {
    try {
        state.data = (await danmarkService.getInvoice(props.invoiceUuid))?.data
        state.providerUuid = state.data?.provider?.uuid || null
    } catch (error: any) {
        state.error = error?.message || ''
    }
}

async function run(action: () => Promise<any>) {
    state.isBusy = true
    state.error = ''
    try {
        state.data = (await action())?.data
    } catch (error: any) {
        // A rejection still carries the updated state, so the answer shows.
        if (error?.data) state.data = error.data
        state.error = error?.message || t('danmark.panel.failed')
    } finally {
        state.isBusy = false
        emit('changed')
    }
}

const submit = () => run(() => danmarkService.submit(props.invoiceUuid, state.providerUuid))
const refresh = () => run(() => danmarkService.refresh(props.invoiceUuid))

watch(() => props.invoiceUuid, load)
onMounted(load)
</script>
