<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('calendarTags.calendarTags') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>{{ $t('calendarTags.calendarTags') }}</template>

            <div class="mt-8">
                <div class="flex justify-end items-center mb-5">
                    <FormButton buttonStyle="action" @click="navigateTo('/settings/calendar-tags/new')" v-if="isAtLeast('Admin')">
                        <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                        {{ $t('calendarTags.addNewCalendarTag') }}
                    </FormButton>
                </div>
                <div class="space-y-5">
                    <Alert type="danger" :text="state?.error?.message"
                        v-if="state.error?.message && state.error.message.length > 0" />
                    <TableSearch @search="handleSearch" />
                    <div class="table-responsive">
                        <Table :columnHeaders="state.columnHeaders" :data="state.calendarTags"
                            :isLoading="state.isTableLoading" :sortData="state.sortData" @sort="sort">
                            <template #body v-if="!(state.isTableLoading || (state.calendarTags?.data?.length === 0))">
                                <tr v-for="(calendarTag, index) in state.calendarTags?.data" :key="index">
                                    <td width="20%">
                                        <span>{{ calendarTag?.tag }}</span>
                                    </td>
                                    <!-- Roadmap #405: how many times the tag is used. -->
                                    <td width="10%" class="tabular-nums" :title="$t('calendarTags.table.usedHint')"
                                        data-testid="tag-usage-count">
                                        <span :class="calendarTag?.usage_count ? 'text-gray-900' : 'text-gray-400'">{{ calendarTag?.usage_count ?? 0 }}</span>
                                    </td>
                                    <td width="10%">
                                        <span :style="{ backgroundColor: calendarTag?.color }"
                                            class="inline-block w-8 h-8 rounded" />
                                    </td>
                                    <td width="30%">
                                        <div class="text-xxs flex flex-wrap gap-1">
                                            <span v-for="(department, index) in calendarTag?.departments" :key=index
                                                class="bg-primary px-2 py-1 text-white rounded-md">
                                                {{ department?.name }}
                                            </span>
                                        </div>
                                    </td>
                                    <td width="30%">
                                        <div class="flex items-end justify-end gap-2">
                                            <FormButton type="button" buttonStyle="action"
                                                @click="navigateTo(`/settings/calendar-tags/${calendarTag.uuid}/edit`)"
                                                v-if="calendarTag?.is_editable">
                                                <Icon name="ph:pencil-simple" class="size-4" />
                                                {{ $t('calendarTags.table.actions.edit') }}
                                            </FormButton>
                                            <FormButton type="button" buttonStyle="danger"
                                                @click="deleteCalendarTagConfirmation(calendarTag)"
                                                v-if="calendarTag?.is_deletable">
                                                <Icon name="ph:trash" class="size-4" />
                                                {{ $t('calendarTags.table.actions.delete') }}
                                            </FormButton>
                                        </div>
                                    </td>
                                </tr>
                            </template>
                        </Table>
                    </div>
                    <Pagination :data="state.calendarTags" @previous="previous" @next="next" />
                </div>
            </div>
            <DialogConfirmation :isModalOpen="state.modal.isDeleteCalendarTagOpen"
                :message="$t('calendarTags.table.confirmation.deleteCalendarTagConfirmation') + '?'"
                @close="state.modal.isDeleteCalendarTagOpen = false" @confirm="deleteCalendarTag" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { calendarTagService } from '@/components/api/user/CalendarTagService'
import { useCustomPagesStore } from '@/store/custom-pages'
import { useI18n } from "vue-i18n"
import { useAlert } from '@/composables/alert'
import { usePermissions } from '@/composables/usePermissions'
import type { Error } from '@/types'

const { isAtLeast } = usePermissions()
const runtimeConfig = useRuntimeConfig()
const customPagesStore = useCustomPagesStore() as any
const { successAlert } = useAlert()
const { t } = useI18n()
let currentTablePage = 1
const breadcrumbLinks = [
    {
        name: 'calendarTags.calendarTags',
        translate: true,
        href: '/settings/calendarTags',
    },
]

const state = reactive({
    columnHeaders: [
        { name: 'calendarTags.table.name', isTranslateName: true, sorter: true, key: 'tag' },
        { name: 'calendarTags.table.used', isTranslateName: true, sorter: true, key: 'usage_count' },
        { name: 'calendarTags.table.color', isTranslateName: true, },
        { name: customPagesStore.getCustomPagesName?.department, isTranslateName: false },
        { name: '' }
    ],
    dataFilter: {
        search: ''
    },
    error: {} as Error,
    isTableLoading: false,
    modal: {
        isDeleteCalendarTagOpen: false,
    },
    pagination: {
        current_page: 1,
        last_page: 1,
        total: 0,
    },
    calendarTags: [] as any,
    selectedCalendarTag: {} as any,
    sortData: {
        sortField: 'id',
        sortOrder: 'descend',
    },
})

onMounted(() => {
    fetchCalendarTags()
})

watch(() => customPagesStore.getCustomPagesName, (newValue: any) => {
    if (newValue) {
        state.columnHeaders = [
            { name: 'calendarTags.table.name', isTranslateName: true, sorter: true, key: 'tag' },
            { name: 'calendarTags.table.used', isTranslateName: true, sorter: true, key: 'usage_count' },
            { name: 'calendarTags.table.color', isTranslateName: true, },
            { name: customPagesStore.getCustomPagesName?.department, isTranslateName: false },
            { name: '' }
        ]
    }
}, { deep: true })

async function fetchCalendarTags() {
    state.error = {}
    state.isTableLoading = true
    try {
        const params = {
            page: currentTablePage,
            sortField: state.sortData.sortField,
            sortOrder: state.sortData.sortOrder,
            ...state.dataFilter
        }
        const response = await calendarTagService.getCalendarTags(params)
        if (response) {
            state.calendarTags = response
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function previous() {
    currentTablePage--
    fetchCalendarTags()
}

function next() {
    currentTablePage++
    fetchCalendarTags()
}

function sort(sortingData: any) {
    currentTablePage = 1
    state.sortData = {
        sortField: sortingData.column,
        sortOrder: sortingData.sort,
    }
    fetchCalendarTags()
}

function handleSearch(value: any) {
    currentTablePage = 1
    state.dataFilter.search = value?.[0] === '' ? [] : value
    fetchCalendarTags()
}

function deleteCalendarTagConfirmation(calendarTag: any) {
    state.selectedCalendarTag = calendarTag
    state.modal.isDeleteCalendarTagOpen = true
}

async function deleteCalendarTag() {
    state.error = {}
    state.isTableLoading = true
    try {
        const response = await calendarTagService.deleteCalendarTag(state.selectedCalendarTag.uuid)
        if (response?.message === 'Success.' || response?.message === 'Succes.') {
            fetchCalendarTags()
            successAlert(`${t('alert.success')}!`, `${t('calendarTags.alert.calendarTagSuccessfullyDeleted')}.`)
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}
</script>
