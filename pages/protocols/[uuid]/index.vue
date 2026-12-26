<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('protocols.protocols') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #header>{{ state.selectedProtocol?.data?.name }}</template>

            <template #breadcrumb>
                <Breadcrumb :links="state.breadcrumbLinks" />
            </template>

            <div class="space-y-5">
                <NuxtLink class="flex items-center gap-x-2 mb-3 max-w-fit hover:cursor-pointer" to="/protocols">
                    <Icon name="ph:arrow-left" size="20" class="text-black" />
                    <span>{{ $t('back') }}</span>
                </NuxtLink>
                <Alert type="danger" :text="state?.error?.message"
                    v-if="state.error?.message && state.error.message.length > 0" />
                <div class="flex items-center justify-end gap-2">
                    <!-- Task 136: a clip card has no day's roll call; clips are used on its cards below. -->
                    <FormButton buttonStyle="action" @click="navigateTo(`/protocols/${protocolUuid}/checkin`)"
                        v-if="!isClipCard">
                        <Icon name="ph:check-square" class="w-4 h-4" />
                        {{ $t('attendance.checkIn') }}
                    </FormButton>
                    <FormButton buttonStyle="action" @click="printProtocol">
                        <Icon name="ph:printer" class="w-4 h-4" />
                        {{ $t('attendance.print') }}
                    </FormButton>
                    <FormButton buttonStyle="action" @click="downloadProtocol()">
                        {{ $t('protocols.download') }}
                    </FormButton>
                </div>
                <ModulesUserProtocolClipCards v-if="isClipCard" :protocol="state.selectedProtocol.data" />
                <template v-else-if="state.selectedProtocol?.data">
                <TableSearch @search="handleSearch" />
                <div class="table-responsive">
                    <Table :columnHeaders="state.columnHeaders" :data="state.citizenProtocols"
                        :isLoading="state.isTableLoading" :sortData="state.sortData" @sort="sort">
                        <template #body v-if="!(state.isTableLoading || (state.citizenProtocols?.data?.length === 0))">
                            <tr v-for="(citizenProtocol, index) in state.citizenProtocols?.data" :key="index">
                                <td width="25%">
                                    <span>{{ formatDateToReadable(citizenProtocol?.date) }}</span>
                                    <span v-if="protocolTimeLabel(citizenProtocol)"
                                        class="block text-xs text-gray-500 tabular-nums">
                                        {{ protocolTimeLabel(citizenProtocol) }}
                                    </span>
                                </td>
                                <td width="25%">
                                    <span>
                                        {{ citizenProtocol?.citizen?.firstname }}
                                        {{ citizenProtocol?.citizen?.lastname }}
                                    </span>
                                </td>
                                <td width="25%">
                                    <!-- Roadmap #200: a day can hold several absences, each removable on its own. -->
                                    <div v-if="citizenProtocol?.status === 'absent' && citizenProtocol?.absences?.length"
                                        class="flex flex-col gap-1">
                                        <Badge v-for="registration in citizenProtocol.absences" :key="registration.uuid"
                                            type="inactive" class="w-fit" data-testid="protocol-absence">
                                            <p class="text-xs flex items-center gap-1">
                                                <span>
                                                    {{ $t('protocols.table.status.absent') }}
                                                    <span v-if="registration?.absence?.name">
                                                        - {{ registration.absence.name }}
                                                    </span>
                                                    <span v-if="absenceTimeLabel(registration)" class="tabular-nums">
                                                        ({{ absenceTimeLabel(registration) }})
                                                    </span>
                                                </span>
                                                <button type="button" :aria-label="$t('absences.removeAbsence')"
                                                    :title="$t('absences.removeAbsence')"
                                                    class="rounded-full p-0.5 hover:bg-gray-200 hover:text-red-600"
                                                    @click="removeAbsence(citizenProtocol, registration)">
                                                    <Icon name="ph:x" class="size-3" />
                                                </button>
                                            </p>
                                        </Badge>
                                    </div>
                                    <Badge :type="citizenProtocol?.status === 'attended' ? 'primary' : 'inactive'"
                                        class="w-fit" v-else-if="citizenProtocol?.status">
                                        <p class="text-xs">
                                            <span v-if="citizenProtocol?.status === 'attended'">
                                                {{ $t('protocols.table.status.attended') }}
                                            </span>
                                            <span v-if="citizenProtocol?.status === 'absent'">
                                                {{ $t('protocols.table.status.absent') }}
                                            </span>
                                            <span v-if="citizenProtocol?.absence?.name">
                                                - {{ citizenProtocol?.absence?.name }}
                                            </span>
                                        </p>
                                    </Badge>
                                    <span v-else>-</span>
                                    <!-- Roadmap #397: when a per-day entry was attended. Filled in by the check-in
                                         tablet, or entered here. An hour slot keeps its own hours. -->
                                    <div v-if="citizenProtocol?.status === 'attended' && isDayProtocol"
                                        class="mt-1 flex items-center gap-1 text-xs text-gray-500" data-testid="attended-time">
                                        <input type="time" :value="citizenProtocol.start_time ?? ''"
                                            :aria-label="$t('protocolKiosk.timeFrom')" data-testid="attended-start"
                                            class="h-7 rounded border border-gray-200 px-1 text-xs text-gray-900 focus:border-primary-700 focus:outline-none"
                                            @change="saveAttendedTime(citizenProtocol, 'start_time', ($event.target as HTMLInputElement).value)" />
                                        <span>–</span>
                                        <input type="time" :value="citizenProtocol.end_time ?? ''"
                                            :aria-label="$t('protocolKiosk.timeTo')" data-testid="attended-end"
                                            class="h-7 rounded border border-gray-200 px-1 text-xs text-gray-900 focus:border-primary-700 focus:outline-none"
                                            @change="saveAttendedTime(citizenProtocol, 'end_time', ($event.target as HTMLInputElement).value)" />
                                    </div>
                                </td>
                                <td width="25%">
                                    <div class="flex items-center justify-end gap-2">
                                        <Tooltip :text="$t('protocols.table.actions.markCitizenAsAttended')"
                                            position="left" @click="markAsPresent(citizenProtocol?.uuid)"
                                            v-if="disableIfFutureDate(citizenProtocol)">
                                            <FormButton :aria-label="$t('protocols.table.actions.markCitizenAsAttended')" type="button" buttonStyle="primary">
                                                <Icon name="material-symbols:event-available-outline" class="size-4" />
                                            </FormButton>
                                        </Tooltip>
                                        <Tooltip :text="$t('protocols.table.actions.markCitizenAsAbent')"
                                            position="left" @click="confirmMarkAsAbsent(citizenProtocol)"
                                            v-if="disableIfFutureDate(citizenProtocol) && citizenProtocol?.status !== 'absent'">
                                            <FormButton :aria-label="$t('protocols.table.actions.markCitizenAsAbent')" type="button" buttonStyle="warning">
                                                <Icon name="material-symbols:event-busy-outline" class="size-4" />
                                            </FormButton>
                                        </Tooltip>
                                        <!-- Roadmap #200: an absent day can get another absence, e.g. doctor then sick. -->
                                        <Tooltip :text="$t('absences.addAnotherAbsence')"
                                            position="left" @click="confirmAddAbsence(citizenProtocol)"
                                            v-if="disableIfFutureDate(citizenProtocol) && citizenProtocol?.status === 'absent'">
                                            <FormButton :aria-label="$t('absences.addAnotherAbsence')" type="button" buttonStyle="warning"
                                                data-testid="add-another-absence">
                                                <Icon name="material-symbols:event-busy-outline" class="size-4" />
                                                <Icon name="ph:plus" class="size-3" />
                                            </FormButton>
                                        </Tooltip>
                                        <Tooltip :text="$t('protocols.table.actions.removeCitizenForThisDate')"
                                            position="left" @click="confirmRemoving(citizenProtocol)">
                                            <FormButton :aria-label="$t('protocols.table.actions.removeCitizenForThisDate')" type="button" buttonStyle="danger">
                                                <Icon name="ph:trash" class="size-4" />
                                            </FormButton>
                                        </Tooltip>
                                    </div>
                                </td>
                            </tr>
                        </template>
                    </Table>
                </div>
                <Pagination :data="state.citizenProtocols" @previous="previous" @next="next" />
                </template>
            </div>
            <ModulesUserAbsenceModalAbsent :isModalOpen="state.modal.isMarkAsAbsentOpen"
                :title="state.isAddingAbsence ? $t('absences.addAnotherAbsence') : undefined"
                @close="state.modal.isMarkAsAbsentOpen = false" @markAsAbsent="markAsAbsent" />
            <DialogConfirmation :isModalOpen="state.modal.isRemoveCitizenProtocolOpen"
                :message="$t('protocols.table.confirmation.deleteConfirmation') + '?'"
                @close="state.modal.isRemoveCitizenProtocolOpen = false" @confirm="deleteCitizenProtocol" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { citizenProtocolService } from '@/components/api/user/CitizenProtocolService'
import { protocolService } from '@/components/api/user/ProtocolService'
import { useDepartmentStore } from '@/store/department'
import { saveAs } from 'file-saver'
import type { Error } from '@/types'

const runtimeConfig = useRuntimeConfig()
const { formatDateToReadable } = useDatetimeFormatter()
const router = useRouter()
const departmentStore = useDepartmentStore()
const protocolUuid = router?.currentRoute?.value?.params?.uuid as string
let currentTablePage = 1

const state = reactive({
    breadcrumbLinks: [
        {
            name: 'protocols.protocols',
            translate: true,
            href: '/protocols',
        },
    ],
    citizenProtocols: [] as any,
    columnHeaders: [
        { name: 'protocols.table.citizens.date', isTranslateName: true, sorter: true, key: 'date' },
        { name: 'protocols.table.citizens.citizen', isTranslateName: true, },
        { name: 'protocols.table.citizens.status', isTranslateName: true, sorter: true, key: 'status' },
        { name: '' },
    ],
    dataFilter: {
        search: ''
    },
    error: {} as Error,
    isPageLoading: false,
    isTableLoading: false,
    modal: {
        isMarkAsAbsentOpen: false,
        isRemoveCitizenProtocolOpen: false,
    },
    selectedCitizenProtocol: [] as any,
    isAddingAbsence: false,
    selectedProtocol: [] as any,
    searchFilter: [],
    sortData: {
        // Newest day first; the server then orders that day's entries by
        // hour, so a per-hour protocol reads 08:00, 09:00, ... within a day.
        sortField: 'date',
        sortOrder: 'descend',
    },
})

const isClipCard = computed(() => state.selectedProtocol?.data?.recording_mode === 'clip')
const isDayProtocol = computed(() => state.selectedProtocol?.data?.recording_mode === 'day')

onMounted(() => {
    fetchProtocol()
    fetchCitizenProtocols()
})

watch(() => departmentStore.getSelectedDepartmentName, (newValue: any) => {
    if (newValue != null) {
        fetchCitizenProtocols()
    }
})

async function fetchProtocol() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await protocolService.getProtocol(protocolUuid)
        if (response) {
            state.selectedProtocol = response
            state.breadcrumbLinks.push({
                name: response?.data?.name ?? '',
                translate: false,
                href: `/protocols/${protocolUuid}`,
            })
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function fetchCitizenProtocols() {
    state.error = {}
    state.isTableLoading = true
    try {
        const params = {
            page: currentTablePage,
            sortField: state.sortData.sortField,
            sortOrder: state.sortData.sortOrder,
            department: departmentStore.getSelectedDepartmentName,
            ...state.dataFilter
        }
        const response = await protocolService.getCitizenProtocols(protocolUuid, params)
        if (response) {
            state.citizenProtocols = response
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function previous() {
    currentTablePage--
    fetchCitizenProtocols()
}

function next() {
    currentTablePage++
    fetchCitizenProtocols()
}

function sort(sortingData: any) {
    currentTablePage = 1
    state.sortData = {
        sortField: sortingData.column,
        sortOrder: sortingData.sort,
    }
    fetchCitizenProtocols()
}

function handleSearch(value: any) {
    currentTablePage = 1
    state.dataFilter.search = value?.[0] == '' ? [] : value
    fetchCitizenProtocols()
}

async function downloadProtocol() {
    state.error = {}
    state.isTableLoading = true
    try {
        const params = {
            department: departmentStore.getSelectedDepartmentName,
        }
        const response = await protocolService.downloadProtocol(protocolUuid, params)
        if (response) {
            saveAs(response, protocolUuid)
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

async function printProtocol() {
    state.error = {}
    state.isTableLoading = true
    try {
        const params = {
            department: departmentStore.getSelectedDepartmentName,
        }
        const response = await protocolService.downloadProtocol(protocolUuid, params)
        if (response) {
            const url = URL.createObjectURL(response)
            window.open(url, '_blank')
            setTimeout(() => URL.revokeObjectURL(url), 10000)
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

async function markAsAbsent(citizenProtocolDetails: any) {
    state.error = {}
    state.isTableLoading = true
    try {
        const citizenProtocolUuid = state.selectedCitizenProtocol?.uuid
        const params: Record<string, string> = {
            absence_uuid: citizenProtocolDetails.absence,
        }
        if (citizenProtocolDetails.start_time) params.start_time = citizenProtocolDetails.start_time
        if (citizenProtocolDetails.end_time) params.end_time = citizenProtocolDetails.end_time
        // Roadmap #200: an absent day gets one more absence; otherwise the day is marked absent.
        const response = state.isAddingAbsence
            ? await citizenProtocolService.addCitizenProtocolAbsence(citizenProtocolUuid, params)
            : await citizenProtocolService.updateCitizenProtocol(citizenProtocolUuid, { ...params, status: 'absent' })
        if (response?.data) {
            fetchCitizenProtocols()
            state.modal.isMarkAsAbsentOpen = false
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

async function markAsPresent(citizenProtocolUuid: string) {
    state.error = {}
    state.isTableLoading = true
    try {
        const params = {
            status: 'attended',
        }
        const response = await citizenProtocolService.updateCitizenProtocol(citizenProtocolUuid, params)
        if (response?.data) {
            fetchCitizenProtocols()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function confirmMarkAsAbsent(citizenProtocol: any) {
    state.selectedCitizenProtocol = citizenProtocol
    state.isAddingAbsence = false
    state.modal.isMarkAsAbsentOpen = true
}

function confirmAddAbsence(citizenProtocol: any) {
    state.selectedCitizenProtocol = citizenProtocol
    state.isAddingAbsence = true
    state.modal.isMarkAsAbsentOpen = true
}

async function removeAbsence(citizenProtocol: any, registration: any) {
    state.error = {}
    state.isTableLoading = true
    try {
        const response = await citizenProtocolService.removeCitizenProtocolAbsence(citizenProtocol.uuid, registration.uuid)
        if (response?.data) {
            fetchCitizenProtocols()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

// "09:00–11:00" for an absence covering part of the day.
function absenceTimeLabel(registration: any) {
    const start = registration?.start_time
    const end = registration?.end_time
    if (!start && !end) return ''
    return `${start ?? ''}–${end ?? ''}`
}

function confirmRemoving(citizenProtocol: any) {
    state.selectedCitizenProtocol = citizenProtocol
    state.modal.isRemoveCitizenProtocolOpen = true
}

async function deleteCitizenProtocol() {
    state.error = {}
    state.isTableLoading = true
    try {
        const citizenProtocolUuid = state.selectedCitizenProtocol?.uuid
        const response = await citizenProtocolService.deleteCitizenProtocol(citizenProtocolUuid)
        if (response) {
            fetchCitizenProtocols()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

// Attendance can be recorded once the entry has begun - its hour for a
// per-hour protocol, its day otherwise.
function disableIfFutureDate(citizenProtocol: any) {
    // A per-day entry may carry the time somebody checked in; that does not postpone its day.
    return moment() >= protocolEntryStart(isDayProtocol.value ? { date: citizenProtocol?.date } : citizenProtocol)
}

// Roadmap #397: save the time entered for an attended per-day entry.
async function saveAttendedTime(citizenProtocol: any, field: 'start_time' | 'end_time', value: string) {
    state.error = {}
    // Keep the row current first, so a second edit made before the list reloads
    // sends this one's value too instead of undoing it.
    citizenProtocol[field] = value || null
    const params: Record<string, string | null> = {
        status: 'attended',
        start_time: citizenProtocol.start_time ?? null,
        end_time: citizenProtocol.end_time ?? null,
    }
    try {
        await citizenProtocolService.updateCitizenProtocol(citizenProtocol.uuid, params)
    } catch (error: any) {
        state.error = error
    }
    fetchCitizenProtocols()
}
</script>