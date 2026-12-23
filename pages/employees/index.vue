<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('employees.employees') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>{{ $t('employees.employees') }}</template>
            <template #guided-tour>
                <Tooltip :text="$t('helpGuide.askMiloGeneral')" position="left">
                    <button type="button" :aria-label="$t('helpGuide.askMiloGeneral')" class="rounded-md hover:bg-slate-100 p-0.5" @click="askMilo()">
                        <Icon name="ph:question" class="size-6 text-gray-700" aria-hidden="true" />
                    </button>
                </Tooltip>
            </template>

            <div>
                <div class="flex-none lg:flex lg:flex-wrap justify-between items-center space-y-3 lg:space-y-0 lg:gap-y-3 mb-5">
                    <div class="flex items-center gap-x-1">
                        <span>{{ $t('entriesPerPage') }}:</span>
                        <select class="focus:outline-none bg-transparent" @change="changePageLength"
                            id="employeesPageLength">
                            <option value="10">10</option>
                            <option value="20">20</option>
                            <option value="30">30</option>
                            <option value="40">40</option>
                            <option value="50">50</option>
                            <option value="100">100</option>
                            <option value="500">500</option>
                        </select>
                    </div>
                    <div class="flex flex-wrap items-center gap-3">
                        <FormButton buttonStyle="action" @click="navigateTo('/employees/new')">
                            <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('employees.newEmployee') }}
                        </FormButton>
                        <FormButton buttonStyle="action" data-tour="employees-invite" @click="state.modal.isInviteEmployeeOpen = true">
                            <Icon name="ph:envelope" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('employees.inviteEmployee') }}
                        </FormButton>
                        <FormButton buttonStyle="action" @click="state.modal.isImportEmployeesOpen = true">
                            <Icon name="ph:file-arrow-up" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('employees.importEmployees.importEmployees') }}
                        </FormButton>
                        <!-- The export carries pay, norm and address fields: HR data. -->
                        <FormButton buttonStyle="action" @click="exportEmployees" v-if="seesHrData()">
                            <Icon name="ph:file-arrow-down" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('employees.exportEmployees') }}
                        </FormButton>
                        <!-- Everyone, archived too, with what is missing on each profile
                             and why someone is not in the consultant search. -->
                        <FormButton buttonStyle="action" @click="exportEmployeeOverview" v-if="seesHrData()"
                            :title="$t('employees.exportOverviewHint')">
                            <Icon name="ph:list-checks" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('employees.exportOverview') }}
                        </FormButton>
                        <!-- "Mailingliste" app: the e-mail addresses of the employees the list shows,
                             for Outlook. HR data, like the export. -->
                        <FormButton buttonStyle="action" data-test="mailing-list-open"
                            v-if="seesHrData() && userStore.getUser?.has_mailing_list_app"
                            :title="$t('employees.mailingList.buttonHint')"
                            @click="state.modal.isMailingListOpen = true">
                            <Icon name="ph:at" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('employees.mailingList.button') }}
                        </FormButton>
                        <FormButton buttonStyle="action" @click="navigateTo('/employees/certificates')"
                            v-if="seesHrData()">
                            <Icon name="ph:seal-check" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('employees.certificates.certificates') }}
                        </FormButton>
                        <FormButton buttonStyle="action" @click="state.modal.isFilterOpen = true">
                            <Icon name="ic:outline-filter-list" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('filter') }}
                            <span v-if="activeFilterCount > 0"
                                class="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xxs font-semibold text-white">
                                {{ activeFilterCount }}
                            </span>
                        </FormButton>
                    </div>
                </div>
                <ModulesUserEmployeeOnboardingStatus v-if="isAtLeast('Admin')" />
                <div class="space-y-5">
                    <div v-if="state.error?.message && state.error.message.length > 0">
                        <div v-if="state?.error?.message === 'There are not enough Secure Mail licenses available.' || state?.error?.message === 'Der er ikke nok Sikker Mail licenser tilgængelige.'"
                            @click="navigateTo('/apps')" class="cursor-pointer">
                            <div class="flex items-center px-4 py-3 mb-4 rounded-lg bg-red-100 text-black">
                                <div>
                                    <svg class="flex-shrink-0 w-5 h-5 text-red-700 dark:text-red-800"
                                        fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                        <path fill-rule="evenodd"
                                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                            clip-rule="evenodd"></path>
                                    </svg>
                                </div>
                                <div class="ml-3 text-sm font-medium text-red-700">
                                    {{ state.error?.message }}
                                    <span>
                                        {{ $t('employees.table.alert.secureMailLicenseInstruction') }}.
                                    </span>
                                </div>
                            </div>
                        </div>
                        <Alert type="danger" :text="state?.error?.message" v-else />
                    </div>
                    <TableSearch @search="handleSearch" />
                    <div class="flex flex-wrap items-center gap-2" v-if="activeFilterCount > 0">
                        <span class="text-xs font-medium text-slate-500">{{ $t('citizens.filters.activeFilters') }}:</span>
                        <button type="button" v-for="chip in activeFilterChips" :key="chip.key"
                            class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700 hover:bg-slate-200"
                            @click="removeFilter(chip.key)">
                            {{ chip.label }}
                            <Icon name="ph:x" class="size-3" aria-hidden="true" />
                        </button>
                        <button type="button" class="text-xs font-medium text-tertiary hover:underline"
                            @click="clearFilters">
                            {{ $t('table.clearFilters') }}
                        </button>
                    </div>
                    <div class="flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 px-4 py-2"
                        v-if="canBulkEdit && state.selectedEmployees.length > 0">
                        <span class="text-sm font-medium text-slate-700">
                            {{ $t('employees.bulkEdit.selected', { count: state.selectedEmployees.length }) }}
                        </span>
                        <FormButton buttonStyle="action" @click="state.modal.isBulkEditOpen = true">
                            <Icon name="ph:pencil-simple-line" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('employees.bulkEdit.action') }}
                        </FormButton>
                        <button type="button" class="text-xs font-medium text-tertiary hover:underline"
                            @click="clearSelection">
                            {{ $t('employees.bulkEdit.clearSelection') }}
                        </button>
                    </div>
                    <div class="table-responsive">
                        <Table data-cody-seats-target :key="state.tableKey" :columnHeaders="columnHeaders" :data="state.employees"
                            :isLoading="state.isTableLoading" :sortData="employeeStore.getSortData" @sort="sort"
                            :selection="canBulkEdit" rowKey="uuid" @selection-change="onSelectionChange">
                            <template #body="{ selectedRows, handleRowSelect }"
                                v-if="!(state.isTableLoading || (state.employees?.data?.length === 0))">
                                <tr v-for="(employee, index) in state.employees?.data" :key="index">
                                    <td width="50" v-if="canBulkEdit">
                                        <input type="checkbox" :aria-label="`${employee?.firstname} ${employee?.lastname}`"
                                            :checked="selectedRows.some((row: any) => row.uuid === employee.uuid)"
                                            @change="handleRowSelect(employee)"
                                            class="peer w-5 h-5 appearance-none border bg-white border-primary rounded-sm checked:bg-secondary checked:border-secondary focus:ring-0 cursor-pointer" />
                                    </td>
                                    <td width="30%">
                                        <div class="flex items-center gap-x-2">
                                            <div class="relative">
                                                <img :src="employee?.profile_image ?? avatarUrl(`${employee?.firstname + ' ' + employee?.lastname}`)"
                                                    class="h-11 w-11 rounded-full bg-gray-50 object-cover" />
                                                <div :class="[
                                                    employee?.is_online ? 'bg-green-500' : 'bg-red-700',
                                                    'w-3 h-3 rounded-full absolute left-0 top-0 border-1 border-white'
                                                ]">
                                                </div>
                                            </div>
                                            <span>
                                                {{ employee?.firstname }} {{ employee?.lastname }}
                                            </span>
                                            <Tooltip v-if="employee?.sees_no_citizens" :text="$t('employees.seesNoCitizens.warning')" wrap>
                                                <Badge type="pending" class="flex items-center gap-1 whitespace-nowrap">
                                                    <Icon name="ph:warning" class="size-3" />
                                                    {{ $t('employees.seesNoCitizens.badge') }}
                                                </Badge>
                                            </Tooltip>
                                        </div>
                                    </td>
                                    <td width="20%">
                                        <span>{{ employee?.email }}</span>
                                    </td>
                                    <td width="20%">
                                        <span>{{ employee?.phone }}</span>
                                    </td>
                                    <td width="10%">
                                        <div class="flex flex-wrap gap-1">
                                            <span v-for="(role, index) in employee?.roles" :key="index"
                                                class="bg-primary px-2 py-1 text-white text-xs rounded-md font-medium">
                                                <template v-if="role.name === 'Admin'">{{ $t('employees.table.admin') }}</template>
                                                <template v-else-if="role.name === 'User'">{{ $t('employees.table.user') }}</template>
                                                <template v-else>{{ role?.name }}</template>
                                            </span>
                                        </div>
                                    </td>
                                    <td width="10%" v-if="canSeeLastActive">
                                        <span class="whitespace-nowrap"
                                            :title="employee?.last_seen_at ? formatLongDate(employee.last_seen_at, locale) : undefined">
                                            {{ employee?.last_seen_at ? formatRelativeFromNow(employee.last_seen_at, locale) : $t('inactiveEmployees.never') }}
                                        </span>
                                    </td>
                                    <td width="20%">
                                        <div class="flex items-end gap-2">
                                            <Tooltip :text="$t('employees.table.actions.view')">
                                                <FormButton :aria-label="$t('employees.table.actions.view')" type="button" buttonStyle="action"
                                                    @click="navigateTo(`/employees/${employee.uuid}/view-details`)">
                                                    <Icon name="ph:eye" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip :text="$t('employees.table.actions.edit')"
                                                v-if="employee?.is_editable">
                                                <FormButton :aria-label="$t('employees.table.actions.edit')" type="button" buttonStyle="action"
                                                    @click="navigateTo(`/employees/${employee.uuid}/edit`)">
                                                    <Icon name="ph:pencil-simple" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip :text="$t('employees.table.actions.message')"
                                                v-if="userStore.getUser?.id !== employee?.id">
                                                <FormButton :aria-label="$t('employees.table.actions.message')" type="button" buttonStyle="action"
                                                    @click="messageEmployee(employee)">
                                                    <Icon name="ph:chat-circle" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip :text="$t('employees.table.actions.calendar')">
                                                <FormButton :aria-label="$t('employees.table.actions.calendar')" type="button" buttonStyle="action"
                                                    @click="navigateTo(`/calendar?employee_uuid=${employee?.uuid}`)">
                                                    <Icon name="ph:calendar-blank" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip :text="employee?.has_secure_mail_access ?
                                                $t('employees.table.actions.removeSecureMailAccess') :
                                                $t('employees.table.actions.giveSecureMail')"
                                                v-if="userStore.getUser?.company_has_secure_mail && !employee?.has_secure_mail_access">
                                                <FormButton :aria-label="employee?.has_secure_mail_access ?
                                                $t('employees.table.actions.removeSecureMailAccess') :
                                                $t('employees.table.actions.giveSecureMail')" type="button" buttonStyle="action"
                                                    @click="giveRemoveSecureMailAccess(employee)">
                                                    <Icon name="ph:envelope-open" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip :text="$t('employees.table.actions.giveAIAccess')"
                                                v-if="canGiveAiAccess && !employee?.has_ai_access">
                                                <FormButton :aria-label="$t('employees.table.actions.giveAIAccess')" type="button" buttonStyle="action"
                                                    @click="giveAIAccessConfirmation(employee)">
                                                    <Icon name="ph:sparkle" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip :text="employee?.has_meetings_seat ?
                                                $t('employees.table.actions.removeMeetingsSeat') :
                                                $t('employees.table.actions.giveMeetingsSeat')"
                                                v-if="userStore.getUser?.company?.meetings_enabled">
                                                <FormButton :aria-label="employee?.has_meetings_seat ?
                                                $t('employees.table.actions.removeMeetingsSeat') :
                                                $t('employees.table.actions.giveMeetingsSeat')" type="button" buttonStyle="action"
                                                    @click="toggleMeetingsSeat(employee)">
                                                    <Icon :name="employee?.has_meetings_seat ? 'ph:video-camera-slash' : 'ph:video-camera'" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip :text="$t('employees.table.actions.giveBookingAccess')"
                                                v-if="userStore.getUser?.has_booking_app_access && !employee?.has_booking_app_access">
                                                <FormButton :aria-label="$t('employees.table.actions.giveBookingAccess')" type="button" buttonStyle="action"
                                                    @click="giveBookingAccessConfirmation(employee)">
                                                    <Icon name="ph:calendar-check" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                        </div>
                                    </td>
                                </tr>
                            </template>
                        </Table>
                    </div>
                    <Pagination :data="state.employees" @previous="previous" @next="next" />
                </div>
            </div>

            <DialogConfirmation :isModalOpen="state.modal.isGiveAIAccessOpen"
                :message="$t('employees.table.confirmation.aiAccessConfirmation') + '?'"
                @close="state.modal.isGiveAIAccessOpen = false" @confirm="giveAIAccess" />
            <DialogConfirmation :isModalOpen="state.modal.isGiveBookingAccessOpen"
                :message="$t('employees.table.confirmation.bookingAccessConfirmation') + '?'"
                @close="state.modal.isGiveBookingAccessOpen = false" @confirm="giveBookingAccess" />

            <ModulesUserEmployeeModalBulkEdit :isModalOpen="state.modal.isBulkEditOpen"
                :employees="state.selectedEmployees" @close="closeBulkEdit" @updated="state.bulkEditDone = true" />

            <ModulesUserEmployeeModalFilter :isModalOpen="state.modal.isFilterOpen" :filter="state.propertyFilter"
                @close="state.modal.isFilterOpen = false" @setFilter="applyFilter" />

            <ModulesUserEmployeeInviteModalNew :isModalOpen="state.modal.isInviteEmployeeOpen"
                @close="state.modal.isInviteEmployeeOpen = false" @refreshEmployees="fetchEmployees" />
            <ModulesUserEmployeeModalImport :isModalOpen="state.modal.isImportEmployeesOpen"
                @close="state.modal.isImportEmployeesOpen = false" />
            <ModulesUserEmployeeModalMailingList :isModalOpen="state.modal.isMailingListOpen"
                :filters="mailingListFilters" :hasFilters="activeFilterCount > 0 || !!state.dataFilter.search?.length"
                @close="state.modal.isMailingListOpen = false" />

        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { canGiveAiAccess as canGiveAiAccessFor } from '@/composables/codySeats'
import { employeeService } from '@/components/api/user/EmployeeService'
import { useDepartmentStore } from '@/store/department'
import { useEmployeeStore } from '@/store/employee'
import { useUserStore } from '@/store/user'
import { useI18n } from "vue-i18n"
import { useAlert } from '@/composables/alert'
import { formatLongDate, formatRelativeFromNow } from '@/composables/inactiveEmployees'
import { usePermissions } from '@/composables/usePermissions'
import type { Error } from '@/types'
import { saveAs } from 'file-saver'

const runtimeConfig = useRuntimeConfig()
const employeeStore = useEmployeeStore()
const departmentStore = useDepartmentStore()
const userStore = useUserStore() as any
// Handing out Cody seats is for whoever manages them, with or without one (see codySeats).
const { status: codyStatus, load: loadCodyAdoption } = useCodyAdoption()
const canGiveAiAccess = computed(() => canGiveAiAccessFor(userStore.getUser, codyStatus.value))
const { successAlert } = useAlert()
const { isAtLeast, seesHrData } = usePermissions()
const { t, locale } = useI18n()
const route = useRoute()
const breadcrumbLinks = [
    {
        name: 'employees.employees',
        translate: true,
        href: '/employees',
    },
]

const state = reactive({
    columnHeaders: [
        { name: 'employees.table.name', isTranslateName: true, sorter: true, key: 'firstname' },
        { name: 'employees.table.email', isTranslateName: true, sorter: true, key: 'email' },
        { name: 'employees.table.phone', isTranslateName: true, sorter: true, key: 'phone' },
        { name: 'employees.table.role', isTranslateName: true, },
        { name: 'inactiveEmployees.columnHeader', isTranslateName: true, key: 'last_seen_at' },
        { name: '' },
    ],
    dataFilter: {
        search: ''
    },
    // The property filters, kept apart from the free-text search.
    propertyFilter: {} as Record<string, any>,
    employees: [] as any,
    error: {} as Error,
    isTableLoading: false,
    modal: {
        isFilterOpen: false,
        isImportEmployeesOpen: false,
        isInviteEmployeeOpen: false,
        isGiveAIAccessOpen: false,
        isGiveBookingAccessOpen: false,
        isBulkEditOpen: false,
        isMailingListOpen: false,
    },
    selectedEmployee: {} as any,
    // Bulk edit: the rows ticked on this page. Re-keying the table clears its
    // own copy of the selection whenever the list is fetched again.
    selectedEmployees: [] as any[],
    tableKey: 0,
    bulkEditDone: false,
})

// Same bar as editing a single employee's role and groups on the card.
const canBulkEdit = computed(() => isAtLeast('Admin'))
// When someone last used CitizenOne is for admins only: the server leaves it out for everyone else,
// so the column would say "Never" for every colleague.
const canSeeLastActive = computed(() => isAtLeast('Admin'))
const columnHeaders = computed(() => canSeeLastActive.value
    ? state.columnHeaders
    : state.columnHeaders.filter((header: any) => header.key !== 'last_seen_at'))

function onSelectionChange(rows: any[]) {
    state.selectedEmployees = [...rows]
}

function clearSelection() {
    state.selectedEmployees = []
    state.tableKey++
}

function closeBulkEdit() {
    state.modal.isBulkEditOpen = false

    if (state.bulkEditDone) {
        state.bulkEditDone = false
        fetchEmployees()
    }
}

watch(() => departmentStore.getSelectedDepartmentName, (newValue: any) => {
    if (newValue != null) {
        fetchEmployees()
    }
})

onMounted(() => {
    if (!userStore.getUser?.has_ai_access) loadCodyAdoption()
    // A link such as the bell notification opens the list already filtered: /employees?inactive=1
    if (route.query.inactive === '1') {
        state.propertyFilter = { ...state.propertyFilter, inactive: '1' }
        employeeStore.setCurrentPageNumber(1)
    }
    fetchEmployees()
})

// The same link followed while this page is already open.
watch(() => route.query.inactive, (value: any) => {
    if (value === '1' && state.propertyFilter.inactive !== '1') {
        applyFilter({ ...state.propertyFilter, inactive: '1' })
    }
})


async function fetchEmployees() {
    state.error = {}
    clearSelection()
    state.isTableLoading = true
    try {
        const params = {
            department: departmentStore.getSelectedDepartmentName,
            page: employeeStore.getCurrentPageNumber,
            page_length: employeeStore.getCurrentPageLength,
            sortField: employeeStore.getSortData.sortField,
            sortOrder: employeeStore.getSortData.sortOrder,
            ...state.dataFilter,
            ...activeFilterParams.value,
        }
        const response = await employeeService.getEmployees(params)
        if (response) {
            state.employees = response
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function previous() {
    const currentTablePage = employeeStore.getCurrentPageNumber - 1
    employeeStore.setCurrentPageNumber(currentTablePage)
    fetchEmployees()
}

function next() {
    const currentTablePage = employeeStore.getCurrentPageNumber + 1
    employeeStore.setCurrentPageNumber(currentTablePage)
    fetchEmployees()
}

function sort(sortingData: any) {
    employeeStore.setCurrentPageNumber(1)
    const sortField = sortingData.column
    const sortOrder = sortingData.sort
    employeeStore.setSortData(sortField, sortOrder)
    fetchEmployees()
}

function handleSearch(value: any) {
    employeeStore.setCurrentPageNumber(1)
    state.dataFilter.search = value?.[0] == '' ? [] : value
    fetchEmployees()
}

/** Only the properties that are actually set are sent. */
const activeFilterParams = computed(() => {
    const params: Record<string, any> = {}
    for (const [key, value] of Object.entries(state.propertyFilter)) {
        if (value === null || value === undefined || value === '') continue
        params[key] = value
    }

    return params
})

const activeFilterCount = computed(() => Object.keys(activeFilterParams.value).length)

// The mailing list follows the list: same department, search and filters, every page.
const mailingListFilters = computed(() => ({
    department: departmentStore.getSelectedDepartmentName,
    ...state.dataFilter,
    ...activeFilterParams.value,
}))

const activeFilterChips = computed(() => {
    const labels: Record<string, string> = {
        employee_group: t('employees.employeeGroups.header'),
        is_active: t('employees.filters.state'),
        role: t('employees.form.role'),
        spoken_language: t('citizens.filters.spokenLanguage'),
        inactive: t('inactiveEmployees.filter'),
    }

    return Object.keys(activeFilterParams.value).map((key) => ({ key, label: labels[key] ?? key }))
})

function applyFilter(filter: Record<string, any>) {
    // Clearing the filter also clears it from the address, so a reload does not bring it back.
    if (route.query.inactive && filter.inactive !== '1') {
        const { inactive, ...query } = route.query
        navigateTo({ path: route.path, query }, { replace: true })
    }
    state.propertyFilter = { ...filter }
    employeeStore.setCurrentPageNumber(1)
    fetchEmployees()
}

function removeFilter(key: string) {
    const filter = { ...state.propertyFilter }
    delete filter[key]
    applyFilter(filter)
}

function clearFilters() {
    state.dataFilter.search = ''
    applyFilter({})
}

function changePageLength(event: any) {
    employeeStore.setCurrentPageNumber(1)
    employeeStore.setCurrentPageLength(event.target.value)
    fetchEmployees()
}

function messageEmployee(employee: any) {
    employeeStore.setSelectedEmployee(employee)
    navigateTo(`/messages?user_uuid=${employee.uuid}`)
}

async function giveRemoveSecureMailAccess(employee: any) {
    state.error = {}
    state.isTableLoading = true
    try {
        const employeeUuid = employee?.uuid
        const response = await employeeService.toggleSecureMailLicense(employeeUuid)
        if (response.data) {
            if (response.data?.has_secure_mail_access) {
                successAlert(`${t('alert.success')}!`, `${t('employees.table.alert.secureMailAccessGranted')}.`)
            } else {
                successAlert(`${t('alert.success')}!`, `${t('employees.table.alert.secureMailAccessRemoved')}.`)
            }
            fetchEmployees()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function giveAIAccessConfirmation(employee: any) {
    state.selectedEmployee = employee
    state.modal.isGiveAIAccessOpen = true
}

async function giveAIAccess() {
    state.error = {}
    state.isTableLoading = true
    try {
        const employeeUuid = state.selectedEmployee?.uuid
        const response = await employeeService.toggleAILicense(employeeUuid)
        if (response.data) {
            if (response.data?.has_ai_access) {
                successAlert(`${t('alert.success')}!`, `${t('employees.table.alert.aIAccessGranted')}.`)
            }
            fetchEmployees()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

async function toggleMeetingsSeat(employee: any) {
    state.error = {}
    state.isTableLoading = true
    try {
        const response = await employeeService.toggleMeetingsLicense(employee?.uuid)
        if (response.data) {
            successAlert(`${t('alert.success')}!`, response.data?.has_meetings_seat
                ? `${t('employees.table.alert.meetingsSeatGranted')}.`
                : `${t('employees.table.alert.meetingsSeatRemoved')}.`)
            // Your own seat changes what the meetings page offers you.
            if (employee?.uuid === userStore.getUser?.uuid) {
                userStore.getUser.has_meetings_seat = !!response.data?.has_meetings_seat
            }
            fetchEmployees()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function giveBookingAccessConfirmation(employee: any) {
    state.selectedEmployee = employee
    state.modal.isGiveBookingAccessOpen = true
}

async function giveBookingAccess() {
    state.error = {}
    state.isTableLoading = true
    try {
        const employeeUuid = state.selectedEmployee?.uuid
        const response = await employeeService.toggleBookingLicense(employeeUuid)
        if (response.data) {
            if (response.data?.has_booking_app_access) {
                successAlert(`${t('alert.success')}!`, `${t('employees.table.alert.bookingAccessGranted')}.`)
            }
            fetchEmployees()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

async function exportEmployees() {
    state.error = {}
    state.isTableLoading = true
    try {
        const params = {
            department: departmentStore.getSelectedDepartmentName,
        }
        const response = await employeeService.exportEmployees(params)
        if (response) {
            saveAs(response, `${t('employees.employees')}`)
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

async function exportEmployeeOverview() {
    state.error = {}
    state.isTableLoading = true
    try {
        const file = await employeeService.exportEmployeeOverview()
        if (file) saveAs(file, `${t('employees.exportOverviewFileName')}.xlsx`)
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

// Help here is Milo, answering from the help-desk articles. The "?" used to
// open a video tour recorded on the 2025 interface; it was also a tooltip
// with a click handler rather than a button, so a keyboard could not reach it.
const i18nForMilo = useI18n()
function askMilo() {
    useObiyenChat().askAbout(['q1', 'q2', 'q3'].map((q) => i18nForMilo.t(`helpGuide.miloQuestions.employees.${q}`)))
}
</script>