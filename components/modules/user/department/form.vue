<template>
    <form @submit.prevent="submitForm()" class="mt-6 max-w-xl">
        <Alert type="danger" :text="props?.error?.message"
            v-if="props.error?.message && props.error.message.length > 0" />
        <div class="space-y-3">
            <div class="space-y-1">
                <FormLabel for="name" :label="$t('departments.form.name')" />
                <FormTextField id="name" name="name" :placeholder="$t('departments.form.name')"
                    v-model="state.formDepartment.name" />
                <FormError :error="v$?.formDepartment?.name?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.name?.[0]" />
            </div>
            <div class="space-y-1">
                <FormLabel for="shift_type_uuid" :label="$t('departments.form.shiftTypes')" />
                <FormSelectMultiple id="shift_type_uuid" :options="state.options.shifts"
                    v-model="state.formDepartment.shift_type_uuid" />
                <FormError :error="v$?.formDepartment?.shift_type_uuid?.$errors[0]?.$message.toString()" />
                <FormError :error="state?.error?.errors?.shift_type_uuid?.[0]" />
            </div>
            <div class="space-y-1 flex items-center gap-x-1">
                <FormLabel for="color" :label="$t('departments.form.color')" />
                <FormColorPicker id="color" v-model="state.formDepartment.color" />
                <FormError :error="v$?.formDepartment?.color?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.color?.[0]" />
            </div>
            <!-- A dental chain runs one clinic per department, and the patient
                 portal shows the clinic's own address and phone. -->
            <div class="space-y-3" v-if="isDentalClinic">
                <div class="space-y-1">
                    <FormLabel for="street" :label="$t('departments.form.street')" />
                    <FormTextField id="street" name="street" :placeholder="$t('departments.form.street')"
                        v-model="state.formDepartment.street" />
                    <FormError :error="props?.error?.errors?.street?.[0]" />
                </div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div class="space-y-1">
                        <FormLabel for="post_code" :label="$t('departments.form.postCode')" />
                        <FormTextField id="post_code" name="post_code" :placeholder="$t('departments.form.postCode')"
                            v-model="state.formDepartment.post_code" />
                        <FormError :error="props?.error?.errors?.post_code?.[0]" />
                    </div>
                    <div class="space-y-1">
                        <FormLabel for="city" :label="$t('departments.form.city')" />
                        <FormTextField id="city" name="city" :placeholder="$t('departments.form.city')"
                            v-model="state.formDepartment.city" />
                        <FormError :error="props?.error?.errors?.city?.[0]" />
                    </div>
                </div>
                <div class="space-y-1">
                    <FormLabel for="phone" :label="$t('departments.form.phone')" />
                    <FormTextField id="phone" name="phone" :placeholder="$t('departments.form.phone')"
                        v-model="state.formDepartment.phone" />
                    <p class="text-xs text-gray-400">{{ $t('departments.form.clinicAddressHint') }}</p>
                    <FormError :error="props?.error?.errors?.phone?.[0]" />
                </div>
            </div>
            <!-- Roadmap #252: a department can have its own place for the forecast. -->
            <div class="space-y-1" v-if="userStore.getUser?.company?.weather_enabled === true" data-testid="department-weather-place">
                <FormLabel for="department-weather-place" :label="$t('weatherForecast.departmentPlace')" />
                <FormAddressAutocomplete id="department-weather-place" name="department-weather-place"
                    :modelValue="state.formDepartment.weather_place ?? ''"
                    :coords="state.formDepartment.weather_latitude !== null ? { lat: state.formDepartment.weather_latitude, lng: state.formDepartment.weather_longitude } : null"
                    :showConfirmation="true"
                    @update:modelValue="(value: string) => state.formDepartment.weather_place = value"
                    @select="(place: any) => { state.formDepartment.weather_latitude = place.lat; state.formDepartment.weather_longitude = place.lng }"
                    @clear="state.formDepartment.weather_latitude = null; state.formDepartment.weather_longitude = null" />
                <p class="text-xs text-gray-400">{{ $t('weatherForecast.departmentPlaceHint') }}</p>
                <FormError :error="props?.error?.errors?.weather_place?.[0] ?? props?.error?.errors?.weather_latitude?.[0]" />
            </div>
            <div class="space-y-1" v-if="userStore.getUser?.is_extended_duty_schedule_active">
                <FormLabel for="minimum_staff_count" :label="$t('departments.form.minimumStaffCount')" />
                <FormNumberField id="minimum_staff_count" name="minimum_staff_count" :min="0"
                    :placeholder="$t('departments.form.minimumStaffCount')"
                    v-model="state.formDepartment.minimum_staff_count" />
                <p class="text-xs text-gray-400">{{ $t('departments.form.minimumStaffCountHint') }}</p>
                <FormError :error="props?.error?.errors?.minimum_staff_count?.[0]" />
            </div>
        </div>
        <div class="mt-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormButton type="button" buttonStyle="cancel" @click="navigateTo('/settings/departments')">
                    {{ $t('cancel') }}
                </FormButton>
                <FormButton type="submit" buttonStyle="primary">
                    {{ props.formType === 'create' ? $t('save') :
                        $t('update') }}
                </FormButton>
            </div>
        </div>
    </form>
</template>

<script setup lang="ts">
import { shiftService } from '@/components/api/user/ShiftService'
import { useVuelidate } from "@vuelidate/core"
import { required, helpers } from '@vuelidate/validators'
import { useUserStore } from '@/store/user'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'

const userStore = useUserStore() as any

// Clinic details only make sense for dental clinics, where a department is a
// clinic. Same rule as the other dental features.
const isDentalClinic = computed(() => {
    const industry = userStore.getUser?.company?.industry

    return industry?.system_name === 'dental' || industry?.en_name === 'Dentists and dental hygienists'
})

const props = defineProps({
    error: {
        type: Object,
        required: false,
    },
    formType: {
        type: String,
        required: true,
    },
    selectedDepartment: {
        type: Object,
        required: false,
    },
})
const emit = defineEmits(['isPageLoading', 'submitForm'])
const { t } = useI18n()
const language = useI18n()

const state = reactive({
    error: {} as Error,
    formDepartment: {
        name: '',
        shift_type_uuid: [],
        color: '#000000',
        street: '',
        post_code: '',
        city: '',
        phone: '',
        minimum_staff_count: '',
        weather_place: '',
        weather_latitude: null,
        weather_longitude: null,
    } as any,
    options: {
        shifts: [] as any,
    },
})

watch(() => props.selectedDepartment, (newValue: any) => {
    if (newValue != null) {
        state.formDepartment = {
            name: newValue.name,
            shift_type_uuid: newValue.shift_type_uuid,
            color: newValue.color,
            street: newValue.street ?? '',
            post_code: newValue.post_code ?? '',
            city: newValue.city ?? '',
            phone: newValue.phone ?? '',
            minimum_staff_count: newValue.minimum_staff_count ?? '',
            weather_place: newValue.weather_place ?? '',
            weather_latitude: newValue.weather_latitude ?? null,
            weather_longitude: newValue.weather_longitude ?? null,
        }
    }
})

onMounted(() => {
    fetchAllShifts()
})

const rules = computed(() => {
    return {
        formDepartment: {
            name: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
        },
    }
})

const v$ = useVuelidate(rules, state)

function submitForm() {
    state.error = {}
    v$.value.$validate()
    if (!v$.value.$error) {
        emit('submitForm', state.formDepartment)
    }
}

async function fetchAllShifts() {
    state.error = {}
    emit('isPageLoading', true)
    try {
        const params = {}
        const response = await shiftService.getAllShifts(params)
        if (response?.data) {
            let options: any = []
            response.data.forEach(
                (shift: any) => options.push({
                    value: shift?.uuid,
                    label: language.locale.value === 'en' ? shift?.en_name :
                        language.locale.value === 'no' ? shift?.no_name :
                            language.locale.value === 'sv' ? shift?.sv_name :
                                shift?.dk_name,
                })
            )
            state.options.shifts = options
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}
</script>