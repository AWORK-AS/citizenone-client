<template>
    <div>
        <Modal size="xs" :title="$t('dutySchedules.draft.publish')" :show="props.isModalOpen" @close="closeModal">
            <template #modal-body>
                <div class="flex flex-col items-center space-y-4 py-6" v-if="state.isPublished">
                    <div class="w-14 h-14 rounded-full flex items-center justify-center"
                        :class="publishedCount > 0 ? 'bg-green-100' : 'bg-yellow-100'">
                        <Icon :name="publishedCount > 0 ? 'ph:check-bold' : 'ph:warning-bold'" class="w-7 h-7"
                            :class="publishedCount > 0 ? 'text-green-600' : 'text-yellow-600'" />
                    </div>
                    <div class="text-center space-y-2">
                        <template v-if="publishedCount > 0">
                            <p class="text-base font-semibold text-gray-800">{{ $t('dutySchedules.draft.alert.successfullyPublished') }}</p>
                            <p class="text-sm text-gray-600" v-if="state.summary?.published_date_start">
                                {{ $t('dutySchedules.draft.alert.publishedSummary', {
                                    count: publishedCount,
                                    employees: state.summary?.employees ?? 0,
                                    start: formatDate(state.summary?.published_date_start),
                                    end: formatDate(state.summary?.published_date_end),
                                }) }}
                            </p>
                        </template>
                        <p class="text-base font-semibold text-gray-800" v-else>{{ $t('dutySchedules.draft.alert.nothingPublished') }}</p>
                        <p class="text-sm text-gray-600" v-if="state.summary?.already_live > 0">
                            {{ $t('dutySchedules.draft.alert.alreadyLiveSummary', { count: state.summary.already_live }) }}
                        </p>
                    </div>
                    <Alert type="warning" class="w-full" v-if="state.summary?.remaining?.count > 0"
                        :text="$t('dutySchedules.draft.alert.remainingDrafts', {
                            count: state.summary.remaining.count,
                            start: formatDate(state.summary.remaining.date_start),
                            end: formatDate(state.summary.remaining.date_end),
                        })" />
                    <FormButton type="button" buttonStyle="cancel" class="w-full" data-testid="show-remaining-drafts"
                        v-if="state.summary?.remaining?.count > 0 && state.summary.remaining.date_start"
                        @click="emit('showDrafts', state.summary.remaining.date_start)">
                        {{ $t('dutySchedules.draft.alert.showRemaining') }}
                    </FormButton>
                    <FormButton buttonStyle="primary" class="w-full mt-2" @click="navigateTo('/schedules')">
                        {{ $t('dutySchedules.draft.backToPublished') }}
                    </FormButton>
                </div>
                <LoadingSpinner :isActive="state.isPageLoading" v-else-if="!state.isPublishing">
                    <div class="space-y-3">
                        <Alert type="danger" :text="state?.error?.message"
                            v-if="state.error?.message && state.error.message.length > 0" />
                        <form @submit.prevent="handleDownload()" id="formPublish">
                            <div class="space-y-3">
                                <div class="space-y-1">
                                    <FormLabel for="date" :label="$t('dutySchedules.download.date')" />
                                    <FormDateRangeField id="date" name="date_range"
                                        :placeholder="$t('citizens.citizenJournals.filter.filterDate')"
                                        v-model="state.filter.date_range" />
                                    <FormError :error="v$?.filter.date_range?.$errors[0]?.$message.toString()" />
                                </div>
                                <div class="space-y-1">
                                    <div class="flex justify-between items-center py-0.5">
                                        <p class="text-sm text-gray-600">
                                            {{ customPagesStore.getCustomPagesName?.department ??
                                                $t('dutySchedules.download.department') }}
                                        </p>
                                        <span class="text-xs cursor-pointer text-tertiary hover:text-tertiary-800"
                                            @click="state.modal.isAddDepartmentOpen = true">
                                            {{ $t('departments.addNewDepartment') }}
                                        </span>
                                    </div>
                                    <FormSelectMultiple id="departments" :options="state.options.departments"
                                        v-model="state.formPublish.departments" />
                                    <FormError :error="v$?.formPublish?.departments?.$errors[0]?.$message.toString()" />
                                    <FormError :error="state?.error?.errors?.departments_uuid?.[0]" />
                                </div>
                                <div class="space-y-1">
                                    <FormLabel for="employees" :label="$t('dutySchedules.draft.publishEmployees.label')" />
                                    <FormSelectMultiple id="employees" :options="state.options.employees"
                                        v-model="state.formPublish.employees" />
                                    <p class="text-xs text-gray-500">{{ $t('dutySchedules.draft.publishEmployees.hint') }}</p>
                                    <FormError :error="state?.error?.errors?.user_uuid?.[0]" />
                                </div>
                            </div>
                            <div class="mt-6">
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <FormButton type="button" buttonStyle="cancel" @click="closeModal" :disabled="state.isPublishing">
                                        {{ $t('cancel') }}
                                    </FormButton>
                                    <FormButton type="submit" buttonStyle="primary" class="w-full" :disabled="state.isPublishing">
                                        {{ $t('dutySchedules.draft.publish') }}
                                    </FormButton>
                                </div>
                            </div>
                        </form>
                    </div>
                </LoadingSpinner>
                <div class="flex flex-col items-center space-y-4 py-6" v-else>
                    <svg class="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none"
                        viewBox="0 0 24 24">
                        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4">
                        </circle>
                        <path class="opacity-75" fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z">
                        </path>
                    </svg>
                    <p class="text-sm text-gray-600">{{ $t('dutySchedules.draft.publishing') }}</p>
                </div>
                <ModulesUserDepartmentModalNew :isModalOpen="state.modal.isAddDepartmentOpen"
                    @close="state.modal.isAddDepartmentOpen = false" @refreshDepartments="fetchDepartments" />
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import { departmentService } from '@/components/api/user/DepartmentService'
import { userService } from '@/components/api/user/UserService'
import { draftScheduleService } from '@/components/api/user/DraftScheduleService'
import { useCustomPagesStore } from '@/store/custom-pages'
import type { Error } from '@/types'
import { useVuelidate } from "@vuelidate/core"
import { required, helpers } from '@vuelidate/validators'
import { useI18n } from "vue-i18n"
import moment from 'moment'

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
})
const { t } = useI18n()
const emit = defineEmits(['close', 'refreshDutySchedules', 'showDrafts'])
const customPagesStore = useCustomPagesStore() as any

const state = reactive({
    error: {} as Error,
    filter: {
        date_range: [] as any,
    },
    isPageLoading: false,
    isPublished: false,
    isPublishing: false,
    summary: null as any,
    formPublish: {
        departments: [],
        employees: [] as string[],
        download_type: '',
        date_start: '',
        date_end: '',
    },
    modal: {
        isAddDepartmentOpen: false,
    },
    options: {
        departments: [],
        employees: [] as Array<{ value: string, label: string }>,
    }
})

const publishedCount = computed(() => Number(state.summary?.published ?? 0))

function formatDate(date?: string | null) {
    return date ? moment(date).format('DD.MM.YYYY') : ''
}

watch(() => props.isModalOpen, () => {
    state.error = {}
    state.isPublished = false
    state.formPublish.employees = []
    state.summary = null
    fetchDepartments()
    fetchEmployees()
})

async function fetchEmployees() {
    try {
        const response = await userService.getAllUsers({})
        state.options.employees = (response?.data ?? [])
            // The list endpoint prepends an "All employees" pseudo-entry; empty selection means that here.
            .filter((item: any) => item.uuid && item.uuid !== 'all-employees')
            .map((item: any) => ({
                value: item.uuid,
                label: `${item.firstname ?? ''} ${item.lastname ?? ''}`.trim(),
            }))
    } catch {
        // Optional filter: the modal still works without it.
        state.options.employees = []
    }
}

const rules = computed(() => {
    return {
        filter: {
            date_range: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
        },
        formPublish: {
            departments: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
        },
    }
})
const v$ = useVuelidate(rules, state)

function closeModal() {
    if (state.isPublishing) return
    state.isPublished = false
    emit('close')
}

watch(() => state.filter.date_range, (dates: any) => {
    state.formPublish.date_start = dates?.[0]
    state.formPublish.date_end = dates?.[1]
})

async function fetchDepartments() {
    state.error = {}
    state.isPageLoading = true
    try {
        const params = {}
        const response = await departmentService.getAllDepartments(params)
        if (response) {
            let options: any = []
            response.data.forEach(
                (item: any) => options.push({
                    value: item.uuid,
                    label: item.name,
                })
            )
            state.options.departments = options
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function handleDownload() {
    v$.value.$validate()
    if (!v$.value.$error) {
        publishSchedule()
    }
}

async function publishSchedule() {
    try {
        state.isPublishing = true
        const params = {
            department_uuid: state.formPublish.departments,
            // Empty = everyone in the selected departments/period.
            ...(state.formPublish.employees.length > 0 ? { user_uuid: state.formPublish.employees } : {}),
            date_start: state.formPublish.date_start,
            date_end: state.formPublish.date_end,
        }
        state.summary = null
        const response = await draftScheduleService.publishSchedule(params)
        if (response?.queued === false) {
            state.summary = response
            state.isPublishing = false
            state.isPublished = true
            return
        }
        await waitForPublish()
    } catch (error: any) {
        state.error = error
        state.isPublishing = false
    }
}

function waitForPublish(): Promise<void> {
    return new Promise((resolve) => {
        const poll = async () => {
            try {
                const s = await draftScheduleService.getPublishStatus()
                if (s?.status === 'completed') {
                    state.summary = s
                    state.isPublishing = false
                    state.isPublished = true
                    return resolve()
                }
                if (s?.status === 'failed') {
                    state.error = { message: t('dutySchedules.draft.alert.publishFailed') } as any
                    state.isPublishing = false
                    return resolve()
                }
                setTimeout(poll, 2500)
            } catch {
                setTimeout(poll, 2500)
            }
        }
        poll()
    })
}
</script>

<style>
#formPublish .multiselect-dropdown {
    max-height: 5rem !important;
}
</style>