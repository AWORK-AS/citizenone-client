<template>
    <form @submit.prevent="submitForm()">
        <Alert type="danger" :text="props?.error?.message"
            v-if="props.error?.message && props.error.message.length > 0" />
        <div class="space-y-3">
            <div class="space-y-1">
                <FormLabel for="title" :label="$t('reminders.form.title')" />
                <FormTextField id="title" name="title" :placeholder="$t('reminders.form.title')"
                    v-model="state.formReminder.title" />
                <FormError :error="v$?.formReminder?.title?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.title?.[0]" />
            </div>
            <div class="space-y-1">
                <p class="text-sm text-gray-600">
                    {{ $t('reminders.form.dueDate') }}
                </p>
                <FormDateTimeField id="date_time" name="date_time" :placeholder="$t('reminders.form.dueDate')"
                    v-model="state.formReminder.date_time" />
                <FormError :error="v$?.formReminder?.date_time?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.date_time?.[0]" />
            </div>
            <div class="space-y-1">
                <p class="text-sm text-gray-600">
                    {{ $t('reminders.form.repeat.repeat') }}
                </p>
                <FormSelect id="repeat" :options="state.options.repeat" v-model="state.formReminder.repeat" />
            </div>
            <!-- Roadmap #443: a custom rule ("every 3rd day") and an end date. -->
            <div v-if="state.formReminder.repeat === 'custom'" class="grid grid-cols-2 gap-3" data-testid="reminder-custom-repeat">
                <div class="space-y-1">
                    <p class="text-sm text-gray-600">{{ $t('reminders.form.repeat.frequency') }}</p>
                    <FormSelect id="repeat_frequency" :options="state.options.frequency"
                        v-model="state.formReminder.repeat_frequency" />
                    <FormError :error="repeatError('repeat_frequency')" />
                    <FormError :error="props?.error?.errors?.repeat_frequency?.[0]" />
                </div>
                <div class="space-y-1" data-testid="reminder-repeat-interval">
                    <p class="text-sm text-gray-600">{{ $t('reminders.form.repeat.every') }}</p>
                    <FormNumberField name="repeat_interval" :min="1" placeholder="1"
                        v-model="state.formReminder.repeat_interval" />
                    <FormError :error="repeatError('repeat_interval')" />
                    <FormError :error="props?.error?.errors?.repeat_interval?.[0]" />
                </div>
                <p v-if="customSummary" class="col-span-2 text-sm text-primary" data-testid="reminder-repeat-summary">
                    {{ customSummary }}
                </p>
            </div>
            <div v-if="state.formReminder.repeat && state.formReminder.repeat !== 'never'" class="grid grid-cols-2 gap-3"
                data-testid="reminder-end-repeat">
                <div class="space-y-1">
                    <p class="text-sm text-gray-600">{{ $t('reminders.form.repeat.endRepeat') }}</p>
                    <FormSelect id="end_repeat" :options="state.options.endRepeat" v-model="state.formReminder.end_repeat" />
                </div>
                <div v-if="state.formReminder.end_repeat === 'on_date'" class="space-y-1">
                    <p class="text-sm text-gray-600">{{ $t('reminders.form.repeat.endDate') }}</p>
                    <FormDateField id="repeat_until" name="repeat_until" :placeholder="$t('reminders.form.repeat.endDate')"
                        :minDate="String(state.formReminder.date_time ?? '').slice(0, 10) || undefined"
                        v-model="state.formReminder.repeat_until" />
                    <FormError :error="repeatError('repeat_until')" />
                    <FormError :error="props?.error?.errors?.repeat_until?.[0]" />
                </div>
            </div>
            <div class="space-y-1" v-if="isAtLeast('Manager')">
                <p class="text-sm text-gray-600">
                    {{ $t('reminders.assignees') }}
                </p>
                <FormSelectMultiple id="pages" :options="state.options.employees"
                    v-model="state.formReminder.employee" />
                <FormError :error="v$?.formReminder?.employee?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.employee_uuid?.[0]" />
            </div>
            <div class="space-y-1">
                <p class="text-sm text-gray-600">
                    {{ tt('reminders.form.citizen') }}
                </p>
                <p v-if="isCitizenHidden" class="text-sm text-gray-500">
                    {{ tt('reminders.form.citizenHidden') }}
                </p>
                <template v-else>
                    <FormSelect id="citizen_uuid" :options="state.options.citizens" :searchable="true"
                        :canClear="true" :canDeselect="true" :placeholder="tt('reminders.form.choose')"
                        v-model="state.formReminder.citizen_uuid" />
                    <p class="text-xs text-gray-500">{{ tt('reminders.form.citizenHelp') }}</p>
                </template>
                <FormError :error="props?.error?.errors?.citizen_uuid?.[0]" />
            </div>
            <div class="space-y-1">
                <p class="text-sm text-gray-600">
                    {{ $t('reminders.notes') }}
                </p>
                <ckeditor :editor="editor" v-model="state.formReminder.notes" :config="editorStatusConfig"></ckeditor>
                <FormError :error="v$?.formReminder?.notes?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.notes?.[0]" />
            </div>
        </div>
        <div class="mt-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormButton type="button" buttonStyle="cancel" @click="emit('closeModal')">
                    {{ $t('cancel') }}
                </FormButton>
                <FormButton type="submit" buttonStyle="primary" class="w-full">
                    {{ props.formType === 'create' ? $t('save') :
                        $t('update') }}
                </FormButton>
            </div>
        </div>
    </form>
</template>

<script setup lang="ts">
import ClassicEditor from '@/utils/editor'
import { useVuelidate } from "@vuelidate/core"
import { required, helpers } from '@vuelidate/validators'
import { useI18n } from "vue-i18n"
import { userService } from '@/components/api/user/UserService'
import { citizenService } from '@/components/api/user/CitizenService'
import { useTerminology } from '@/composables/useTerminology'
import type { Error } from '@/types'
import { useDepartmentStore } from '@/store/department'
import { useUserStore } from '@/store/user'
import { usePermissions } from '@/composables/usePermissions'
import { REPEAT_FREQUENCIES, repeatErrors, repeatSummary } from '@/utils/reminderRepeat'

const { isAtLeast } = usePermissions()
const { tt } = useTerminology()

const props = defineProps({
    error: {
        type: Object,
        required: false,
    },
    formType: {
        type: String,
        required: true,
    },
    selectedReminder: {
        type: Object,
        required: true,
    },
})
const emit = defineEmits(['closeModal', 'submitForm'])
const { t } = useI18n()
const departmentStore = useDepartmentStore()
const userStore = useUserStore() as any
const editor = ref(ClassicEditor)
const editorStatusConfig = ref({
    toolbar: ['undo', 'redo', 'heading', '|', 'bold', 'italic', 'link', 'bulletedList', 'numberedList', 'blockQuote'],
    heading: {
        options: [
            { model: 'paragraph', title: 'Paragraph', class: 'ck-heading_paragraph' },
            { model: 'heading1', view: 'h1', title: 'Heading 1', class: 'ck-heading_heading1' },
            { model: 'heading2', view: 'h2', title: 'Heading 2', class: 'ck-heading_heading2' },
            { model: 'heading3', view: 'h3', title: 'Heading 3', class: 'ck-heading_heading3' },
            { model: 'heading4', view: 'h4', title: 'Heading 4', class: 'ck-heading_heading4' },
            { model: 'heading5', view: 'h5', title: 'Heading 5', class: 'ck-heading_heading5' },
            { model: 'heading6', view: 'h6', title: 'Heading 6', class: 'ck-heading_heading6' },
        ]
    },
    height: 500
}) as any

const state = reactive({
    error: {} as Error,
    isTableLoading: false,
    sortData: {
        sortField: 'id',
        sortOrder: 'descend',
    },
    formReminder: {
        title: '',
        date_time: '',
        notes: '',
        repeat: '',
        repeat_frequency: null,
        repeat_interval: '',
        end_repeat: 'never',
        repeat_until: '',
        employee: [],
        citizen_uuid: null,
    } as any,
    // The repeat errors show once Save has been pressed.
    showRepeatErrors: false,
    options: {
        repeat: [
            { value: 'never', label: `${t('reminders.form.repeat.never')}` },
            { value: 'daily', label: `${t('reminders.form.repeat.daily')}` },
            { value: 'weekdays', label: `${t('reminders.form.repeat.weekdays')}` },
            { value: 'weekends', label: `${t('reminders.form.repeat.weekends')}` },
            { value: 'weekly', label: `${t('reminders.form.repeat.weekly')}` },
            { value: 'biweekly', label: `${t('reminders.form.repeat.biWeekly')}` },
            { value: 'monthly', label: `${t('reminders.form.repeat.monthly')}` },
            { value: 'every_three_months', label: `${t('reminders.form.repeat.everyThreeMonths')}` },
            { value: 'every_six_months', label: `${t('reminders.form.repeat.everySixMonths')}` },
            { value: 'yearly', label: `${t('reminders.form.repeat.yearly')}` },
            { value: 'custom', label: `${t('reminders.form.repeat.custom')}` },
        ],
        frequency: REPEAT_FREQUENCIES.map((f) => ({ value: f, label: t(`reminders.form.repeat.frequencies.${f}`) })),
        endRepeat: [
            { value: 'never', label: t('reminders.form.repeat.endNever') },
            { value: 'on_date', label: t('reminders.form.repeat.endOnDate') },
        ],
        employees: [],
        citizens: [] as any[],
    },
})

// Linked to a citizen this user may not see: the picker is left out, and the
// field is not sent, so saving keeps the link someone else made.
const isCitizenHidden = computed(() => props.selectedReminder?.citizen?.is_hidden === true)

onMounted(() => {
    fetchAllEmployees()
    if (!isCitizenHidden.value) {
        fetchCitizens()
    }
    state.formReminder = {
        title: props.selectedReminder.title,
        date_time: props.selectedReminder.date_time,
        notes: props.selectedReminder.notes,
        repeat: props.selectedReminder.repeat,
        repeat_frequency: props.selectedReminder?.repeat_frequency ?? null,
        repeat_interval: props.selectedReminder?.repeat_interval != null ? String(props.selectedReminder.repeat_interval) : '',
        end_repeat: props.selectedReminder?.repeat_until ? 'on_date' : 'never',
        repeat_until: props.selectedReminder?.repeat_until ? String(props.selectedReminder.repeat_until).slice(0, 10) : '',
        employee: [],
        citizen_uuid: props.selectedReminder?.citizen?.uuid ?? null,
    }
    props.selectedReminder?.reminder_users?.forEach((reminderUser: any) => {
        state.formReminder.employee.push(reminderUser?.user?.uuid)
    })

    // The assignee picker is only shown to Manager+ (see template) - for
    // everyone else it's required by validation but never rendered, which
    // silently blocked Save entirely. Default new reminders to the current
    // user so non-managers (who can only ever assign themselves) can submit,
    // matching what submitForm() already force-adds for everyone regardless.
    if (props.formType === 'create' && state.formReminder.employee.length === 0 && userStore.getUser?.uuid) {
        state.formReminder.employee.push(userStore.getUser.uuid)
    }
})

async function fetchAllEmployees() {
    state.error = {}
    state.isTableLoading = true
    try {
        const params = {
            department: departmentStore.getSelectedDepartmentName
        }
        const response = await userService.getAllUsers(params)
        if (response) {
            state.options.employees = response
            let options: any = []
            response.data?.forEach(
                (item: any) => options.push({
                    value: item.uuid,
                    label: item.firstname + " " + (item.lastname ? item.lastname : ''),
                })
            )
            state.options.employees = options
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

async function fetchCitizens() {
    try {
        const response = await citizenService.getAllCitizens({
            department: departmentStore.getSelectedDepartmentName
        })
        state.options.citizens = (response?.data ?? [])
            .filter((citizen: any) => citizen?.uuid && citizen.uuid !== 'all-citizens')
            .map((citizen: any) => ({
                value: citizen.uuid,
                label: `${citizen.firstname ?? ''} ${citizen.lastname ?? ''}`.trim(),
            }))
    } catch (error: any) {
        state.error = error
    }
}

const rules = computed(() => {
    return {
        formReminder: {
            title: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
            date_time: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
            employee: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
            notes: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
        },
    }
})

const v$ = useVuelidate(rules, state)

const currentRepeatErrors = computed(() => repeatErrors(state.formReminder))
function repeatError(field: 'repeat_frequency' | 'repeat_interval' | 'repeat_until'): string | undefined {
    const key = state.showRepeatErrors ? currentRepeatErrors.value[field] : undefined
    return key ? `${t(key)}${key.startsWith('validation.') ? '.' : ''}` : undefined
}
const customSummary = computed(() => repeatSummary(state.formReminder, (key, named, plural) =>
    plural === undefined ? t(key, named ?? {}) : t(key, named ?? {}, plural)))

function submitForm() {
    v$.value.$validate()
    state.showRepeatErrors = true
    if (!v$.value.$error && Object.keys(currentRepeatErrors.value).length === 0) {
        const currentUserUuid = userStore.getUser?.uuid
        if (currentUserUuid && !state.formReminder.employee.includes(currentUserUuid)) {
            state.formReminder.employee = [...state.formReminder.employee, currentUserUuid]
        }
        emit('submitForm', { ...state.formReminder, citizenHidden: isCitizenHidden.value })
    }
}
</script>
