<template>
    <Modal size="sm" :title="props.shift ? $t('myShifts.form.moveTitle') : $t('myShifts.form.newTitle')"
        :show="props.isModalOpen" @close="closeModal">
        <template #modal-body>
            <LoadingSpinner :isActive="state.isLoading">
                <form @submit.prevent="submitForm" class="mt-4" id="formOwnShift">
                    <Alert type="danger" :text="state.error?.message" v-if="state.error?.message" />
                    <div class="space-y-3">
                        <template v-if="!props.shift">
                            <div class="space-y-1">
                                <FormLabel for="own_shift_citizen" :label="$t('myShifts.form.citizen')" />
                                <FormSelect id="own_shift_citizen" name="own_shift_citizen"
                                    :options="citizenOptions" v-model="state.form.citizen_uuid" />
                                <p v-if="!state.isLoading && !citizenOptions.length" class="text-xs text-gray-500">
                                    {{ $t('myShifts.form.noCitizens') }}
                                </p>
                                <FormError :error="v$?.form?.citizen_uuid?.$errors[0]?.$message.toString()" />
                                <FormError :error="state.error?.errors?.citizen_uuid?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabel for="own_shift_type" :label="$t('myShifts.form.shiftType')" />
                                <FormSelect id="own_shift_type" name="own_shift_type"
                                    :options="shiftTypeOptions" v-model="state.form.shift_type_uuid" />
                                <FormError :error="v$?.form?.shift_type_uuid?.$errors[0]?.$message.toString()" />
                                <FormError :error="state.error?.errors?.shift_type_uuid?.[0]" />
                            </div>
                        </template>
                        <p v-else class="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                            {{ props.shift.citizens?.map((c: any) => c.name).join(', ') }}
                        </p>
                        <div class="space-y-1">
                            <FormLabel for="own_shift_date" :label="$t('myShifts.form.date')" />
                            <FormDateField id="own_shift_date" name="own_shift_date" :minDate="today"
                                v-model="state.form.date" />
                            <FormError :error="v$?.form?.date?.$errors[0]?.$message.toString()" />
                            <FormError :error="state.error?.errors?.date_time_start?.[0]" />
                        </div>
                        <div class="grid grid-cols-2 gap-3">
                            <div class="space-y-1">
                                <FormLabel for="own_shift_time_in" :label="$t('myShifts.form.timeIn')" />
                                <FormTimeField id="own_shift_time_in" name="own_shift_time_in" v-model="state.form.time_in" />
                                <FormError :error="v$?.form?.time_in?.$errors[0]?.$message.toString()" />
                            </div>
                            <div class="space-y-1">
                                <FormLabel for="own_shift_time_out" :label="$t('myShifts.form.timeOut')" />
                                <FormTimeField id="own_shift_time_out" name="own_shift_time_out" v-model="state.form.time_out" />
                                <FormError :error="v$?.form?.time_out?.$errors[0]?.$message.toString()" />
                                <FormError :error="state.error?.errors?.date_time_end?.[0]" />
                            </div>
                        </div>
                        <p v-if="endsNextDay" class="text-xs text-gray-500">{{ $t('myShifts.form.endsNextDay') }}</p>
                        <div v-if="!props.shift" class="space-y-1">
                            <FormLabel for="own_shift_note" :label="$t('myShifts.form.note')" />
                            <FormTextArea id="own_shift_note" name="own_shift_note" v-model="state.form.note" />
                            <FormError :error="state.error?.errors?.note?.[0]" />
                        </div>
                        <p class="flex items-start gap-2 text-xs text-gray-500">
                            <Icon name="ph:info" class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                            {{ $t('myShifts.form.adminsTold') }}
                        </p>
                    </div>
                    <div class="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2">
                        <FormButton type="button" buttonStyle="cancel" @click="closeModal" :disabled="state.isSaving">
                            {{ $t('cancel') }}
                        </FormButton>
                        <FormButton type="submit" buttonStyle="primary" :disabled="state.isSaving">
                            {{ props.shift ? $t('myShifts.form.move') : $t('myShifts.form.create') }}
                        </FormButton>
                    </div>
                </form>
            </LoadingSpinner>
        </template>
    </Modal>
</template>

<script setup lang="ts">
import moment from 'moment'
import { useVuelidate } from '@vuelidate/core'
import { required, helpers } from '@vuelidate/validators'
import { useI18n } from 'vue-i18n'
import { ownShiftService } from '@/components/api/user/OwnShiftService'
import { useAlert } from '@/composables/alert'

// AW-2026-11672: a new own shift on one of the employee's citizens, or a new time for one.
const props = defineProps({
    isModalOpen: { type: Boolean, required: true },
    // Set to move this shift (an entry from GET /my-shifts); unset to create one.
    shift: { type: Object, default: null },
})
const emit = defineEmits(['close', 'saved'])
const { t, locale } = useI18n()
const { successAlert } = useAlert()

const today = moment().format('YYYY-MM-DD')

const state = reactive({
    error: {} as any,
    isLoading: false,
    isSaving: false,
    options: { citizens: [] as any[], shiftTypes: [] as any[] },
    form: { citizen_uuid: '', shift_type_uuid: '', date: today, time_in: '08:00', time_out: '10:00', note: '' },
})

const citizenOptions = computed(() => state.options.citizens.map((c: any) => ({ value: c.uuid, label: `${c.firstname} ${c.lastname}`.trim() })))
const shiftTypeOptions = computed(() => state.options.shiftTypes.map((s: any) => ({ value: s.uuid, label: shiftTypeName(s) })))
const endsNextDay = computed(() => !!state.form.time_in && !!state.form.time_out && state.form.time_out <= state.form.time_in)

function shiftTypeName(type: any): string {
    const key = ({ en: 'en_name', no: 'no_name', sv: 'sv_name' } as Record<string, string>)[locale.value] ?? 'dk_name'
    return type?.[key] || type?.dk_name || type?.en_name || ''
}

const rules = computed(() => {
    const isRequired = helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required)
    return {
        form: {
            citizen_uuid: props.shift ? {} : { required: isRequired },
            shift_type_uuid: props.shift ? {} : { required: isRequired },
            date: { required: isRequired },
            time_in: { required: isRequired },
            time_out: { required: isRequired },
        },
    }
})
const v$ = useVuelidate(rules, state)

watch(() => props.isModalOpen, (open) => {
    if (!open) return
    state.error = {}
    v$.value.$reset()
    if (props.shift) {
        const start = moment(props.shift.date_time_start)
        const end = moment(props.shift.date_time_end)
        state.form.date = start.format('YYYY-MM-DD')
        state.form.time_in = start.format('HH:mm')
        state.form.time_out = end.format('HH:mm')
    } else {
        state.form = { citizen_uuid: '', shift_type_uuid: '', date: today, time_in: '08:00', time_out: '10:00', note: '' }
        fetchOptions()
    }
}, { immediate: true })

// Picking a shift type fills in its usual times.
watch(() => state.form.shift_type_uuid, (uuid) => {
    const type = state.options.shiftTypes.find((s: any) => s.uuid === uuid)
    if (type?.time_in) state.form.time_in = String(type.time_in).slice(0, 5)
    if (type?.time_out) state.form.time_out = String(type.time_out).slice(0, 5)
})

async function fetchOptions() {
    state.isLoading = true
    try {
        const response = await ownShiftService.getOptions()
        state.options.citizens = response?.data?.citizens ?? []
        state.options.shiftTypes = response?.data?.shift_types ?? []
        if (state.options.citizens.length === 1) state.form.citizen_uuid = state.options.citizens[0].uuid
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}

function closeModal() {
    if (state.isSaving) return
    emit('close')
}

function range() {
    const start = moment(`${state.form.date} ${state.form.time_in}`, 'YYYY-MM-DD HH:mm')
    const end = moment(`${state.form.date} ${state.form.time_out}`, 'YYYY-MM-DD HH:mm')
    // A night shift ends the next morning.
    if (!end.isAfter(start)) end.add(1, 'day')
    return { date_time_start: start.format('YYYY-MM-DD HH:mm:ss'), date_time_end: end.format('YYYY-MM-DD HH:mm:ss') }
}

async function submitForm() {
    state.error = {}
    v$.value.$validate()
    if (v$.value.$error) return

    state.isSaving = true
    try {
        const response = props.shift
            ? await ownShiftService.moveOwnShift(props.shift.uuid, range())
            : await ownShiftService.createOwnShift({
                citizen_uuid: state.form.citizen_uuid,
                shift_type_uuid: state.form.shift_type_uuid,
                note: state.form.note || null,
                ...range(),
            })
        if (response) {
            successAlert(`${t('alert.success')}!`, props.shift ? t('myShifts.alert.moved') : t('myShifts.alert.created'))
            state.isSaving = false
            emit('saved')
            emit('close')
            return
        }
    } catch (error: any) {
        state.error = error
    }
    state.isSaving = false
}
</script>
