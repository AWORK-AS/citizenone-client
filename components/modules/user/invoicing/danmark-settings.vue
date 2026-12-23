<template>
    <div class="space-y-5">
        <p class="text-sm text-gray-500 max-w-2xl">{{ $t('danmark.settings.help') }}</p>

        <Alert type="danger" :text="state.error" v-if="state.error" />
        <Alert type="warning" :text="$t('danmark.settings.notConnected')" v-if="!state.isPageLoading && !state.connected" />
        <Alert type="warning" :text="$t('invoicing.settings.adminOnly')" v-if="!canEdit" />

        <LoadingSpinner :isActive="state.isPageLoading">
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div class="bg-white shadow-sm ring-1 ring-gray-900/5 rounded-lg p-5 space-y-4">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h3 class="text-sm font-semibold text-gray-900">{{ $t('danmark.settings.providerTitle') }}</h3>
                            <p class="mt-1 text-xs text-gray-500 max-w-sm">{{ $t('danmark.settings.providerHelp') }}</p>
                        </div>
                        <div class="text-right">
                            <p class="text-sm font-semibold text-gray-900 tabular-nums" aria-live="polite">
                                {{ $t('danmark.settings.licencesUsed', { used: state.licences.used, total: state.licences.total }) }}
                            </p>
                            <NuxtLink to="/apps/danmark" class="text-xs font-semibold text-primary hover:underline">
                                {{ $t('danmark.settings.buyMore') }}
                            </NuxtLink>
                        </div>
                    </div>

                    <ul class="divide-y divide-gray-100 rounded-lg border border-gray-200" v-if="state.numbers.length">
                        <li v-for="number in state.numbers" :key="number.uuid" class="px-3 py-3 space-y-2">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <p class="text-sm font-medium text-gray-900">
                                        <span class="tabular-nums">{{ number.provider_id }}</span>
                                        <span v-if="number.name" class="text-gray-500"> &middot; {{ number.name }}</span>
                                        <span v-if="number.is_default"
                                            class="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                                            {{ $t('danmark.settings.default') }}
                                        </span>
                                    </p>
                                    <p class="text-xs text-gray-500" v-if="number.user">{{ $t('danmark.settings.belongsTo', { name: number.user.name }) }}</p>
                                </div>
                                <div class="flex items-center gap-2" v-if="canEdit">
                                    <FormButton buttonStyle="action" buttonSize="xs" @click="check(number)"
                                        :disabled="state.isBusy || !state.connected">
                                        {{ $t('danmark.settings.check') }}
                                    </FormButton>
                                    <button type="button" class="text-gray-400 hover:text-primary" :aria-label="$t('edit')"
                                        @click="startEdit(number)">
                                        <Icon name="ph:pencil-simple" class="size-4" />
                                    </button>
                                    <button type="button" class="text-gray-400 hover:text-red-600" :aria-label="$t('delete')"
                                        @click="state.deleting = number">
                                        <Icon name="ph:trash" class="size-4" />
                                    </button>
                                </div>
                            </div>
                            <p class="text-xs" :class="permissionTone(number)">
                                <Icon :name="permissionIcon(number)" class="size-3.5 align-text-bottom" aria-hidden="true" />
                                {{ permissionText(number) }}
                            </p>
                        </li>
                    </ul>

                    <p v-if="!state.numbers.length" class="rounded-lg bg-gray-50 p-3 text-sm text-gray-600">
                        {{ $t('danmark.settings.noNumbers') }}
                    </p>

                    <div class="rounded-lg border border-gray-200 p-3 space-y-3" v-if="canEdit && (state.editingUuid || free > 0)">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div class="space-y-1">
                                <FormLabel for="provider_id" :label="$t('danmark.settings.providerId')" />
                                <FormTextField id="provider_id" name="provider_id" v-model="state.form.provider_id"
                                    :placeholder="$t('danmark.settings.providerIdPlaceholder')" />
                            </div>
                            <div class="space-y-1">
                                <FormLabel for="provider_name" :label="$t('danmark.settings.name')" />
                                <FormTextField id="provider_name" name="provider_name" v-model="state.form.name"
                                    :placeholder="$t('danmark.settings.namePlaceholder')" />
                            </div>
                            <div class="space-y-1 sm:col-span-2">
                                <FormLabel for="provider_user" :label="$t('danmark.settings.practitioner')" />
                                <FormSelect id="provider_user" :options="staffOptions" searchable v-model="state.form.user_uuid"
                                    :placeholder="$t('danmark.settings.practitionerPlaceholder')" />
                                <p class="text-xs text-gray-500">{{ $t('danmark.settings.practitionerHelp') }}</p>
                            </div>
                        </div>
                        <label class="flex items-center gap-2 text-sm text-gray-700" v-if="state.numbers.length">
                            <input type="checkbox" class="h-4 w-4 rounded border-gray-300 text-primary" v-model="state.form.is_default" />
                            {{ $t('danmark.settings.makeDefault') }}
                        </label>
                        <div class="flex justify-end gap-2">
                            <FormButton buttonStyle="action" buttonSize="xs" v-if="state.editingUuid" @click="resetForm">
                                {{ $t('cancel') }}
                            </FormButton>
                            <FormButton buttonStyle="primary" buttonSize="xs" @click="saveNumber"
                                :disabled="state.isBusy || !state.form.provider_id.trim()">
                                {{ state.editingUuid ? $t('save') : $t('danmark.settings.add') }}
                            </FormButton>
                        </div>
                    </div>

                    <p v-if="canEdit && !state.editingUuid && free === 0 && state.numbers.length"
                        class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                        {{ $t('danmark.settings.noneFree') }}
                    </p>
                    <p class="text-xs text-gray-500">{{ $t('danmark.settings.approveHelp') }}</p>
                </div>

                <div class="bg-white shadow-sm ring-1 ring-gray-900/5 rounded-lg p-5 space-y-4">
                    <h3 class="text-sm font-semibold text-gray-900">{{ $t('danmark.settings.sendingTitle') }}</h3>

                    <div class="flex items-start justify-between gap-4">
                        <div>
                            <p class="text-sm font-medium text-gray-900">{{ $t('danmark.settings.autoSubmit') }}</p>
                            <p class="text-xs text-gray-500 max-w-sm">{{ $t('danmark.settings.autoSubmitHelp') }}</p>
                        </div>
                        <FormSwitch :value="state.form.settings.auto_submit" :disabled="!canEdit" :label="$t('danmark.settings.autoSubmit')"
                            @toggleSwitch="canEdit && (state.form.settings.auto_submit = !state.form.settings.auto_submit)" />
                    </div>

                    <div class="flex items-start justify-between gap-4 border-t border-gray-100 pt-4">
                        <div>
                            <p class="text-sm font-medium text-gray-900">{{ $t('danmark.settings.paymentByProvider') }}</p>
                            <p class="text-xs text-gray-500 max-w-sm">{{ $t('danmark.settings.paymentByProviderHelp') }}</p>
                        </div>
                        <FormSwitch :value="state.form.settings.payment_by_provider" :disabled="!canEdit" :label="$t('danmark.settings.paymentByProvider')"
                            @toggleSwitch="canEdit && (state.form.settings.payment_by_provider = !state.form.settings.payment_by_provider)" />
                    </div>

                    <div class="flex items-start justify-between gap-4 border-t border-gray-100 pt-4" v-if="!state.form.settings.payment_by_provider">
                        <div>
                            <p class="text-sm font-medium text-gray-900">{{ $t('danmark.settings.useGrant') }}</p>
                            <p class="text-xs text-gray-500 max-w-sm">{{ $t('danmark.settings.useGrantHelp') }}</p>
                        </div>
                        <FormSwitch :value="state.form.settings.use_grant" :disabled="!canEdit" :label="$t('danmark.settings.useGrant')"
                            @toggleSwitch="canEdit && (state.form.settings.use_grant = !state.form.settings.use_grant)" />
                    </div>

                    <p class="rounded-lg bg-gray-50 p-3 text-xs text-gray-600">{{ $t('danmark.settings.servicesHint') }}</p>

                    <div class="flex justify-end" v-if="canEdit">
                        <FormButton buttonStyle="primary" buttonSize="xs" @click="saveSettings" :disabled="state.isBusy">
                            {{ $t('save') }}
                        </FormButton>
                    </div>
                </div>
            </div>
        </LoadingSpinner>

        <DialogConfirmation :isModalOpen="!!state.deleting"
            :message="$t('danmark.settings.confirmDelete', { number: state.deleting?.provider_id })"
            @close="state.deleting = null" @confirm="remove" />
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { danmarkService } from '@/components/api/user/DanmarkService'
import { useAlert } from '@/composables/alert'
import { useI18n } from 'vue-i18n'

const { successAlert } = useAlert()
const { isAtLeast } = usePermissions()
const { t } = useI18n()

const canEdit = computed(() => isAtLeast('Admin'))

function emptyNumber() {
    return { provider_id: '', name: '', user_uuid: null as string | null, is_default: false }
}

const state = reactive({
    numbers: [] as any[],
    staff: [] as any[],
    licences: { total: 0, used: 0 },
    connected: false,
    form: {
        ...emptyNumber(),
        settings: { payment_by_provider: false, use_grant: false, auto_submit: false },
    },
    editingUuid: null as string | null,
    deleting: null as any,
    isPageLoading: true,
    isBusy: false,
    error: '',
})

const free = computed(() => Math.max(state.licences.total - state.licences.used, 0))
const staffOptions = computed(() => state.staff.map((staff: any) => ({ value: staff.uuid, label: staff.name })))

// Three answers per number: not asked yet, approved, or not approved in d-service.
function permissionText(number: any): string {
    if (number.permission_ok === true) {
        return t('danmark.settings.permissionOk', { date: moment.utc(number.permission_checked_at).local().format('DD.MM.YYYY HH:mm') })
    }
    if (number.permission_ok === false) return t('danmark.settings.permissionMissing')

    return t('danmark.settings.permissionUnknown')
}
const permissionTone = (number: any) => number.permission_ok === true ? 'text-green-700'
    : number.permission_ok === false ? 'text-red-700' : 'text-gray-500'
const permissionIcon = (number: any) => number.permission_ok === true ? 'ph:check-circle'
    : number.permission_ok === false ? 'ph:warning-circle' : 'ph:question'

function apply(response: any, keepForm = false) {
    const data = response?.data || {}
    state.numbers = data.provider_numbers || []
    state.staff = data.staff || []
    state.licences = data.licences || { total: 0, used: 0 }
    state.connected = !!data.connected
    if (!keepForm) {
        state.form.settings = {
            payment_by_provider: !!data.settings?.payment_by_provider,
            use_grant: !!data.settings?.use_grant,
            auto_submit: !!data.settings?.auto_submit,
        }
    }
}

function resetForm() {
    Object.assign(state.form, emptyNumber())
    state.editingUuid = null
}

function startEdit(number: any) {
    Object.assign(state.form, {
        provider_id: number.provider_id,
        name: number.name || '',
        user_uuid: number.user?.uuid || null,
        is_default: number.is_default,
    })
    state.editingUuid = number.uuid
}

async function act(action: () => Promise<any>, message?: string, keepForm = true) {
    state.isBusy = true
    state.error = ''
    try {
        apply(await action(), keepForm)
        if (message) successAlert(`${t('alert.success')}!`, `${message}.`)
        return true
    } catch (error: any) {
        state.error = error?.message || ''
        return false
    } finally {
        state.isBusy = false
    }
}

async function load() {
    await act(() => danmarkService.getSettings(), undefined, false)
    state.isPageLoading = false
}

async function saveNumber() {
    const payload = {
        provider_id: state.form.provider_id,
        name: state.form.name || null,
        user_uuid: state.form.user_uuid || null,
        is_default: state.form.is_default,
    }
    const ok = await act(() => state.editingUuid
        ? danmarkService.updateProviderNumber(state.editingUuid, payload)
        : danmarkService.createProviderNumber(payload), t('danmark.settings.numberSaved'))
    if (ok) resetForm()
}

async function remove() {
    const number = state.deleting
    state.deleting = null
    if (number) await act(() => danmarkService.deleteProviderNumber(number.uuid))
}

const check = (number: any) => act(() => danmarkService.checkPermission(number.uuid))

const saveSettings = () => act(() => danmarkService.updateSettings(state.form.settings), t('danmark.settings.saved'))

onMounted(() => load())
</script>
