<template>
    <div>
        <NuxtLayout name="user">
            <Head>
                <Title>
                    {{ $t('dutySchedules.draft.pageTitle') }}
                    -
                    {{ runtimeConfig?.public?.appName }}
                </Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb>
                    <template #custom-link>
                        <div class="flex items-center">
                            <Icon name="heroicons:chevron-right" class="size-3 shrink-0 text-gray-400" aria-hidden="true" />
                            <button @click="navigateTo('/schedules')" class="ml-4 text-sm font-medium text-gray-500 hover:text-gray-700">
                                {{ customPagesStore.getCustomPagesName?.dutySchedules }}
                            </button>
                        </div>
                        <div class="flex items-center">
                            <Icon name="heroicons:chevron-right" class="size-3 shrink-0 text-gray-400" aria-hidden="true" />
                            <button @click="navigateTo('/schedules/draft')" class="ml-4 text-sm font-medium text-gray-500 hover:text-gray-700">
                                {{ $t('dutySchedules.draft.pageTitle') }}
                            </button>
                        </div>
                    </template>
                </Breadcrumb>
            </template>

            <template #header>
                <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span>{{ $t('dutySchedules.draft.pageTitle') }}</span>
                    <div class="flex items-center gap-1.5 bg-primary/10 border border-primary/20 rounded-lg px-2.5 py-1">
                        <svg class="w-3.5 h-3.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 5h2a1 1 0 001-1v-3a1 1 0 00-1-1h-2a1 1 0 00-1 1v3a1 1 0 001 1z"/></svg>
                        <span class="text-sm font-semibold text-primary">{{ departmentStore.getSelectedDepartmentName }}</span>
                    </div>
                    <NuxtLink to="/schedules"
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-slate-500 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-all whitespace-nowrap">
                        <Icon name="ph:arrow-left" class="w-3.5 h-3.5" />
                        {{ $t('dutySchedules.draft.backToPublished') }}
                    </NuxtLink>
                </div>
            </template>


            <template #settings>
                <div class="flex flex-wrap items-center gap-3" data-testid="draft-toolbar">
                <div class="flex flex-wrap items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                    <NuxtLink to="/schedules/draft/published"
                        class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:bg-white hover:text-primary hover:shadow-sm transition-all whitespace-nowrap">
                        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                        {{ $t('dutySchedules.published.seePrevious') }}
                    </NuxtLink>
                    <div class="hidden xl:block w-px h-4 bg-slate-200"></div>
                    <button class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:bg-white hover:text-primary hover:shadow-sm transition-all whitespace-nowrap"
                        @click="navigateTo('/schedules/draft/templates')">
                        <Icon name="ph:note" class="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{{ $t('dutySchedules.draftTemplates.draftTemplates') }}</span>
                    </button>
                    <div class="hidden xl:block w-px h-4 bg-slate-200"></div>
                    <button class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:bg-white hover:text-primary hover:shadow-sm transition-all whitespace-nowrap"
                        @click="state.modal.isPresetsOpen = true">
                        <Icon name="ph:list-dashes-bold" class="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{{ $t('dutySchedules.draft.preset.viewPresets') }}</span>
                    </button>
                    <div class="hidden xl:block w-px h-4 bg-slate-200"></div>
                    <button class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:bg-white hover:text-primary hover:shadow-sm transition-all whitespace-nowrap"
                        @click="state.modal.isSaveAsPresetOpen = true">
                        <Icon name="ph:floppy-disk" class="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{{ $t('dutySchedules.draft.preset.saveAsPreset') }}</span>
                    </button>
                    <div class="hidden xl:block w-px h-4 bg-slate-200"></div>
                    <button class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-red-500 hover:bg-white hover:text-red-600 hover:shadow-sm transition-all whitespace-nowrap"
                        data-testid="draft-delete-all"
                        @click="state.modal.isDeleteAllOpen = true">
                        <Icon name="ph:trash" class="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{{ $t('dutySchedules.draft.deleteAll.button') }}</span>
                    </button>
                </div>
                <Tooltip :text="$t('helpGuide.askMiloTooltip')">
                    <button type="button" :aria-label="$t('helpGuide.askMiloTooltip')" @click="askMilo()"
                        class="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-primary hover:text-primary text-slate-500 text-xs font-semibold transition-all shadow-sm flex-shrink-0">
                        <Icon name="ph:chat-circle-dots" class="h-3.5 w-3.5" aria-hidden="true" />
                        {{ $t('helpGuide.askMilo') }}
                    </button>
                </Tooltip>
                </div>
            </template>
            <template #guided-tour>
                <div class="flex flex-wrap items-center justify-end gap-2 flex-1" data-testid="draft-date-row">
                    <div class="hidden sm:block flex-1"></div>
                    <!-- Uge/månedsvisning toggle - præcis som udgivet vagtplan -->
                    <div id="schedule-date-picker-target" class="flex items-center"></div>
                    <div class="hidden lg:block h-5 w-px bg-slate-200" />
                    <div class="flex items-center bg-surface-100 rounded-lg p-0.5">
                        <button @click="state.calendarView = 'week'"
                            :class="[state.calendarView === 'week' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700', 'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all']">
                            <Icon name="ph:columns" class="h-3.5 w-3.5" aria-hidden="true" />
                            {{ $t('calendar.view.weekView') }}
                        </button>
                        <button @click="state.calendarView = 'month'"
                            :class="[state.calendarView === 'month' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700', 'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all']">
                            <Icon name="ph:calendar-dots" class="h-3.5 w-3.5" aria-hidden="true" />
                            {{ $t('calendar.view.monthView') }}
                        </button>
                    </div>

                    <div class="hidden lg:block h-5 w-px bg-slate-200" />

                    <button @click="state.modal.isShowAllShiftTypes = !state.modal.isShowAllShiftTypes"
                        class="text-primary text-xs font-medium hover:text-primary-700 hidden lg:block">
                        {{ $t('dutySchedules.showTheDistributionOfShiftTypes') }}
                    </button>

                    <div class="hidden lg:block h-5 w-px bg-slate-200" />

                    <!-- Offentliggør - grøn og unik -->
                    <button
                        class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white shadow-sm transition-all"
                        style="background: linear-gradient(135deg, #16a34a, #15803d); box-shadow: 0 2px 8px rgba(22,163,74,0.35)"
                        @click="state.modal.isPublishDraftOpen = true">
                        <Icon name="ph:rocket-launch" class="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{{ $t('dutySchedules.draft.publish') }}</span>
                    </button>
                </div>
            </template>

            <div class="space-y-2">

                <!-- Compact single-line draft-context strip (was a tall 2-line box). -->
                <div class="flex items-center gap-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-amber-800">
                    <Icon name="ph:pencil-simple-line" class="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                    <p class="text-xs leading-snug">
                        <span class="font-semibold">{{ $t('dutySchedules.draft.contextBanner.title') }}</span>
                        <span class="text-amber-600"> · {{ $t('dutySchedules.draft.contextBanner.selectedDepartment') }} <strong>{{ departmentStore.getSelectedDepartmentName }}</strong> — {{ $t('dutySchedules.draft.contextBanner.description') }}</span>
                    </p>
                </div>

                <ModulesUserDutyScheduleDraftWeekView ref="weekView"
                    v-if="state.calendarView === 'week' && state.hasContext"
                    :key="state.weekViewKey" :initialDate="state.initialDate"
                    @openPresets="state.modal.isPresetsOpen = true"
                    @openSavePreset="state.modal.isSaveAsPresetOpen = true"
                    @openPublish="state.modal.isPublishDraftOpen = true"
                    @bannerClosed="state.hideBanner = true" />

                <!-- Månedsvisning for kladde - bruger den udgivede vagtplans måneds-komponent men i kladde-kontekst -->
                <div v-if="state.calendarView === 'month' && state.hasContext"
                    class="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                    <svg class="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                        <p class="text-sm font-semibold text-amber-800">{{ $t('dutySchedules.draft.monthViewDraft.title') }}</p>
                        <p class="text-xs text-amber-700 mt-1">{{ $t('dutySchedules.draft.monthViewDraft.message') }}</p>
                        <button @click="state.calendarView = 'week'" class="mt-2 text-xs font-semibold text-amber-800 underline hover:text-amber-900">
                            {{ $t('dutySchedules.draft.monthViewDraft.switchToWeekView') }}
                        </button>
                    </div>
                </div>
            </div>

            <ModulesUserDutyScheduleDraftModalShiftTypes :isModalOpen="state.modal.isShowAllShiftTypes"
                @close="state.modal.isShowAllShiftTypes = false" />
            <ModulesUserDutyScheduleDraftModalPublish :isModalOpen="state.modal.isPublishDraftOpen"
                @close="state.modal.isPublishDraftOpen = false" @showDrafts="showDrafts" />
            <ModulesUserDutyScheduleDraftModalSelectDepartment
                :isModalOpen="state.modal.isSelectDepartmentModalOpen"
                @close="state.modal.isSelectDepartmentModalOpen = false"
                @select-department="selectDepartment" />
            <ModulesUserDutySchedulePresetsModalNew :isModalOpen="state.modal.isSaveAsPresetOpen"
                @close="state.modal.isSaveAsPresetOpen = false" />
            <ModulesUserDutySchedulePresetsModalTable :isModalOpen="state.modal.isPresetsOpen"
                @close="state.modal.isPresetsOpen = false"
                @applied="weekView?.refresh()" />
            <ModulesUserDutyScheduleDraftModalDeleteAll :isModalOpen="state.modal.isDeleteAllOpen"
                @close="state.modal.isDeleteAllOpen = false"
                @deleted="reloadPage" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
const runtimeConfig = useRuntimeConfig()
import { useCustomPagesStore } from '@/store/custom-pages'
import { useDepartmentStore } from '@/store/department'
import { useDraftDutyScheduleStore } from '@/store/draft-duty-schedule'
import { departmentService } from '@/components/api/user/DepartmentService'
import { userService } from '@/components/api/user/UserService'
import { isAllDepartments } from '@/utils/calendarExport'
import { useI18n } from 'vue-i18n'

const customPagesStore = useCustomPagesStore() as any
const departmentStore = useDepartmentStore() as any
const draftDutyScheduleStore = useDraftDutyScheduleStore() as any
const weekView = ref<any>(null)

const state = reactive({
    calendarView: 'week' as 'week' | 'month',
    hasContext: true,
    hideBanner: false,
    weekViewKey: 0,
    initialDate: '',
    modal: {
        isPublishDraftOpen: false,
        isShowAllShiftTypes: false,
        isSelectDepartmentModalOpen: false,
        isSaveAsPresetOpen: false,
        isPresetsOpen: false,
        isDeleteAllOpen: false,
    },
})

onMounted(() => {
    if (!localStorage.getItem('schedulesDraftContextHidden')) {
        state.hasContext = false
        state.modal.isSelectDepartmentModalOpen = true
    }
})

function selectDepartment() {
    state.hasContext = true
    state.modal.isSelectDepartmentModalOpen = false
}

// From "x draft shifts are still unpublished" to the week they start in. The count
// covers the whole company, so a chosen department could leave that week empty.
// Remounting the week view also drops any search or filter hiding them.
async function showDrafts(date: string) {
    state.modal.isPublishDraftOpen = false
    await switchToAllDepartments()
    draftDutyScheduleStore.setCurrentPageNumber(1)
    state.calendarView = 'week'
    state.initialDate = date
    state.weekViewKey++
}

async function switchToAllDepartments() {
    if (isAllDepartments(departmentStore.getSelectedDepartmentName, departmentStore.getSelectedDepartment)) return
    try {
        const departments = await departmentService.getAllDepartments({})
        const all = departments?.data?.find((item: any) => isAllDepartments(item?.name, item))
        if (!all) return
        await userService.updateSelectedDepartment({ department_uuid: all.uuid })
        departmentStore.setSelectedDepartment(all)
        departmentStore.setSelectedDepartmentName(all.name)
        departmentStore.setSelectedDepartmentColor(all.color)
    } catch {
        // The week still opens, for the department already chosen.
    }
}

function reloadPage() {
    state.modal.isDeleteAllOpen = false
    state.weekViewKey++
}

// Help on the duty schedule is Milo, answering from the help-desk articles.
// The static vagtplan-guide.html it replaces described a 2025 interface.
const i18nForMilo = useI18n()
function askMilo() {
    useObiyenChat().askAbout(['q1', 'q2', 'q3'].map((q) => i18nForMilo.t(`helpGuide.miloQuestions.schedules.${q}`)))
}
</script>
