<template>
    <div>
        <Modal size="4xl" :title="$t('citizens.interventionHours.interventionHours')" :show="props.isModalOpen"
            @close="closeModal">
            <template #modal-body>
                <div class="mt-6 flex items-center gap-x-2 justify-end">
                    <button class="flex items-center gap-x-1 text-sm text-primary group"
                        @click="state.modal.isFilterDutyScheduleOpen = true">
                        <Icon name="ic:outline-filter-list" class="text-primary w-6 h-6 group-hover:text-primary-700" />
                        <span class="group-hover:text-primary-700">
                            {{ $t('filter') }}
                        </span>
                    </button>
                    <FormButton buttonStyle="action" @click="state.modal.isDownloadInterventionHoursOpen = true">
                        <Icon name="ph:download" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('citizens.interventionHours.download.download') }}
                    </FormButton>
                    <FormButton buttonStyle="action" v-if="canSeeExportHistory"
                        @click="state.modal.isExportHistoryOpen = true">
                        <Icon name="ph:clock-counter-clockwise" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('timeLogs.exportHistory.titleHours') }}
                    </FormButton>
                    <!-- Months closed for payroll: Admins, where the company switched it on. -->
                    <FormButton buttonStyle="action" v-if="canManagePayrollMonths"
                        @click="state.modal.isPayrollMonthsOpen = true">
                        <Icon name="ph:lock" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('timeLogs.payrollMonths.button') }}
                    </FormButton>
                </div>
                <div class="mt-5 space-y-5">
                    <Alert type="danger" :text="state?.error?.message"
                        v-if="state.error?.message && state.error.message.length > 0" />
                    <TableSearch @search="handleSearch" />
                    <div class="table-responsive">
                        <Table :columnHeaders="state.columnHeaders" :data="state.interventionHours"
                            :isLoading="state.isTableLoading" :sortData="state.sortData" @sort="sort">
                            <template #body
                                v-if="!(state.isTableLoading || (state.interventionHours?.data?.length === 0))">
                                <tr v-for="(inteventionHours, index) in state.interventionHours?.data" :key="index">
                                    <td width="15%">
                                        <span v-if="inteventionHours?.citizen">
                                            {{ inteventionHours?.citizen?.firstname }} {{ inteventionHours?.citizen?.lastname }}
                                        </span>
                                    </td>
                                    <td width="15%">
                                        {{ inteventionHours?.date_time_start ?
                                            formatDateTimeToReadable(inteventionHours?.date_time_start) : '' }}
                                    </td>
                                    <td width="15%">
                                        {{ inteventionHours?.date_time_end ?
                                            formatDateTimeToReadable(inteventionHours?.date_time_end) : '' }}
                                    </td>
                                    <td width="20%">
                                        {{ inteventionHours?.note }}
                                    </td>
                                    <td width="10%">
                                        <div class="truncate">
                                            {{ formatNumber(language.locale.value, inteventionHours?.total_hours) }}
                                            <Badge type="primary" class="text-xxs"
                                                v-if="inteventionHours?.is_from_duty_schedule">
                                                {{ $t('citizens.interventionHours.table.fromDutySchedule') }}
                                            </Badge>
                                            <Badge type="neutral" class="text-xxs" v-if="inteventionHours?.is_paid_out">
                                                {{ $t('citizens.interventionHours.table.paidOut') }}
                                            </Badge>
                                            <!-- In a download ticked "Behandlet" (AW-2026-10154). -->
                                            <Badge type="active" class="text-xxs" v-if="inteventionHours?.is_processed === true">
                                                {{ $t('timeLogs.exportHistory.processed') }}
                                            </Badge>
                                            <!-- Rejected by a manager: out of exports and billing until corrected. -->
                                            <Badge type="danger" class="text-xxs" v-if="inteventionHours?.is_rejected"
                                                :title="inteventionHours?.rejection_reason || undefined">
                                                {{ $t('citizens.interventionHours.reject.badge') }}
                                            </Badge>
                                            <p class="text-xxs text-red-600 whitespace-normal" v-if="inteventionHours?.is_rejected && inteventionHours?.rejection_reason">
                                                {{ inteventionHours.rejection_reason }}
                                            </p>
                                        </div>
                                    </td>
                                    <td width="10%">
                                        <div :class="inteventionHours?.is_transportation ? 'bg-green-100 text-green-800' : 'bg-teal-100 text-tertiary-800'"
                                            class="rounded-xl px-2 py-1 text-xs font-semibold text-center w-fit">
                                            {{ careHourTypeLabel(inteventionHours, $t('citizens.interventionHours.table.work'), $t('citizens.interventionHours.table.transport')) }}</div>
                                    </td>
                                    <td width="20%">
                                        {{ inteventionHours?.user?.firstname + ' ' + inteventionHours?.user?.lastname }}
                                    </td>
                                    <td width="10%">
                                        {{ inteventionHours?.created_at ?
                                            formatDateTimeToReadable(inteventionHours?.created_at) : '' }}
                                    </td>
                                    <td width="15%">
                                        <div class="flex items-end gap-2">
                                            <FormButton type="button" buttonStyle="action"
                                                @click="viewInterventionHourLog(inteventionHours)">
                                                <Icon name="ph:eye" class="size-4" />
                                                {{ $t('citizens.interventionHours.table.actions.view') }}
                                            </FormButton>
                                            <FormButton type="button" buttonStyle="action"
                                                @click="editInterventionHours(inteventionHours)"
                                                v-if="inteventionHours?.is_editable">
                                                <Icon name="ph:pencil-simple" class="size-4" />
                                                {{ $t('citizens.interventionHours.table.actions.edit') }}
                                            </FormButton>
                                            <FormButton type="button" buttonStyle="action"
                                                @click="openReject(inteventionHours)"
                                                v-if="canReject && !inteventionHours?.is_rejected && !inteventionHours?.is_historical && !inteventionHours?.is_paid_out && inteventionHours?.date_time_end">
                                                <Icon name="ph:prohibit" class="size-4" />
                                                {{ $t('citizens.interventionHours.reject.action') }}
                                            </FormButton>
                                            <FormButton type="button" buttonStyle="action"
                                                @click="deleteInterventionHoursConfirmation(inteventionHours)"
                                                v-if="inteventionHours?.is_deletable">
                                                <Icon name="ph:trash" class="size-4" />
                                                {{ $t('citizens.interventionHours.table.actions.delete') }}
                                            </FormButton>
                                            <!-- In a download ticked "Behandlet": opens this one row (AW-2026-11537). -->
                                            <FormButton type="button" buttonStyle="action"
                                                @click="reopenInterventionHoursConfirmation(inteventionHours)"
                                                v-if="inteventionHours?.is_reopenable">
                                                <Icon name="ph:lock-open" class="size-4" />
                                                {{ $t('citizens.interventionHours.table.actions.reopen') }}
                                            </FormButton>
                                        </div>
                                    </td>
                                </tr>
                            </template>
                        </Table>
                    </div>
                    <Pagination :data="state.interventionHours" @previous="previous" @next="next" />
                </div>
                <ModulesUserCitizenInterventionHoursModalNew :isModalOpen="state.modal.isAddInterventionHoursOpen"
                    @close="state.modal.isAddInterventionHoursOpen = false"
                    @refreshInterventionHours="refreshInterventionHours()" />
                <ModulesUserCitizenInterventionHoursModalEdit :isModalOpen="state.modal.isEditInterventionHoursOpen"
                    :selectedInterventionHours="state.selectedInterventionHours"
                    @close="state.modal.isEditInterventionHoursOpen = false"
                    @refreshInterventionHours="refreshInterventionHours()" />
                <ModulesUserSettingsTimeLogsInterventionHoursDownloadModal :filters="state.filter"
                    :isModalOpen="state.modal.isDownloadInterventionHoursOpen"
                    @close="state.modal.isDownloadInterventionHoursOpen = false" />
                <ModulesUserCitizenInterventionHoursModalDateRange :isModalOpen="state.modal.isTimeAccountDateRangeOpen"
                    :dateRange="state.timeAccountFilter.formDateRange"
                    @close="state.modal.isTimeAccountDateRangeOpen = false" @filterDate="filterByDate" />
                <ModulesUserCitizenInterventionHoursModalReject :isModalOpen="state.isRejectOpen" :careHour="state.rejecting"
                    @close="state.isRejectOpen = false" @rejected="refreshInterventionHours()" />
                <DialogConfirmation :isModalOpen="state.modal.isDeleteInterventionHoursOpen"
                    :message="$t('citizens.interventionHours.table.confirmation.deleteInterventionHoursConfirmation') + '?'"
                    @close="state.modal.isDeleteInterventionHoursOpen = false" @confirm="deleteInterventionHours" />
                <DialogConfirmation :isModalOpen="state.modal.isReopenInterventionHoursOpen"
                    :message="$t('citizens.interventionHours.table.confirmation.reopenInterventionHoursConfirmation') + '.'"
                    @close="state.modal.isReopenInterventionHoursOpen = false" @confirm="reopenInterventionHours" />
                <ModulesUserCitizenInterventionHoursModalViewLog :selectedCareHour="state.selectedInterventionHours"
                    :isModalOpen="state.modal.isViewInterventionHourLogOpen"
                    @close="state.modal.isViewInterventionHourLogOpen = false" />
                <ModulesUserSettingsTimeLogsInterventionHoursModalFilter @setFilter="setFilter"
                    :isModalOpen="state.modal.isFilterDutyScheduleOpen"
                    @close="state.modal.isFilterDutyScheduleOpen = false" />
                <ModulesUserSettingsTimeLogsCareHourExportsModal v-if="canSeeExportHistory" kind="hours"
                    :isModalOpen="state.modal.isExportHistoryOpen" @close="state.modal.isExportHistoryOpen = false" />
                <ModulesUserSettingsTimeLogsPayrollMonthsModal v-if="canManagePayrollMonths"
                    :isModalOpen="state.modal.isPayrollMonthsOpen"
                    @close="state.modal.isPayrollMonthsOpen = false" @changed="fetchInterventionHours()" />
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { interventionHoursService } from '@/components/api/user/InterventionHoursService'
import { careHourExportService } from '@/components/api/user/CareHourExportService'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { useNumberFormatter } from '@/composables/numberFormatter'
// import { useCitizenStore } from '@/store/citizen'
import { useI18n } from "vue-i18n"
import { useAlert } from '@/composables/alert'
import { usePermissions } from '@/composables/usePermissions'
import { useUserStore } from '@/store/user'
import { careHourTypeLabel } from '@/composables/careHourFilters'
import type { Error } from '@/types'

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
})

const { formatDateTimeToReadable } = useDatetimeFormatter()
const { t } = useI18n()
const { formatNumber } = useNumberFormatter()
const language = useI18n()
const { successAlert } = useAlert()
const { isAtLeast, can } = usePermissions()
const userStore = useUserStore() as any
const emit = defineEmits(['close', 'refreshCitizenDetails'])
// The server answers 404 without the switch and 403 below Admin.
const canManagePayrollMonths = computed(() => isAtLeast('Admin')
    && userStore.getUser?.company?.care_hour_payroll_lock_enabled === true)
// The download history: the same people as the downloads (Admin or "read").
const canSeeExportHistory = computed(() => isAtLeast('Admin') || can('read'))
let currentTablePage = 1

const state = reactive({
    isRejectOpen: false,
    rejecting: null as any,
    columnHeaders: [
        { name: 'citizens.interventionHours.table.citizen', isTranslateName: true, sorter: true },
        { name: 'citizens.interventionHours.table.datetimeStart', isTranslateName: true, sorter: true, key: 'date_time_start' },
        { name: 'citizens.interventionHours.table.datetimeEnd', isTranslateName: true, sorter: true, key: 'date_time_end' },
        { name: 'citizens.interventionHours.table.note', isTranslateName: true, },
        { name: 'citizens.interventionHours.table.totalHours', isTranslateName: true, },
        { name: 'citizens.interventionHours.table.type', isTranslateName: true, key: 'is_transportation' },
        { name: 'citizens.interventionHours.table.createdBy', isTranslateName: true, },
        { name: 'citizens.interventionHours.table.createdAt', isTranslateName: true, sorter: true, key: 'created_at' },
        { name: '' },
    ],
    contributionMargin: {} as any,
    dataFilter: {
        search: ''
    },
    error: {} as Error,
    isContributionMarginLoading: false,
    isTimeAccountLoading: false,
    isTableLoading: false,
    filter: {
        department_uuids: [],
        citizen_uuids: [],
        user_uuids: [],
        is_transportation: '' as any,
        hour_type_uuids: [] as string[],
        start_date: '',
        end_date: '',
        // Oprettelsesdato: the day the row was created, next to the visit date.
        created_from: '',
        created_to: '',
    },
    modal: {
        isAddInterventionHoursOpen: false,
        isDeleteInterventionHoursOpen: false,
        isReopenInterventionHoursOpen: false,
        isDownloadInterventionHoursOpen: false,
        isEditInterventionHoursOpen: false,
        isTimeAccountDateRangeOpen: false,
        isViewInterventionHourLogOpen: false,
        isFilterDutyScheduleOpen: false,
        isPayrollMonthsOpen: false,
        isExportHistoryOpen: false,
    },
    interventionHours: [] as any,
    selectedInterventionHours: {} as any,
    sortData: {
        sortField: 'id',
        sortOrder: 'descend',
    },
    timeAccount: {} as any,
    timeAccountFilter: {
        formDateRange: {
            date_time_start: moment().startOf('month').format('YYYY-MM-DD'),
            date_time_end: moment().endOf('month').format('YYYY-MM-DD'),
        }
    },
})

function closeModal() {
    emit('close')
}

function refreshInterventionHours() {
    fetchInterventionHours()
    emit('refreshCitizenDetails')
}

watch(() => props.isModalOpen, (isModalOpen: boolean) => {
    if (isModalOpen) {
        fetchInterventionHours()
    }
})

function filterByDate(formDateRange: any) {
    state.timeAccountFilter.formDateRange.date_time_start = formDateRange.date_time_start
    state.timeAccountFilter.formDateRange.date_time_end = formDateRange.date_time_end

    fetchInterventionHours()
}

async function fetchInterventionHours() {
    state.error = {}
    state.isTableLoading = true
    try {
        const params = {
            page: currentTablePage,
            sortField: state.sortData.sortField,
            sortOrder: state.sortData.sortOrder,
            ...state.dataFilter,
        } as any

        if (state.filter.department_uuids?.length > 0) {
            params.department_uuids = Array(state.filter.department_uuids)
        }
        if (state.filter.citizen_uuids?.length > 0) {
            params.citizen_uuids = Array(state.filter.citizen_uuids)
        }
        if (state.filter.user_uuids?.length > 0) {
            params.user_uuids = Array(state.filter.user_uuids)
        }
        if (state.filter.is_transportation !== '') {
            params.is_transportation = state.filter.is_transportation
        }
        if (state.filter.hour_type_uuids?.length > 0) {
            params['hour_type_uuids[]'] = [...state.filter.hour_type_uuids]
        }
        if (state.filter.start_date && state.filter.end_date) {
            params.start_date = state.filter.start_date
            params.end_date = state.filter.end_date
        }
        if (state.filter.created_from && state.filter.created_to) {
            params.created_from = state.filter.created_from
            params.created_to = state.filter.created_to
        }

        const response = await interventionHoursService.getAllInterventionHours(params)
        if (response) {
            state.interventionHours = response
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function previous() {
    currentTablePage--
    fetchInterventionHours()
}

function next() {
    currentTablePage++
    fetchInterventionHours()
}

function sort(sortingData: any) {
    currentTablePage = 1
    state.sortData = {
        sortField: sortingData.column,
        sortOrder: sortingData.sort,
    }
    fetchInterventionHours()
}

function handleSearch(value: any) {
    currentTablePage = 1
    state.dataFilter.search = value?.[0] == '' ? [] : value
    fetchInterventionHours()
}

function viewInterventionHourLog(inteventionHours: any) {
    state.selectedInterventionHours = inteventionHours
    state.modal.isViewInterventionHourLogOpen = true
}

function editInterventionHours(inteventionHours: any) {
    state.selectedInterventionHours = inteventionHours
    state.modal.isEditInterventionHoursOpen = true
}

function deleteInterventionHoursConfirmation(inteventionHours: any) {
    state.selectedInterventionHours = inteventionHours
    state.modal.isDeleteInterventionHoursOpen = true
}

function reopenInterventionHoursConfirmation(inteventionHours: any) {
    state.selectedInterventionHours = inteventionHours
    state.modal.isReopenInterventionHoursOpen = true
}

// "Genåbn": the row leaves the processed downloads and goes with the next
// download of unprocessed hours; the rest of the download stays locked.
async function reopenInterventionHours() {
    state.error = {}
    state.isTableLoading = true
    try {
        const response = await careHourExportService.reopenCareHour(state.selectedInterventionHours.uuid)
        if (response?.data?.uuid) {
            successAlert(`${t('alert.success')}!`, `${t('citizens.interventionHours.table.alert.interventionHoursReopened')}.`)
            refreshInterventionHours()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

async function deleteInterventionHours() {
    state.error = {}
    state.isTableLoading = true
    try {
        const interventionHoursUuid = state.selectedInterventionHours.uuid
        const response = await interventionHoursService.deleteInterventionHours(interventionHoursUuid)
        if (response?.message === 'Success.' || response?.message === 'Succes.') {
            successAlert(`${t('alert.success')}!`, `${t('citizens.interventionHours.table.alert.interventionHoursSuccessfullyDeleted')}.`)
            refreshInterventionHours()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function setFilter(filter: any) {
    state.filter.department_uuids = filter.department_uuids
    state.filter.citizen_uuids = filter.citizen_uuids
    state.filter.user_uuids = filter.employee_uuids
    state.filter.is_transportation = filter.employment_status.includes('transport') ? true : filter.employment_status.includes('work') ? false : ''
    state.filter.hour_type_uuids = filter.hour_type_uuids ?? []
    state.filter.start_date = filter.date_range?.[0]
    state.filter.end_date = filter.date_range?.[1]
    state.filter.created_from = filter.created_range?.[0] ?? ''
    state.filter.created_to = filter.created_range?.[1] ?? ''

    fetchInterventionHours()
}

// Reject instead of delete (Manager and up, as the server checks).
const canReject = computed(() => usePermissions().isAtLeast('Manager'))

function openReject(careHour: any) {
    state.rejecting = careHour
    state.isRejectOpen = true
}
</script>