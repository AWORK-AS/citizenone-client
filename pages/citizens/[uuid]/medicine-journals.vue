<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('citizens.tabs.medicineCard') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks">
                    <template #custom-link>
                        <ModulesUserCitizenBreadcrumbTrail />
                    </template>
                </Breadcrumb>
            </template>


            <div class="space-y-4">

                <ModulesUserCitizenDetailsHeader />
                <ModulesUserCitizenJournalTabs />

                <Alert type="danger" :text="state?.error?.message"
                    v-if="state.error?.message && state.error.message.length > 0" />

                <!-- STATUS STATS (the company can hide them, Settings -> Company) -->
                <div class="grid grid-cols-2 md:grid-cols-4 gap-3" v-if="!userStore.getUser?.company?.medicine_stats_hidden">
                    <button type="button" @click="toggleStatsFilter('overdue')"
                        :class="['rounded-xl border px-4 py-3 flex items-center gap-3 w-full text-left transition-all', state.statsFilter === 'overdue' ? 'border-red-400 bg-red-100 ring-2 ring-red-300' : 'border-red-200 bg-red-50 hover:bg-red-100', stats.overdue > 0 ? 'pulse-danger' : '']">
                        <div class="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                            <Icon name="ph:warning-circle" class="size-4 text-red-600" />
                        </div>
                        <div>
                            <p class="text-2xl font-semibold text-red-700 leading-none">
                                <AnimatedNumber :value="stats.overdue" />
                            </p>
                            <p class="text-xs text-red-500 mt-0.5">
                                {{ $t('citizens.medicineJournals.page.overdue') }}
                            </p>
                        </div>
                    </button>
                    <button type="button" @click="toggleStatsFilter('soon')"
                        :class="['rounded-xl border px-4 py-3 flex items-center gap-3 w-full text-left transition-all', state.statsFilter === 'soon' ? 'border-amber-400 bg-amber-100 ring-2 ring-amber-300' : 'border-amber-200 bg-amber-50 hover:bg-amber-100']">
                        <div class="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                            <Icon name="ph:clock" class="size-4 text-amber-600" />
                        </div>
                        <div>
                            <p class="text-2xl font-semibold text-amber-700 leading-none">
                                <AnimatedNumber :value="stats.dueSoon" />
                            </p>
                            <p class="text-xs text-amber-500 mt-0.5">
                                {{ $t('citizens.medicineJournals.page.dueSoon') }}
                            </p>
                        </div>
                    </button>
                    <button type="button" @click="toggleStatsFilter('given')"
                        :class="['rounded-xl border px-4 py-3 flex items-center gap-3 w-full text-left transition-all', state.statsFilter === 'given' ? 'border-green-400 bg-green-100 ring-2 ring-green-300' : 'border-green-200 bg-green-50 hover:bg-green-100']">
                        <div class="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                            <Icon name="ph:check-circle" class="size-4 text-green-600" />
                        </div>
                        <div>
                            <p class="text-2xl font-semibold text-green-700 leading-none">
                                <AnimatedNumber :value="stats.given" />
                            </p>
                            <p class="text-xs text-green-500 mt-0.5">
                                {{ $t('citizens.medicineJournals.page.givenToday') }}
                            </p>
                        </div>
                    </button>
                    <button type="button" @click="toggleStatsFilter('pending')"
                        :class="['rounded-xl border px-4 py-3 flex items-center gap-3 w-full text-left transition-all', state.statsFilter === 'pending' ? 'border-gray-400 bg-gray-100 ring-2 ring-gray-300' : 'border-gray-200 bg-gray-50 hover:bg-gray-100']">
                        <div class="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                            <Icon name="ph:hourglass" class="size-4 text-gray-500" />
                        </div>
                        <div>
                            <p class="text-2xl font-semibold text-gray-700 leading-none">
                                <AnimatedNumber :value="stats.pending" />
                            </p>
                            <p class="text-xs text-gray-500 mt-0.5">
                                {{ $t('citizens.medicineJournals.page.pending') }}
                            </p>
                        </div>
                    </button>
                </div>

                <!-- ALARM BANNERS (the company can hide them, Settings -> Company) -->
                <div class="space-y-2" v-if="alarmBanners.length > 0 && !userStore.getUser?.company?.medicine_alarm_banners_hidden">
                    <div v-for="alarm in alarmBanners" :key="alarm.uuid"
                        :class="['rounded-xl border px-4 py-3 flex items-start gap-3', alarm.type === 'overdue' ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200']">
                        <div
                            :class="['w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5', alarm.type === 'overdue' ? 'bg-red-100' : 'bg-amber-100']">
                            <Icon name="ph:warning-circle"
                                :class="alarm.type === 'overdue' ? 'text-red-600' : 'text-amber-600'" class="size-4" />
                        </div>
                        <div class="flex-1 min-w-0">
                            <p
                                :class="['text-sm font-medium', alarm.type === 'overdue' ? 'text-red-800' : 'text-amber-800']">
                                {{
                                    alarm.type === 'overdue' ? $t('citizens.medicineJournals.page.overdueLabel') :
                                        $t('citizens.medicineJournals.page.dueSoonLabel')
                                }}
                                {{ alarm.medicineName }} — {{ $t('citizens.medicineJournals.page.scheduledAt') }}
                                {{ alarm.time }}
                                <ModulesUserCitizenMedicineSelfAdministeredBadge v-if="alarm.medicine?.is_self_administered"
                                    class="ml-1 align-middle" />
                            </p>
                            <p
                                :class="['text-xs mt-0.5', alarm.type === 'overdue' ? 'text-red-600' : 'text-amber-600']">
                                {{ alarm.message }}
                            </p>
                        </div>
                        <button v-if="alarm.type === 'overdue'"
                            class="shrink-0 text-xs bg-red-600 text-white px-3 py-1.5 rounded-lg hover:bg-red-700 transition-colors"
                            @click="quickGive(alarm)">
                            {{ alarm.medicine?.is_self_administered
                                ? $t('citizens.medicineJournals.selfAdministered.handOutNow')
                                : $t('citizens.medicineJournals.page.giveNow') }}
                        </button>
                    </div>
                </div>


                <!-- ACTIVE STATS FILTER BANNER -->
                <div v-if="state.statsFilter"
                    class="flex items-center gap-2 px-3 py-2 bg-primary/5 border border-primary/20 rounded-lg">
                    <Icon name="ph:funnel" class="size-4 text-primary" />
                    <span class="text-sm text-primary">
                        {{ $t('citizens.medicineJournals.page.filtering') }}
                        <span v-if="state.statsFilter === 'overdue'" class="font-medium">
                            {{ $t('citizens.medicineJournals.page.overdue') }} ({{ stats.overdue }})
                        </span>
                        <span v-if="state.statsFilter === 'soon'" class="font-medium">
                            {{ $t('citizens.medicineJournals.page.dueSoon') }} ({{ stats.dueSoon }})
                        </span>
                        <span v-if="state.statsFilter === 'given'" class="font-medium">
                            {{ $t('citizens.medicineJournals.page.givenToday') }} ({{ stats.given }})
                        </span>
                        <span v-if="state.statsFilter === 'pending'" class="font-medium">
                            {{ $t('citizens.medicineJournals.page.pending') }} ({{ stats.pending }})
                        </span>
                    </span>
                    <button @click="state.statsFilter = null"
                        class="ml-auto text-xs text-primary hover:text-primary/70 flex items-center gap-1">
                        <Icon name="ph:x" class="size-3" /> {{ $t('citizens.medicineJournals.page.clearFilter') }}
                    </button>
                </div>

                <!-- Roadmap #610: show only the doses at one time of day, or one exact time. -->
                <ModulesUserCitizenMedicineTimeFilter v-model="timeFilter" :times="exactTimeOptions" />
                <div v-if="timeFilterActive" data-testid="time-filter-banner"
                    class="flex items-center gap-2 px-3 py-2 bg-primary/5 border border-primary/20 rounded-lg">
                    <Icon name="ph:clock" class="size-4 text-primary" />
                    <span class="text-sm text-primary">
                        {{ $t('citizens.medicineJournals.timeFilter.showing') }}
                        <span class="font-medium">{{ timeFilterLabel }}</span>
                        <span v-if="state.viewMode === 'day'" class="opacity-70">
                            · {{ $t('citizens.medicineJournals.timeFilter.doseCount', { n: shownDoseCountToday }, shownDoseCountToday) }}
                        </span>
                    </span>
                    <button @click="timeFilter = { slot: null, exact: null, showPn: false }" data-testid="time-filter-clear"
                        class="ml-auto text-xs text-primary hover:text-primary/70 flex items-center gap-1">
                        <Icon name="ph:x" class="size-3" /> {{ $t('citizens.medicineJournals.page.clearFilter') }}
                    </button>
                </div>

                <!-- FMK GK 1.2: this list is the provider's own plan, not the Shared Medication Record. -->
                <p v-if="hasFmkLicence" class="flex flex-wrap items-center gap-x-1.5 text-xs text-[#64748b]">
                    <Icon name="ph:info" class="size-4 shrink-0" aria-hidden="true" />
                    {{ $t('fmk.localList.note') }}
                    <NuxtLink :to="`/citizens/${citizenUuid}/fmk`" class="rounded font-semibold text-[#0f4c75] hover:text-[#1b6d8a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2dbab2]">{{ $t('fmk.localList.link') }}</NuxtLink>
                </p>

                <!-- TOOLBAR -->
                <div class="flex flex-col-reverse xl:flex-row xl:flex-wrap-reverse justify-between gap-3">
                    <div class="flex items-center gap-2 flex-wrap">
                        <div class="flex items-center bg-gray-100 rounded-lg p-1 gap-1 max-w-full overflow-x-auto">
                            <button v-for="mode in viewModes" :key="mode.key" @click="state.viewMode = mode.key"
                                :class="['shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all', state.viewMode === mode.key ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700']">
                                <Icon :name="mode.icon" class="size-4" />
                                {{ mode.label }}
                            </button>
                        </div>
                        <div v-if="state.viewMode === 'week'" class="flex items-center gap-1">
                            <button @click="navigateDate(-1)" class="p-1.5 rounded-lg hover:bg-gray-100">
                                <Icon name="ph:caret-left" class="size-4 text-gray-500" />
                            </button>
                            <span class="text-sm font-medium text-gray-700 min-w-40 text-center">
                                {{ currentPeriodLabel }}
                            </span>
                            <button @click="navigateDate(1)" class="p-1.5 rounded-lg hover:bg-gray-100">
                                <Icon name="ph:caret-right" class="size-4 text-gray-500" />
                            </button>
                            <button @click="goToToday"
                                class="text-xs text-primary border border-primary/30 px-2 py-1 rounded-md hover:bg-primary/5">
                                {{ $t('citizens.medicineJournals.page.today') }}
                            </button>
                        </div>
                    </div>
                    <!-- Find + actions: moves to its own line when it does not fit next to the view switcher -->
                    <div class="flex items-center gap-2 flex-wrap xl:flex-auto xl:justify-end">
                        <div class="w-full sm:flex-1 sm:min-w-0 lg:flex-none lg:w-64">
                            <TableSearch @search="handleSearch" />
                        </div>
                        <button type="button"
                            class="shrink-0 flex items-center gap-x-1.5 text-sm text-gray-600 hover:text-primary px-3 py-2 rounded-md border border-gray-200 hover:bg-gray-50 transition-colors"
                            @click="state.modal.isFilterMedicineOpen = true">
                            <Icon name="ic:outline-filter-list" class="w-5 h-5" />
                            <span>{{ $t('filter') }}</span>
                        </button>
                        <FormButton buttonStyle="primary" class="rounded-md shrink-0"
                            @click="state.modal.isAddMedicineOpen = true"
                            v-if="isAtLeast('Admin') || can('create_citizen_medicine')">
                            <Icon name="ph:plus" class="h-4 w-4" />
                            {{ $t('citizens.medicineJournals.newMedicine') }}
                        </FormButton>
                        <!-- Secondary actions: buttons on wide screens, folded into the "..."
                             menu below xl - they only fit inline from ~1220px up, and below that
                             they pushed search and filter off the edge of the toolbar. -->
                        <div class="hidden xl:flex xl:flex-wrap items-center gap-2">
                            <FormButton buttonStyle="action" class="rounded-md shrink-0"
                                @click="state.modal.isNewPouringOpen = true"
                                v-if="isAtLeast('Admin') || can('create_citizen_medicine')">
                                <Icon name="ph:flask" class="h-4 w-4" />
                                {{ $t('citizens.medicineJournals.newPouring') }}
                            </FormButton>
                            <FormButton buttonStyle="action" class="rounded-md shrink-0"
                                data-testid="new-planned-delivery"
                                @click="openNewPlannedDelivery()"
                                v-if="isAtLeast('Admin') || can('create_citizen_medicine')">
                                <Icon name="ph:package" class="h-4 w-4" />
                                {{ $t('citizens.medicineJournals.newPlannedDelivery') }}
                            </FormButton>
                            <FormButton buttonStyle="action" class="rounded-md shrink-0"
                                data-testid="open-planned-deliveries"
                                @click="state.modal.isPlannedDeliveriesOpen = true">
                                <Icon name="ph:clock-counter-clockwise" class="h-4 w-4" />
                                {{ $t('citizens.medicineJournals.newPlannedDeliveries') }}
                            </FormButton>
                            <FormButton buttonStyle="action" class="rounded-md shrink-0" v-if="hasFmkLicence"
                                @click="navigateTo(`/citizens/${citizenUuid}/fmk`)">
                                <Icon name="ph:pill" class="h-4 w-4" />
                                {{ $t('fmk.openShort') }}
                            </FormButton>
                        </div>
                        <!-- Secondary actions overflow -->
                        <Menu as="div" class="relative inline-block text-left shrink-0"
                            v-if="isAtLeast('Admin') || can('create_citizen_medicine') || can('update_citizen_medicine') || can('update_form_field_config')">
                            <MenuButton
                                class="flex items-center justify-center p-2 rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors">
                                <Icon name="ph:dots-three-bold" class="size-5" />
                            </MenuButton>
                            <transition enter-active-class="transition ease-out duration-100"
                                enter-from-class="transform opacity-0 scale-95"
                                enter-to-class="transform opacity-100 scale-100"
                                leave-active-class="transition ease-in duration-75"
                                leave-from-class="transform opacity-100 scale-100"
                                leave-to-class="transform opacity-0 scale-95">
                                <MenuItems
                                    class="absolute right-0 z-20 mt-2 w-60 origin-top-right rounded-md bg-white shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                                    <!-- Mirrors the secondary action buttons, which are hidden below
                                         xl so the toolbar does not stack four rows deep on a phone. -->
                                    <div class="py-1 xl:hidden border-b border-gray-100">
                                        <MenuItem v-if="isAtLeast('Admin') || can('create_citizen_medicine')"
                                            v-slot="{ active }">
                                        <button type="button" @click="state.modal.isNewPouringOpen = true"
                                            :class="[active ? 'bg-gray-100 text-gray-900' : 'text-gray-700', 'flex w-full items-center gap-2 px-4 py-2 text-sm']">
                                            <Icon name="ph:flask" class="size-4" />
                                            {{ $t('citizens.medicineJournals.newPouring') }}
                                        </button>
                                        </MenuItem>
                                        <MenuItem v-if="isAtLeast('Admin') || can('create_citizen_medicine')"
                                            v-slot="{ active }">
                                        <button type="button" @click="openNewPlannedDelivery()"
                                            :class="[active ? 'bg-gray-100 text-gray-900' : 'text-gray-700', 'flex w-full items-center gap-2 px-4 py-2 text-sm']">
                                            <Icon name="ph:package" class="size-4" />
                                            {{ $t('citizens.medicineJournals.newPlannedDelivery') }}
                                        </button>
                                        </MenuItem>
                                        <MenuItem v-slot="{ active }">
                                        <button type="button" @click="state.modal.isPlannedDeliveriesOpen = true"
                                            :class="[active ? 'bg-gray-100 text-gray-900' : 'text-gray-700', 'flex w-full items-center gap-2 px-4 py-2 text-sm']">
                                            <Icon name="ph:clock-counter-clockwise" class="size-4" />
                                            {{ $t('citizens.medicineJournals.newPlannedDeliveries') }}
                                        </button>
                                        </MenuItem>
                                        <MenuItem v-if="hasFmkLicence" v-slot="{ active }">
                                        <button type="button" @click="navigateTo(`/citizens/${citizenUuid}/fmk`)"
                                            :class="[active ? 'bg-gray-100 text-gray-900' : 'text-gray-700', 'flex w-full items-center gap-2 px-4 py-2 text-sm']">
                                            <Icon name="ph:pill" class="size-4" />
                                            {{ $t('fmk.open') }}
                                        </button>
                                        </MenuItem>
                                    </div>
                                    <div class="py-1">
                                        <MenuItem v-if="isAtLeast('Admin') || can('update_citizen_medicine')"
                                            v-slot="{ active }">
                                        <button type="button"
                                            @click="navigateToExternalLink('https://fmk-online.dk/fmk')"
                                            :class="[active ? 'bg-gray-100 text-gray-900' : 'text-gray-700', 'flex w-full items-center gap-2 px-4 py-2 text-sm']">
                                            <Icon name="ph:arrow-square-out" class="size-4" />
                                            {{ $t('citizens.medicineJournals.openFmkOnline') }}
                                        </button>
                                        </MenuItem>
                                        <MenuItem
                                            v-if="isAtLeast('Admin') || can('create_citizen_medicine') || can('update_citizen_medicine')"
                                            v-slot="{ active }">
                                        <button type="button" @click="state.modal.isDownloadMedicineOverviewOpen = true"
                                            :class="[active ? 'bg-gray-100 text-gray-900' : 'text-gray-700', 'flex w-full items-center gap-2 px-4 py-2 text-sm']">
                                            <Icon name="ph:download" class="size-4" />
                                            {{ $t('citizens.medicineJournals.downloadOverview') }}
                                        </button>
                                        </MenuItem>
                                        <MenuItem v-slot="{ active }">
                                        <button type="button" @click="downloadCurrentMedicineList()"
                                            :class="[active ? 'bg-gray-100 text-gray-900' : 'text-gray-700', 'flex w-full items-center gap-2 px-4 py-2 text-sm']">
                                            <Icon name="ph:list-checks" class="size-4" />
                                            {{ $t('citizens.medicineJournals.downloadCurrentList') }}
                                        </button>
                                        </MenuItem>
                                        <!-- Roadmap #507 -->
                                        <MenuItem v-slot="{ active }">
                                        <button type="button" data-testid="open-given-medicine-export"
                                            @click="state.modal.isGivenMedicineExportOpen = true"
                                            :class="[active ? 'bg-gray-100 text-gray-900' : 'text-gray-700', 'flex w-full items-center gap-2 px-4 py-2 text-sm']">
                                            <Icon name="ph:microsoft-excel-logo" class="size-4" />
                                            {{ $t('givenMedicineExport.menu') }}
                                        </button>
                                        </MenuItem>
                                        <MenuItem v-if="isAtLeast('Admin') || can('update_form_field_config')"
                                            v-slot="{ active }">
                                        <button type="button" @click="navigateTo('/citizens/medicine-form-config')"
                                            :class="[active ? 'bg-gray-100 text-gray-900' : 'text-gray-700', 'flex w-full items-center gap-2 px-4 py-2 text-sm']">
                                            <Icon name="ph:gear" class="size-4" />
                                            {{ $t('citizens.editMedicineForm') }}
                                        </button>
                                        </MenuItem>
                                    </div>
                                </MenuItems>
                            </transition>
                        </Menu>
                    </div>
                </div>

                <!-- Bulk give -->
                <div v-if="visibleMedicines.length > 0 && (state.viewMode === 'day' || state.viewMode === 'list')"
                    class="flex flex-wrap items-center gap-3 p-3 rounded-xl border"
                    :class="citizenMedicineStore.getSelectedMedicines?.length > 0
                        ? 'bg-primary/5 border-primary/20'
                        : 'bg-gray-50 border-gray-200'">
                    <button type="button" @click="toggleSelectAll"
                        class="flex items-center gap-2 text-sm font-medium"
                        :class="citizenMedicineStore.getSelectedMedicines?.length > 0 ? 'text-primary' : 'text-gray-600 hover:text-gray-800'">
                        <FormCheckbox id="select_all_medicines" :value="isAllSelected" class="pointer-events-none" />
                        {{ isAllSelected
                            ? $t('citizens.medicineJournals.page.deselectAll')
                            : $t('citizens.medicineJournals.page.selectAll') }}
                    </button>

                    <span v-if="citizenMedicineStore.getSelectedMedicines?.length > 0"
                        class="text-sm text-primary font-medium">
                        {{ $t('citizens.medicineJournals.page.medicinesSelected', {
                            n: citizenMedicineStore.getSelectedMedicines.length
                        })
                        }}
                    </span>

                    <div class="flex flex-wrap items-center gap-2 ml-auto"
                        v-if="canGiveMedicine">
                        <FormButton buttonStyle="cancel" class="rounded-md"
                            v-if="dueNowDoses.length > 0 && citizenMedicineStore.getSelectedMedicines?.length === 0"
                            @click="state.modal.isGiveAllDueOpen = true">
                            <Icon name="ph:lightning" class="h-4 w-4" />
                            {{ $t('citizens.medicineJournals.page.giveAllDueNow', { n: dueNowDoses.length }) }}
                        </FormButton>
                        <FormButton buttonStyle="action" class="rounded-md"
                            v-if="citizenMedicineStore.getSelectedMedicines?.length > 0"
                            @click="state.modal.isGiveMedicinesOpen = true">
                            <Icon name="ph:plus" class="h-4 w-4" />
                            {{ $t('citizens.medicineJournals.history.giveAllMedicines') }}
                        </FormButton>
                        <FormButton buttonStyle="secondary" class="rounded-md"
                            data-testid="bulk-planned-delivery"
                            v-if="citizenMedicineStore.getSelectedMedicines?.length > 0 && (isAtLeast('Admin') || can('create_citizen_medicine'))"
                            @click="openNewPlannedDelivery(citizenMedicineStore.getSelectedMedicines)">
                            <Icon name="ph:package" class="h-4 w-4" />
                            {{ $t('citizens.medicineJournals.newPlannedDelivery') }}
                        </FormButton>
                        <FormButton buttonStyle="secondary" class="rounded-md"
                            v-if="citizenMedicineStore.getSelectedMedicines?.length > 0"
                            @click="state.modal.isBatchDispenseOpen = true">
                            <Icon name="ph:calendar-plus" class="h-4 w-4" />
                            {{ $t('citizens.medicineJournals.history.batchDispense.button') }}
                        </FormButton>
                    </div>
                </div>

                <!-- DAY VIEW -->
                <div v-if="state.viewMode === 'day'" class="space-y-4">
                    <div v-if="state.isTableLoading" class="space-y-2 py-2">
                        <div v-for="n in 5" :key="n"
                            class="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-4 animate-pulse">
                            <div class="size-4 rounded bg-gray-200 shrink-0"></div>
                            <div class="flex-1 space-y-2">
                                <div class="h-3 w-1/3 rounded bg-gray-200"></div>
                                <div class="h-2.5 w-1/4 rounded bg-gray-100"></div>
                            </div>
                            <div class="hidden h-3 w-16 rounded bg-gray-200 sm:block"></div>
                            <div class="flex gap-1.5">
                                <div class="size-6 rounded bg-gray-100"></div>
                                <div class="size-6 rounded bg-gray-100"></div>
                            </div>
                        </div>
                    </div>
                    <div v-else-if="!allMedicines.length"
                        class="border-2 border-gray-200 border-dashed rounded-xl flex flex-col items-center justify-center min-h-48 gap-3">
                        <Icon name="ph:pill" class="size-10 text-gray-300" />
                        <p class="text-sm text-gray-400">
                            {{ $t('citizens.medicineJournals.page.noActiveMedicines') }}
                        </p>
                        <!-- The other three actions are in the toolbar right above. -->
                        <div class="flex flex-wrap items-center justify-center gap-2">
                            <FormButton buttonStyle="primary" class="rounded-md"
                                @click="state.modal.isAddMedicineOpen = true"
                                v-if="isAtLeast('Admin') || can('create_citizen_medicine')">
                                <Icon name="ph:plus" class="h-4 w-4" />
                                {{ $t('citizens.medicineJournals.page.addMedicine') }}
                            </FormButton>
                        </div>
                    </div>

                    <div v-else class="rounded-xl border border-gray-200 overflow-hidden">
                        <div class="flex items-center justify-between px-5 py-3 bg-primary text-white">
                            <div class="flex items-center gap-3">
                                <Icon name="ph:calendar" class="size-4 opacity-80" />
                                <span class="font-semibold text-sm capitalize">
                                    {{ todayLabel }}
                                </span>
                                <span class="text-xs bg-white/20 px-2 py-0.5 rounded-full font-medium">
                                    {{ $t('citizens.medicineJournals.page.today') }}
                                </span>
                            </div>
                            <div class="flex items-center gap-3 text-xs opacity-80">
                                <span v-if="stats.overdue > 0" class="flex items-center gap-1">
                                    <span class="w-2 h-2 rounded-full bg-red-400 inline-block"></span>
                                    {{ $t('citizens.medicineJournals.page.overdueCountText', { n: stats.overdue }) }}
                                </span>
                                <span v-if="stats.given > 0" class="flex items-center gap-1">
                                    <span class="w-2 h-2 rounded-full bg-green-400 inline-block"></span>
                                    {{ $t('citizens.medicineJournals.page.givenCountText', { n: stats.given }) }}
                                </span>
                                <span v-if="stats.pending > 0" class="flex items-center gap-1">
                                    <span class="w-2 h-2 rounded-full bg-gray-300 inline-block"></span>
                                    {{ $t('citizens.medicineJournals.page.pendingCountText', { n: stats.pending }) }}
                                </span>
                            </div>
                        </div>

                        <div v-if="regularMedicines.length > 0">
                            <!-- Many dose times push the fixed-width slot columns past a tablet's
                                 viewport. The grid gets an explicit min-width and scrolls here, so
                                 the later columns stay reachable instead of being clipped by the
                                 card's overflow-hidden. -->
                            <div class="overflow-x-auto">
                                <div v-if="timeColumns.length > 0" class="bg-gray-50 border-b border-gray-200"
                                    :style="gridStyle(timeColumns.length)">
                                    <div
                                        class="sticky left-0 z-20 bg-gray-50 border-r border-gray-200 px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                        {{ $t('citizens.medicineJournals.table.medicine') }}
                                    </div>
                                    <div v-for="time in timeColumns" :key="time"
                                        class="px-3 py-2.5 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide border-l border-gray-200">
                                        {{ time }}
                                    </div>
                                </div>

                                <div v-for="(medicine, medicineIndex) in filteredRegularMedicines" :key="medicine.uuid"
                                    :data-uuid="medicine.uuid"
                                    :class="['border-b border-gray-100 last:border-b-0', (medicineIndex as number) % 2 === 1 ? 'bg-gray-50' : 'bg-white', medicine.is_deactivated ? 'opacity-40' : '']"
                                    :style="gridStyle(timeColumns.length)">

                                    <div
                                        :class="['sticky left-0 z-10 border-r border-gray-200 px-4 py-3 flex flex-wrap items-start gap-3', (medicineIndex as number) % 2 === 1 ? 'bg-gray-50' : 'bg-white']">
                                        <FormCheckbox :id="`m_${medicine.uuid}`"
                                            :value="citizenMedicineStore.getSelectedMedicines?.includes(medicine.uuid)"
                                            @click="addRemoveMedicine(medicine)" class="mt-0.5 shrink-0" />
                                        <div class="min-w-40 flex-1">
                                            <div class="flex items-center gap-1.5 min-w-0">
                                                <p class="text-sm font-medium text-gray-900 truncate">
                                                    {{ getMedicineName(medicine) }}
                                                </p>
                                                <ModulesUserFmkFromFmkBadge v-if="medicine.is_from_fmk" />
                                                <ModulesUserCitizenMedicineSelfAdministeredBadge v-if="medicine.is_self_administered" />
                                                <Tooltip v-if="medicine?.description" :text="medicine.description"
                                                    :wrap="true" class="shrink-0">
                                                    <Icon name="ph:info"
                                                        class="size-3.5 text-primary/60 hover:text-primary cursor-default" />
                                                </Tooltip>
                                                <Tooltip v-if="medicine?.treatment_reason"
                                                    :text="`${$t('citizens.medicineJournals.form.treatmentReason')}: ${medicine.treatment_reason}`"
                                                    :wrap="true" class="shrink-0">
                                                    <Icon name="ph:clipboard-text"
                                                        class="size-3.5 text-primary/60 hover:text-primary cursor-default" />
                                                </Tooltip>
                                            </div>
                                            <p class="text-xs text-gray-500">
                                                {{ medicine?.medicine?.ingredients }}
                                                <span v-if="medicine?.strength"> ·
                                                    {{ medicine?.strength }}
                                                    ·
                                                    {{
                                                        medicine?.mass_unit?.name ? ' ' + medicine.mass_unit.name : ''
                                                    }}
                                                </span>
                                            </p>
                                            <p class="text-xs text-gray-500">
                                                {{ $t('citizens.medicineJournals.form.maxDailyDose') }}:
                                                {{ medicine?.max_daily_dose }}
                                            </p>
                                            <p v-if="medicine?.created_at" class="text-xs text-gray-400">
                                                {{ $t('citizens.medicineJournals.createdOn') }}:
                                                {{ formatDateToReadable(medicine.created_at) }}
                                            </p>
                                            <p v-if="medicine?.next_administration_date" class="text-xs text-primary font-medium">
                                                {{ $t('citizens.medicineJournals.nextAdministrationDate') }}:
                                                {{ formatDateWithWeekdayToReadable(medicine.next_administration_date) }}
                                                <span v-if="countsFromCreationDay(medicine)" class="font-normal text-gray-500">
                                                    ({{ $t('citizens.medicineJournals.nextAdministrationCountedFrom', { date: formatDateToReadable(medicine.created_at) }) }})
                                                </span>
                                            </p>
                                            <div class="flex gap-1 flex-wrap mt-1">
                                                <Tooltip v-if="medicine?.is_expired"
                                                    :text="$t('citizens.medicineJournals.page.expiredCheckDate')">
                                                    <span
                                                        class="inline-flex items-center gap-1 text-xs bg-red-100 text-red-700 border border-red-200 px-1.5 py-0.5 rounded font-medium">
                                                        <Icon name="ph:warning-circle" class="size-3" />
                                                        {{ t('citizens.medicineJournals.page.expired') }}
                                                    </span>
                                                </Tooltip>
                                                <Tooltip
                                                    v-if="isFieldVisible('current_stocks') && medicine?.current_stocks !== null && medicine?.current_stocks <= 5 && medicine?.current_stocks >= 0"
                                                    :text="$t('citizens.medicineJournals.page.lowStockOnly', { n: medicine?.current_stocks })">
                                                    <span
                                                        class="inline-flex items-center gap-1 text-xs bg-amber-100 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded font-medium">
                                                        <Icon name="ph:warning" class="size-3" />
                                                        {{ $t('citizens.medicineJournals.page.lowStock') }}
                                                    </span>
                                                </Tooltip>
                                            </div>
                                            <!-- Dosage per time slot -->
                                            <div v-if="medicine?.dosage_status_by_date?.[todayStr]?.length"
                                                class="flex gap-1 flex-wrap mt-1.5">
                                                <span v-for="d in tf(medicine.dosage_status_by_date[todayStr])" :key="d.time"
                                                    class="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-full font-semibold">
                                                    <Icon name="ph:pill" class="size-3" />
                                                    {{ d.dosage }}
                                                    <span class="font-normal opacity-70">@ {{ d.time }}</span>
                                                </span>
                                            </div>
                                        </div>
                                        <div class="flex items-center gap-0.5 shrink-0">
                                            <Tooltip :text="$t('citizens.medicineJournals.table.actions.view')">
                                                <button :aria-label="$t('citizens.medicineJournals.table.actions.view')" type="button"
                                                    class="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                                                    @click="viewMedicine(medicine)">
                                                    <Icon name="ph:eye" class="size-4" />
                                                </button>
                                            </Tooltip>
                                            <Tooltip :text="$t('citizens.medicineJournals.table.actions.medicineHistory')">
                                                <button :aria-label="$t('citizens.medicineJournals.table.actions.medicineHistory')" type="button"
                                                    class="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                                                    @click="viewMedicineHistory(medicine)">
                                                    <Icon name="ph:files" class="size-4" />
                                                </button>
                                            </Tooltip>
                                            <Tooltip :text="$t('citizens.medicineJournals.table.actions.pouringHistory')">
                                                <button :aria-label="$t('citizens.medicineJournals.table.actions.pouringHistory')" type="button"
                                                    class="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                                                    @click="viewPouringHistory(medicine)">
                                                    <Icon name="ph:clock-counter-clockwise" class="size-4" />
                                                </button>
                                            </Tooltip>
                                            <Tooltip v-if="medicine?.is_editable && (isAtLeast('Admin') || can('update_citizen_medicine'))"
                                                :text="$t('citizens.medicineJournals.table.actions.edit')">
                                                <button :aria-label="$t('citizens.medicineJournals.table.actions.edit')" type="button"
                                                    class="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                                                    @click="editMedicine(medicine)">
                                                    <Icon name="ph:pencil-simple" class="size-4" />
                                                </button>
                                            </Tooltip>
                                            <!-- Same rule as the List view and the server: deactivating needs delete rights, re-activating update rights. -->
                                            <Tooltip v-if="!medicine?.is_deactivated && (isAtLeast('Admin') || can('delete_citizen_medicine'))"
                                                :text="$t('citizens.medicineJournals.table.actions.deactivate')">
                                                <button :aria-label="$t('citizens.medicineJournals.table.actions.deactivate')" type="button"
                                                    class="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500"
                                                    @click="confirmMedicineDeactivation(medicine)">
                                                    <Icon name="ph:x" class="size-4" />
                                                </button>
                                            </Tooltip>
                                            <Tooltip v-else-if="medicine?.is_deactivated && (isAtLeast('Admin') || can('update_citizen_medicine'))"
                                                :text="$t('citizens.medicineJournals.table.actions.activate')">
                                                <button :aria-label="$t('citizens.medicineJournals.table.actions.activate')" type="button"
                                                    class="p-1.5 rounded hover:bg-green-50 text-gray-400 hover:text-green-600"
                                                    @click="confirmMedicineActivation(medicine)">
                                                    <Icon name="ph:check" class="size-4" />
                                                </button>
                                            </Tooltip>
                                        </div>
                                    </div>

                                    <div v-for="time in timeColumns" :key="time"
                                        class="border-l border-gray-100 px-2 py-3 flex flex-col items-center justify-center gap-1">
                                        <template v-if="getDosageForTime(medicine, time)">
                                            <Tooltip :text="getSlotTooltip(getDosageForTime(medicine, time), time)"
                                                position="left">
                                                <button :aria-label="getSlotTooltip(getDosageForTime(medicine, time), time)" type="button"
                                                    @click="openGiveMedicine(medicine, getDosageForTime(medicine, time))"
                                                    :class="['inline-flex flex-col items-center gap-0.5 text-xs px-2.5 py-2 rounded-lg font-medium border min-w-16', getSlotClass(getDosageForTime(medicine, time), time)]">
                                                    <Icon :name="getSlotIcon(getDosageForTime(medicine, time))"
                                                        class="size-3.5" />
                                                    <span>
                                                        {{ getDosageForTime(medicine, time)?.dosage ?? '' }}
                                                    </span>
                                                </button>
                                            </Tooltip>
                                            <span class="text-xs text-center truncate"
                                                :class="getSlotTimeClass(getDosageForTime(medicine, time), time)">
                                                {{ getSlotTimeLabel(getDosageForTime(medicine, time), time) }}
                                            </span>
                                        </template>
                                        <template v-else>
                                            <span class="text-gray-200 text-xl">—</span>
                                        </template>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- On pause: between two treatment periods today (e.g. a pill's 7-day break).
                             Not due, so not in the round above, but still the citizen's medicine
                             (AW-2026-12288). -->
                        <div v-if="pausedMedicines.length > 0" class="border-t border-dashed border-gray-200"
                            data-testid="paused-medicines">
                            <button type="button"
                                class="w-full flex items-center justify-between px-5 py-2.5 bg-gray-50 hover:bg-gray-100 text-sm"
                                :aria-expanded="state.pausedExpanded"
                                @click="state.pausedExpanded = !state.pausedExpanded">
                                <div class="flex items-center gap-2 text-gray-500 font-medium">
                                    <Icon name="ph:pause-circle" class="size-4" />
                                    {{ $t('citizens.medicineJournals.page.pausedMedicines') }} —
                                    {{ pausedMedicines.length }}
                                    {{ $t('citizens.medicineJournals.table.medicine').toLowerCase() }}
                                </div>
                                <Icon :name="state.pausedExpanded ? 'ph:caret-up' : 'ph:caret-down'"
                                    class="size-4 text-gray-400" />
                            </button>
                            <div v-if="state.pausedExpanded">
                                <div v-for="medicine in pausedMedicines" :key="medicine.uuid" :data-uuid="medicine.uuid"
                                    class="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 border-t border-gray-100">
                                    <div class="flex-1 min-w-40">
                                        <div class="flex items-center gap-1.5 min-w-0">
                                            <p class="text-sm font-medium text-gray-900">{{ getMedicineName(medicine) }}</p>
                                            <ModulesUserFmkFromFmkBadge v-if="medicine.is_from_fmk" />
                                        </div>
                                        <p class="text-xs text-gray-500">
                                            {{ medicine?.medicine?.ingredients }}
                                            <span v-if="medicine?.strength">· {{ medicine.strength }}</span>
                                        </p>
                                    </div>
                                    <span class="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                                        <Icon name="ph:pause" class="size-3" aria-hidden="true" />
                                        <template v-if="medicine.pause?.until">
                                            {{ $t('citizens.medicineJournals.page.pausedUntil', { date: formatDateToReadable(medicine.pause.until) }) }}
                                        </template>
                                        <template v-else>
                                            {{ $t('citizens.medicineJournals.page.pausedNoNextPeriod') }}
                                        </template>
                                    </span>
                                    <div class="flex items-center gap-0.5 shrink-0">
                                        <Tooltip :text="$t('citizens.medicineJournals.table.actions.view')">
                                            <button :aria-label="$t('citizens.medicineJournals.table.actions.view')" type="button"
                                                class="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                                                @click="viewMedicine(medicine)">
                                                <Icon name="ph:eye" class="size-4" />
                                            </button>
                                        </Tooltip>
                                        <Tooltip v-if="medicine?.is_editable && (isAtLeast('Admin') || can('update_citizen_medicine'))"
                                            :text="$t('citizens.medicineJournals.table.actions.edit')">
                                            <button :aria-label="$t('citizens.medicineJournals.table.actions.edit')" type="button"
                                                class="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                                                @click="editMedicine(medicine)">
                                                <Icon name="ph:pencil-simple" class="size-4" />
                                            </button>
                                        </Tooltip>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- PN section -->
                        <div v-if="shownPnMedicines.length > 0" class="border-t border-dashed border-gray-200">
                            <button type="button"
                                class="w-full flex items-center justify-between px-5 py-2.5 bg-gray-50 hover:bg-gray-100 text-sm"
                                @click="state.pnExpanded = !state.pnExpanded">
                                <div class="flex items-center gap-2 text-gray-500 font-medium">
                                    <Icon name="ph:clock-countdown" class="size-4" />
                                    {{ $t('citizens.medicineJournals.page.pnMedicineAsNeeded') }} —
                                    {{ shownPnMedicines.length }}
                                    {{ $t('citizens.medicineJournals.table.medicine').toLowerCase() }}
                                </div>
                                <Icon :name="state.pnExpanded ? 'ph:caret-up' : 'ph:caret-down'"
                                    class="size-4 text-gray-400" />
                            </button>
                            <div v-if="state.pnExpanded">
                                <div v-for="medicine in shownPnMedicines" :key="medicine.uuid" :data-uuid="medicine.uuid"
                                    class="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 border-t border-gray-100 hover:bg-gray-50/50">
                                    <FormCheckbox :id="`pn_${medicine.uuid}`"
                                        :value="citizenMedicineStore.getSelectedMedicines?.includes(medicine.uuid)"
                                        @click="addRemoveMedicine(medicine)" />
                                    <div class="flex-1 min-w-40">
                                        <div class="flex items-center gap-1.5 min-w-0">
                                            <p class="text-sm font-medium text-gray-900">
                                                {{ getMedicineName(medicine) }}
                                            </p>
                                            <ModulesUserFmkFromFmkBadge v-if="medicine.is_from_fmk" />
                                            <ModulesUserCitizenMedicineSelfAdministeredBadge v-if="medicine.is_self_administered" />
                                            <Tooltip v-if="medicine?.description" :text="medicine.description"
                                                :wrap="true" class="shrink-0">
                                                <Icon name="ph:info"
                                                    class="size-3.5 text-primary/60 hover:text-primary cursor-default" />
                                            </Tooltip>
                                            <Tooltip v-if="medicine?.treatment_reason"
                                                :text="`${$t('citizens.medicineJournals.form.treatmentReason')}: ${medicine.treatment_reason}`"
                                                :wrap="true" class="shrink-0">
                                                <Icon name="ph:clipboard-text"
                                                    class="size-3.5 text-primary/60 hover:text-primary cursor-default" />
                                            </Tooltip>
                                        </div>
                                        <p class="text-xs text-gray-500">
                                            {{ medicine?.medicine?.ingredients }}
                                            <span v-if="medicine?.strength">
                                                · {{ medicine?.strength }}
                                                {{
                                                    medicine?.mass_unit?.name ?
                                                        ' · ' + medicine.mass_unit.name : ''
                                                }}
                                            </span>
                                        </p>
                                        <p class="text-xs text-gray-500">
                                            {{ $t('citizens.medicineJournals.form.maxDailyDose') }}:
                                            {{ medicine?.max_daily_dose }}
                                        </p>
                                        <p v-if="medicine?.created_at" class="text-xs text-gray-400">
                                            {{ $t('citizens.medicineJournals.createdOn') }}:
                                            {{ formatDateToReadable(medicine.created_at) }}
                                        </p>
                                        <!-- Dosage for PN -->
                                        <div v-if="medicine?.dosage_status_by_date?.[todayStr]?.length"
                                            class="flex gap-1 flex-wrap mt-1">
                                            <span v-for="d in medicine.dosage_status_by_date[todayStr]"
                                                :key="d.time ?? 'pn'"
                                                class="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-full font-semibold">
                                                <Icon name="ph:pill" class="size-3" />
                                                {{ d.dosage }}
                                            </span>
                                        </div>
                                    </div>
                                    <Badge type="primary" class="shrink-0">
                                        <p class="text-xxs">PN</p>
                                    </Badge>
                                    <Tooltip
                                        v-if="pnMinutesRemaining(medicine) !== null"
                                        :text="$t('citizens.medicineJournals.page.lastGivenHoursAgo', { hours: Math.round(pnMinutesSinceLastGiven(medicine) / 60 * 10) / 10, remaining: Math.round(pnMinutesRemaining(medicine) / 60 * 10) / 10 })">
                                        <span
                                            class="inline-flex items-center gap-1 text-xs bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-lg font-medium">
                                            <Icon name="ph:warning" class="size-3" />
                                            {{
                                                $t('citizens.medicineJournals.page.hoursLeft',
                                                    { hours: Math.round(pnMinutesRemaining(medicine) / 60 * 10) / 10 })
                                            }}
                                        </span>
                                    </Tooltip>
                                    <ModulesUserFmkFillPlanButton v-if="awaitsFmkPlan(medicine) && medicine?.is_editable && (isAtLeast('Admin') || can('update_citizen_medicine'))" @click="editMedicine(medicine)" />
                                    <FormButton v-if="!awaitsFmkPlan(medicine)" buttonStyle="action" class="rounded-md text-xs shrink-0"
                                        @click="givePNMedicine(medicine)">
                                        <Icon name="ph:plus" class="size-3" />
                                        {{ medicine.is_self_administered ? $t('citizens.medicineJournals.page.handOutPN') : $t('citizens.medicineJournals.page.givePN') }}
                                    </FormButton>
                                    <Tooltip :text="$t('citizens.medicineJournals.table.actions.view')">
                                        <button :aria-label="$t('citizens.medicineJournals.table.actions.view')" type="button"
                                            class="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                                            @click="viewMedicine(medicine)">
                                            <Icon name="ph:eye" class="size-4" />
                                        </button>
                                    </Tooltip>
                                    <button type="button"
                                        class="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                                        @click="viewMedicineHistory(medicine)">
                                        <Icon name="ph:files" class="size-4" />
                                    </button>
                                    <Tooltip :text="$t('citizens.medicineJournals.table.actions.pouringHistory')">
                                        <button :aria-label="$t('citizens.medicineJournals.table.actions.pouringHistory')" type="button"
                                            class="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                                            @click="viewPouringHistory(medicine)">
                                            <Icon name="ph:clock-counter-clockwise" class="size-4" />
                                        </button>
                                    </Tooltip>
                                    <button v-if="medicine?.is_editable && (isAtLeast('Admin') || can('update_citizen_medicine'))" type="button"
                                        class="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600"
                                        @click="editMedicine(medicine)">
                                        <Icon name="ph:pencil-simple" class="size-4" />
                                    </button>
                                    <!-- AW-2026-11240: a PN prescription made twice by mistake could only be deactivated from the
                                         List view; the Day view had no button for PN rows. -->
                                    <Tooltip v-if="!medicine?.is_deactivated && (isAtLeast('Admin') || can('delete_citizen_medicine'))"
                                        :text="$t('citizens.medicineJournals.table.actions.deactivate')">
                                        <button :aria-label="$t('citizens.medicineJournals.table.actions.deactivate')" type="button"
                                            class="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500"
                                            @click="confirmMedicineDeactivation(medicine)">
                                            <Icon name="ph:x" class="size-4" />
                                        </button>
                                    </Tooltip>
                                    <Tooltip v-else-if="medicine?.is_deactivated && (isAtLeast('Admin') || can('update_citizen_medicine'))"
                                        :text="$t('citizens.medicineJournals.table.actions.activate')">
                                        <button :aria-label="$t('citizens.medicineJournals.table.actions.activate')" type="button"
                                            class="p-1.5 rounded hover:bg-green-50 text-gray-400 hover:text-green-600"
                                            @click="confirmMedicineActivation(medicine)">
                                            <Icon name="ph:check" class="size-4" />
                                        </button>
                                    </Tooltip>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="flex items-center justify-between gap-3 flex-wrap mt-2">
                        <div class="flex items-center gap-x-1 text-sm text-gray-600">
                            <span>{{ $t('entriesPerPage') }}:</span>
                            <select class="focus:outline-none bg-transparent" @change="changePageLength">
                                <option v-for="(pageLength, pageLengthIndex) in [10, 20, 30, 40, 50, 100, 500]"
                                    :key="pageLengthIndex" :value="pageLength"
                                    :selected="state.currentPageLength === pageLength">
                                    {{ pageLength }}
                                </option>
                            </select>
                        </div>
                        <Pagination :data="state.medicines" @previous="previous" @next="next" />
                    </div>
                </div>

                <!-- WEEK VIEW -->
                <div v-if="state.viewMode === 'week'" class="rounded-xl border border-gray-200 overflow-hidden">
                    <div v-if="state.isTableLoading" class="space-y-2 py-2">
                        <div v-for="n in 5" :key="n"
                            class="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-4 animate-pulse">
                            <div class="size-4 rounded bg-gray-200 shrink-0"></div>
                            <div class="flex-1 space-y-2">
                                <div class="h-3 w-1/3 rounded bg-gray-200"></div>
                                <div class="h-2.5 w-1/4 rounded bg-gray-100"></div>
                            </div>
                            <div class="hidden h-3 w-16 rounded bg-gray-200 sm:block"></div>
                            <div class="flex gap-1.5">
                                <div class="size-6 rounded bg-gray-100"></div>
                                <div class="size-6 rounded bg-gray-100"></div>
                            </div>
                        </div>
                    </div>
                    <div v-else>
                        <div class="bg-primary text-white px-5 py-3 flex items-center justify-between">
                            <span class="font-semibold text-sm">
                                {{ currentPeriodLabel }}
                            </span>
                            <div class="flex items-center gap-4 text-xs opacity-80">
                                <span class="flex items-center gap-1.5">
                                    <span class="w-2.5 h-2.5 rounded-sm bg-green-400 inline-block"></span>
                                    {{ $t('citizens.medicineJournals.page.givenLegend') }}
                                </span>
                                <span class="flex items-center gap-1.5">
                                    <span class="w-2.5 h-2.5 rounded-sm bg-red-400 inline-block"></span>
                                    {{ $t('citizens.medicineJournals.page.overdueDeviation') }}
                                </span>
                                <span class="flex items-center gap-1.5">
                                    <span class="w-2.5 h-2.5 rounded-sm bg-gray-300 inline-block"></span>
                                    {{ $t('citizens.medicineJournals.page.pendingLegend') }}
                                </span>
                            </div>
                        </div>
                        <div class="overflow-x-auto">
                            <table class="co-table w-full border-collapse" style="min-width: 920px;">
                                <thead>
                                    <tr>
                                        <th
                                            class="sticky left-0 z-20 text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gray-50 border-b border-r border-gray-200 w-56">
                                            {{ $t('citizens.medicineJournals.table.medicine') }}
                                        </th>
                                        <th v-for="day in weekDays" :key="day.dateStr"
                                            :class="['px-2 py-2.5 text-center text-xs font-semibold uppercase tracking-wide bg-gray-50 border-b border-l border-gray-200', day.isToday ? 'bg-primary/10 text-primary' : 'text-gray-500']">
                                            <div>
                                                {{ day.dayShort }}
                                            </div>
                                            <div
                                                :class="['text-sm font-medium mt-0.5', day.isToday ? 'text-primary' : 'text-gray-700']">
                                                {{ day.dayNum }}
                                            </div>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="medicine in weekMedicines" :key="medicine.uuid"
                                        class="group border-b border-gray-100 last:border-b-0">
                                        <td
                                            class="sticky left-0 z-10 bg-white group-hover:bg-primary-25 px-4 py-3 text-xs font-medium text-gray-900 border-r border-gray-200">
                                            <div class="flex items-center gap-1 min-w-0">
                                                <p class="truncate max-w-36">
                                                    {{ getMedicineName(medicine) }}
                                                </p>
                                                <ModulesUserFmkFromFmkBadge v-if="medicine.is_from_fmk" />
                                                <ModulesUserCitizenMedicineSelfAdministeredBadge v-if="medicine.is_self_administered" compact />
                                                <Tooltip v-if="medicine?.description" :text="medicine.description"
                                                    :wrap="true" class="shrink-0">
                                                    <Icon name="ph:info"
                                                        class="size-3.5 text-primary/60 hover:text-primary cursor-default" />
                                                </Tooltip>
                                                <Tooltip v-if="medicine?.treatment_reason"
                                                    :text="`${$t('citizens.medicineJournals.form.treatmentReason')}: ${medicine.treatment_reason}`"
                                                    :wrap="true" class="shrink-0">
                                                    <Icon name="ph:clipboard-text"
                                                        class="size-3.5 text-primary/60 hover:text-primary cursor-default" />
                                                </Tooltip>
                                            </div>
                                            <p class="text-xxs text-gray-400">
                                                {{ medicine?.medicine?.ingredients }}
                                                <span v-if="medicine?.strength"> ·
                                                    {{ medicine?.strength }}
                                                    ·
                                                    {{
                                                        medicine?.mass_unit?.name ? ' ' + medicine.mass_unit.name : ''
                                                    }}
                                                </span>
                                            </p>
                                            <p class="text-xxs text-gray-400">
                                                {{ $t('citizens.medicineJournals.form.maxDailyDose') }}:
                                                {{ medicine?.max_daily_dose }}
                                            </p>
                                            <div v-if="medicine?.dosage_status_by_date?.[todayStr]?.length"
                                                class="flex gap-1 flex-wrap mt-1.5">
                                                <span v-for="d in tf(medicine.dosage_status_by_date[todayStr])"
                                                    :key="d.time"
                                                    class="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-full font-semibold">
                                                    <Icon name="ph:pill" class="size-3" />
                                                    {{ d.dosage }}
                                                    <span class="font-normal opacity-70">@ {{ d.time }}</span>
                                                </span>
                                            </div>
                                        </td>
                                        <td v-for="day in weekDays" :key="day.dateStr"
                                            :class="['px-1 py-2 border-l border-gray-100 align-top', day.isToday ? 'bg-primary/5' : '']">
                                            <div v-for="dosage in getWeekDosagesForDay(medicine, day)"
                                                :key="dosage.time" :class="[
                                                    getWeekSlotClass(dosage, day),
                                                    'text-xs px-1.5 py-1 rounded mb-1 text-center cursor-pointer leading-tight'
                                                ]" @click="openGiveMedicineOnDate(medicine, dosage, day)">
                                                <div v-if="dosage.dosage" class="font-bold">{{ dosage.dosage }}</div>
                                                <div>{{ dosage.time }}</div>
                                                <!-- Roadmap #507: when it was actually registered. -->
                                                <div v-if="registeredDoseTime(dosage)" data-testid="dose-registered-time"
                                                    class="text-[10px] font-semibold opacity-80"
                                                    :title="$t('citizens.medicineJournals.page.registeredAt', { time: registeredDoseTime(dosage) })">
                                                    ✓ {{ registeredDoseTime(dosage) }}
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                    <tr v-if="!regularMedicines.length">
                                        <td :colspan="8" class="py-10 text-center text-sm text-gray-400">
                                            {{ $t('citizens.medicineJournals.page.noScheduledMedicines') }}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>


                <!-- MONTH VIEW -->
                <div v-if="state.viewMode === 'month'" class="rounded-xl border border-gray-200 overflow-hidden">
                    <div v-if="state.isTableLoading" class="space-y-2 py-2">
                        <div v-for="n in 5" :key="n"
                            class="flex items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-4 animate-pulse">
                            <div class="size-4 rounded bg-gray-200 shrink-0"></div>
                            <div class="flex-1 space-y-2">
                                <div class="h-3 w-1/3 rounded bg-gray-200"></div>
                                <div class="h-2.5 w-1/4 rounded bg-gray-100"></div>
                            </div>
                            <div class="hidden h-3 w-16 rounded bg-gray-200 sm:block"></div>
                            <div class="flex gap-1.5">
                                <div class="size-6 rounded bg-gray-100"></div>
                                <div class="size-6 rounded bg-gray-100"></div>
                            </div>
                        </div>
                    </div>
                    <div v-else>
                        <div class="bg-primary text-white px-5 py-3 flex items-center justify-between">
                            <span class="font-semibold text-sm capitalize">
                                {{ currentMonthLabel }}
                            </span>
                            <div class="flex items-center gap-2">
                                <button @click="navigateDate(-1)" class="p-1 rounded hover:bg-white/20">
                                    <Icon name="ph:caret-left" class="size-4" />
                                </button>
                                <button @click="goToToday"
                                    class="text-xs bg-white/20 px-2 py-1 rounded hover:bg-white/30">
                                    {{ $t('citizens.medicineJournals.page.today') }}
                                </button>
                                <button @click="navigateDate(1)" class="p-1 rounded hover:bg-white/20">
                                    <Icon name="ph:caret-right" class="size-4" />
                                </button>
                            </div>
                        </div>
                        <!-- Seven day columns with no floor squeezed each cell to ~50px on a
                             phone, far too narrow for the medicine cards stacked inside them.
                             The header row and the calendar share one min-width so their
                             columns stay aligned, and scroll together instead of shrinking. -->
                        <div class="overflow-x-auto">
                            <!-- Day headers -->
                            <div class="grid grid-cols-7 min-w-[840px] bg-gray-50 border-b border-gray-200">
                                <div v-for="(day, dayIndex) in weekDayHeaders" :key="dayIndex"
                                    class="py-2 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">
                                    {{ day }}
                                </div>
                            </div>
                            <!-- Calendar grid -->
                            <div class="grid grid-cols-7 min-w-[840px]">
                                <div v-for="(day, idx) in monthDays" :key="idx" :class="[
                                    'min-h-20 p-1 border-r border-b border-gray-100 last:border-r-0',
                                    day.isCurrentMonth ? 'bg-white' : 'bg-gray-50',
                                    day.isToday ? 'bg-primary/5' : ''
                                ]">
                                    <div :class="[
                                        'text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full mb-1',
                                        day.isToday ? 'bg-primary text-white' : day.isCurrentMonth ? 'text-gray-700' : 'text-gray-300'
                                    ]">
                                        {{ day.dayNum }}
                                    </div>
                                    <div v-if="day.isCurrentMonth">
                                        <div v-for="medicine in monthMedicines" :key="medicine.uuid">
                                            <div v-for="dosage in getMonthDosagesForDay(medicine, day.dateStr)"
                                                :key="dosage.time"
                                                :class="['mb-0.5 rounded-md overflow-hidden border cursor-pointer', getMonthSlotBorderClass(dosage.status, dosage.time, day.dateStr)]"
                                                @click="openGiveMedicineOnDate(medicine, dosage, day)">
                                                <div :class="['px-2 py-1', getMonthSlotBgClass(dosage.status, dosage.time, day.dateStr)]"
                                                    style="font-size:10px;line-height:1.4">
                                                    <p class="font-medium flex items-center gap-1">
                                                        <span class="truncate">{{ getMedicineName(medicine) }}</span>
                                                        <ModulesUserCitizenMedicineSelfAdministeredBadge v-if="medicine.is_self_administered" compact />
                                                    </p>
                                                    <p class="text-gray-500">
                                                        {{ medicine?.medicine?.ingredients }}
                                                        <span v-if="medicine?.strength"> ·
                                                            {{ medicine?.strength }}
                                                            ·
                                                            {{
                                                                medicine?.mass_unit?.name ? ' ' + medicine.mass_unit.name : ''
                                                            }}
                                                        </span>
                                                    </p>
                                                    <p>
                                                        <span v-if="dosage.dosage">
                                                            <span class="font-semibold">
                                                                {{ dosage.dosage }}
                                                            </span>
                                                            @ {{ dosage.time }}
                                                        </span>
                                                        <span v-else class="opacity-70">
                                                            {{ dosage.time }}
                                                        </span>
                                                        <!-- Roadmap #507: when it was actually registered. -->
                                                        <span v-if="registeredDoseTime(dosage)" data-testid="dose-registered-time"
                                                            class="ml-1 font-semibold"
                                                            :title="$t('citizens.medicineJournals.page.registeredAt', { time: registeredDoseTime(dosage) })">
                                                            ✓ {{ registeredDoseTime(dosage) }}
                                                        </span>
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- LIST VIEW -->
                <div v-if="state.viewMode === 'list'" class="space-y-4">
                    <div class="table-responsive">
                        <Table :columnHeaders="state.columnHeaders" :data="state.medicines"
                            :isLoading="state.isTableLoading" :sortData="state.sortData" @sort="sort">
                            <template #body v-if="!(state.isTableLoading || state.medicines?.data?.length === 0)">
                                <tr v-for="(medicine, index) in listMedicines" :key="index">
                                    <td width="30%">
                                        <div class="flex gap-3 items-center">
                                            <FormCheckbox :id="`ml_${medicine.uuid}`"
                                                :value="citizenMedicineStore.getSelectedMedicines?.includes(medicine.uuid)"
                                                @click="addRemoveMedicine(medicine)" class="shrink-0" />
                                            <!-- Medicine image / placeholder -->
                                            <Tooltip
                                                :text="$t('citizens.medicineJournals.page.changeImageViaCatalogue')">
                                                <div class="shrink-0 relative group">
                                                    <img v-if="medicine?.medicine?.image_url"
                                                        :src="medicine.medicine.image_url" alt=""
                                                        class="w-14 h-14 rounded-xl object-cover border border-gray-200">
                                                    <div v-else
                                                        class="w-14 h-14 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                                                        <Icon name="ph:pill-duotone" class="size-7 text-primary/50" />
                                                    </div>
                                                    <div
                                                        class="absolute inset-0 rounded-xl bg-black/0 group-hover:bg-black/10 transition-all flex items-center justify-center">
                                                        <Icon name="ph:camera"
                                                            class="size-4 text-white opacity-0 group-hover:opacity-100 transition-all" />
                                                    </div>
                                                </div>
                                            </Tooltip>
                                            <!-- Medicine info -->
                                            <div class="min-w-0">
                                                <div class="flex items-center gap-1.5 min-w-0">
                                                    <p class="text-sm font-semibold text-gray-900 truncate">
                                                        {{ getMedicineName(medicine) }}
                                                    </p>
                                                    <ModulesUserFmkFromFmkBadge v-if="medicine.is_from_fmk" />
                                                    <Tooltip v-if="medicine?.description" :text="medicine.description"
                                                        :wrap="true" class="shrink-0">
                                                        <Icon name="ph:info"
                                                            class="size-3.5 text-primary/60 hover:text-primary cursor-default" />
                                                    </Tooltip>
                                                    <Tooltip v-if="medicine?.treatment_reason"
                                                        :text="`${$t('citizens.medicineJournals.form.treatmentReason')}: ${medicine.treatment_reason}`"
                                                        :wrap="true" class="shrink-0">
                                                        <Icon name="ph:clipboard-text"
                                                            class="size-3.5 text-primary/60 hover:text-primary cursor-default" />
                                                    </Tooltip>
                                                </div>
                                                <p class="text-xs text-gray-400 truncate mt-0.5">
                                                    {{ medicine?.medicine?.ingredients }}
                                                    {{
                                                        medicine?.strength ? ' · ' + medicine.strength +
                                                            (medicine?.mass_unit?.name ? ' · ' +
                                                                medicine.mass_unit.name : '') : ''
                                                    }}
                                                </p>
                                                <div class="flex gap-1 flex-wrap mt-1">
                                                    <Badge v-if="medicine.is_pn_medicine" type="primary" class="w-fit">
                                                        <p class="text-xxs">PN</p>
                                                    </Badge>
                                                    <ModulesUserCitizenMedicineSelfAdministeredBadge v-if="medicine.is_self_administered" />
                                                    <Tooltip v-if="medicine?.is_expired"
                                                        :text="$t('citizens.medicineJournals.page.expired')">
                                                        <span
                                                            class="text-xs bg-red-100 text-red-700 px-1.5 py-0.5 rounded inline-flex items-center gap-1">
                                                            <Icon name="ph:warning-circle" class="size-3" />
                                                            {{ $t('citizens.medicineJournals.page.expired') }}
                                                        </span>
                                                    </Tooltip>
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td width="8%">
                                        {{ medicine?.strength }}
                                        {{ medicine?.mass_unit?.name ? ' ' + medicine.mass_unit.name : '' }}
                                    </td>
                                    <td width="8%">
                                        {{ medicine?.max_daily_dose }}
                                    </td>
                                    <td width="28%">
                                        <p class="text-sm">
                                            {{ getDosageName(medicine) }}
                                        </p>
                                        <p class="text-xs text-gray-500">
                                            {{ formatScheduleFrequency(medicine) }}
                                        </p>
                                        <div class="mt-1 flex flex-wrap gap-1" v-if="!medicine.is_pn_medicine">
                                            <Tooltip
                                                v-for="(dosage, dosageIndex) in tf(medicine?.dosage_status_by_date?.[todayStr])"
                                                :key="dosageIndex" :text="getStatusLabel(dosage)">
                                                <span :class="[
                                                    getStatusBg(dosage?.status),
                                                    'flex items-center gap-1 px-1.5 py-0.5 text-white rounded-full text-xs'
                                                ]">
                                                    <Icon name="ph:pill" class="size-3" />
                                                    {{ dosage?.dosage }} @ {{ dosage?.time }}
                                                </span>
                                            </Tooltip>
                                        </div>
                                    </td>
                                    <td width="8%">
                                        <div class="flex items-center gap-1">
                                            <span>
                                                {{ medicine?.current_stocks }}
                                            </span>
                                            <Tooltip
                                                v-if="isFieldVisible('current_stocks') && medicine?.current_stocks !== null && medicine?.current_stocks <= 5"
                                                :text="$t('citizens.medicineJournals.page.lowStock')">
                                                <Icon name="ph:warning" class="size-4 text-amber-500" />
                                            </Tooltip>
                                        </div>
                                    </td>
                                    <td width="18%">
                                        <div class="flex items-end justify-end gap-1.5 flex-wrap">
                                            <Tooltip :text="$t('citizens.medicineJournals.table.actions.view')"
                                                position="left">
                                                <FormButton :aria-label="$t('citizens.medicineJournals.table.actions.view')" type="button" buttonStyle="action" class="rounded-md"
                                                    @click="viewMedicine(medicine)">
                                                    <Icon name="ph:eye" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <ModulesUserFmkFillPlanButton v-if="awaitsFmkPlan(medicine) && medicine?.is_editable && (isAtLeast('Admin') || can('update_citizen_medicine'))" @click="editMedicine(medicine)" />
                                            <Tooltip
                                                :text="$t('citizens.medicineJournals.table.actions.givePNMedicine')"
                                                position="left"
                                                v-if="!awaitsFmkPlan(medicine) && medicine.is_pn_medicine && canGiveMedicine">
                                                <FormButton :aria-label="$t('citizens.medicineJournals.table.actions.givePNMedicine')" buttonStyle="action" class="rounded-md text-xs shrink-0"
                                                    @click="givePNMedicine(medicine)">
                                                    <Icon name="ph:plus" class="size-3" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip :text="$t('citizens.medicineJournals.table.actions.giveMedicine')"
                                                position="left"
                                                v-else-if="!awaitsFmkPlan(medicine) && !medicine.is_pn_medicine && canGiveMedicine">
                                                <FormButton :aria-label="$t('citizens.medicineJournals.table.actions.giveMedicine')" type="button" buttonStyle="action" class="rounded-md"
                                                    @click="giveMedicine(medicine)">
                                                    <Icon name="ph:plus" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip
                                                :text="$t('citizens.medicineJournals.table.actions.medicineHistory')"
                                                position="left">
                                                <FormButton :aria-label="$t('citizens.medicineJournals.table.actions.medicineHistory')" type="button" buttonStyle="action" class="rounded-md"
                                                    @click="viewMedicineHistory(medicine)">
                                                    <Icon name="ph:files" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip :text="$t('citizens.medicineJournals.table.actions.pouringHistory')"
                                                position="left">
                                                <FormButton :aria-label="$t('citizens.medicineJournals.table.actions.pouringHistory')" type="button" buttonStyle="action" class="rounded-md"
                                                    @click="viewPouringHistory(medicine)">
                                                    <Icon name="ph:clock-counter-clockwise" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip v-if="medicine?.is_editable && (isAtLeast('Admin') || can('update_citizen_medicine'))"
                                                :text="$t('citizens.medicineJournals.table.actions.edit')"
                                                position="left">
                                                <FormButton :aria-label="$t('citizens.medicineJournals.table.actions.edit')" type="button" buttonStyle="action" class="rounded-md"
                                                    @click="editMedicine(medicine)">
                                                    <Icon name="ph:pencil-simple" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip v-if="medicine?.is_deactivated && (isAtLeast('Admin') || can('update_citizen_medicine'))"
                                                :text="$t('citizens.medicineJournals.table.actions.activate')"
                                                position="left">
                                                <FormButton :aria-label="$t('citizens.medicineJournals.table.actions.activate')" type="button" buttonStyle="primary" class="rounded-md"
                                                    @click="confirmMedicineActivation(medicine)">
                                                    <Icon name="ph:check" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                            <Tooltip v-else-if="!medicine?.is_deactivated && (isAtLeast('Admin') || can('delete_citizen_medicine'))"
                                                :text="$t('citizens.medicineJournals.table.actions.deactivate')"
                                                position="left">
                                                <FormButton :aria-label="$t('citizens.medicineJournals.table.actions.deactivate')" type="button" buttonStyle="danger" class="rounded-md"
                                                    @click="confirmMedicineDeactivation(medicine)">
                                                    <Icon name="ph:x" class="size-4" />
                                                </FormButton>
                                            </Tooltip>
                                        </div>
                                    </td>
                                </tr>
                            </template>
                        </Table>
                    </div>
                    <div class="flex items-center justify-between gap-3 flex-wrap mt-2">
                        <div class="flex items-center gap-x-1 text-sm text-gray-600">
                            <span>{{ $t('entriesPerPage') }}:</span>
                            <select class="focus:outline-none bg-transparent" @change="changePageLength">
                                <option v-for="(pageLength, pageLengthIndex) in [10, 20, 30, 40, 50, 100, 500]"
                                    :key="pageLengthIndex" :value="pageLength"
                                    :selected="state.currentPageLength === pageLength">
                                    {{ pageLength }}
                                </option>
                            </select>
                        </div>
                        <Pagination :data="state.medicines" @previous="previous" @next="next" />
                    </div>
                </div>

                <!-- MODALS -->
                <ModulesUserCitizenMedicineModalFilter :isModalOpen="state.modal.isFilterMedicineOpen"
                    @close="state.modal.isFilterMedicineOpen = false" @setFilter="setFilter" />
                <ModulesUserCitizenMedicineModalView :isModalOpen="state.modal.isViewMedicineOpen"
                    :selectedMedicine="state.selectedMedicine" @close="closeViewMedicineModal"
                    @refreshMedicines="fetchCitizenMedicines" />
                <ModulesUserCitizenMedicineModalNew :isModalOpen="state.modal.isAddMedicineOpen"
                    :renewal="renewalToPrescribe" @close="closeAddMedicineModal"
                    @refreshMedicines="fetchCitizenMedicines" @prescribed="renewalToPrescribe = null" />
                <ModulesUserCitizenMedicineModalEdit :isModalOpen="state.modal.isEditMedicineOpen"
                    :selectedMedicine="state.selectedMedicine" @close="closeEditMedicineModal"
                    @refreshMedicines="fetchCitizenMedicines" />
                <ModulesUserCitizenMedicineHistoryModalNew :isModalOpen="state.modal.isGivePNMedicineOpen"
                    :selectedMedicine="state.selectedMedicine" @close="state.modal.isGivePNMedicineOpen = false"
                    @refreshMedicines="fetchCitizenMedicines" />
                <ModulesUserCitizenMedicineModalGiveMedicine :isModalOpen="state.modal.isGiveMedicineOpen"
                    :selectedMedicine="state.selectedMedicine" :citizenUuid="citizenUuid"
                    :preselectedDate="state.preselectedDate ?? undefined"
                    :preselectedTime="state.preselectedTime ?? undefined" @close="closeGiveMedicineModal"
                    @refreshMedicines="fetchCitizenMedicines()"
                    @openNewPouring="openNewPouringFromGiveMedicine" />
                <ModulesUserCitizenMedicineHistoryModalGiveMultipleMedicine
                    :isModalOpen="state.modal.isGiveMedicinesOpen" @close="state.modal.isGiveMedicinesOpen = false"
                    @refreshMedicines="() => { state.historyCache = {}; fetchCitizenMedicines() }"
                    @openNewPouring="openNewPouringFromGiveMultiple" />
                <ModulesUserCitizenMedicineHistoryModalBatchDispense
                    :isModalOpen="state.modal.isBatchDispenseOpen" :citizenUuid="citizenUuid"
                    :medicines="allMedicines" @close="state.modal.isBatchDispenseOpen = false"
                    @refreshMedicines="() => { state.historyCache = {}; fetchCitizenMedicines() }"
                    @refreshMedicineHistories="() => { state.historyCache = {}; fetchCitizenMedicines() }" />
                <ModulesUserCitizenMedicineHistoryModalHistory :isModalOpen="state.modal.isViewMedicineHistoryOpen"
                    :selectedMedicine="state.selectedMedicine" @close="state.modal.isViewMedicineHistoryOpen = false"
                    @refreshMedicines="() => { state.historyCache = {}; fetchCitizenMedicines() }" />
                <ModulesUserCitizenMedicineModalDownload :isModalOpen="state.modal.isDownloadMedicineOverviewOpen"
                    @close="state.modal.isDownloadMedicineOverviewOpen = false" />
                <ModulesUserCitizenMedicineModalGivenExport :isModalOpen="state.modal.isGivenMedicineExportOpen"
                    :citizenUuid="String(citizenUuid)" @close="state.modal.isGivenMedicineExportOpen = false" />
                <ModulesUserCitizenMedicinePouringModalPouringHistory
                    :isModalOpen="state.modal.isViewPouringHistoryOpen" :selectedMedicine="state.selectedMedicine"
                    @close="state.modal.isViewPouringHistoryOpen = false" />
                <ModulesUserCitizenMedicineModalNewPouring :isModalOpen="state.modal.isNewPouringOpen"
                    :medicines="allMedicines" :preselectedMedicineUuid="state.pouringPreselectedMedicineUuid"
                    @close="closeNewPouringModal" @refreshMedicines="fetchCitizenMedicines" />
                <ModulesUserCitizenMedicineModalNewPlannedDelivery :isModalOpen="state.modal.isNewPlannedDeliveryOpen"
                    :medicines="allMedicines" :citizenUuid="String(citizenUuid)"
                    :preselectedMedicineUuids="state.plannedDeliveryPreselected"
                    @close="state.modal.isNewPlannedDeliveryOpen = false" @refreshMedicines="fetchCitizenMedicines" />
                <ModulesUserCitizenMedicineModalPlannedDeliveries :isModalOpen="state.modal.isPlannedDeliveriesOpen"
                    :citizenUuid="String(citizenUuid)"
                    @close="state.modal.isPlannedDeliveriesOpen = false" @refreshMedicines="fetchCitizenMedicines" />
                <DialogConfirmation :isModalOpen="state.modal.isDeactivateMedicineOpen"
                    :message="$t('citizens.medicineJournals.confirmation.deactivateConfirmation') + '?'"
                    @close="state.modal.isDeactivateMedicineOpen = false" @confirm="toggleActivateDeactivateMedicine" />

                <DialogConfirmation :isModalOpen="state.modal.isGiveAllDueOpen"
                    :message="$t('citizens.medicineJournals.page.giveAllDueConfirmation', { n: dueNowDoses.length }) + '?'"
                    @close="state.modal.isGiveAllDueOpen = false" @confirm="giveAllDue" />

                <!-- Missed medicine toast -->
                <div v-if="state.missedWarning"
                    class="fixed bottom-6 right-6 z-50 max-w-sm bg-white border border-red-200 rounded-xl shadow-lg p-4">
                    <div class="flex items-start gap-3">
                        <div class="shrink-0 w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                            <Icon name="ph:warning-circle" class="size-5 text-red-600" />
                        </div>
                        <div class="flex-1 min-w-0">
                            <p class="text-sm font-semibold text-gray-900">
                                {{ $t('citizens.medicineJournals.page.missedMedicine') }}
                            </p>
                            <p class="text-xs text-gray-500 mt-0.5">
                                {{ state.missedWarning.name }}
                                {{ $t('citizens.medicineJournals.page.wasScheduledAt') }}
                                {{ state.missedWarning.time }}
                            </p>
                            <div class="flex gap-2 mt-3">
                                <button type="button"
                                    class="flex-1 text-xs bg-primary text-white px-3 py-1.5 rounded-lg font-medium hover:bg-primary/90"
                                    @click="giveFromWarning">
                                    {{ $t('citizens.medicineJournals.page.giveNow') }}
                                </button>
                                <button type="button"
                                    class="text-xs text-gray-500 px-3 py-1.5 rounded-lg hover:bg-gray-100"
                                    @click="state.missedWarning = null">
                                    {{ $t('close') }}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import moment from 'moment'
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/vue'

// Roadmap #280: a medicine QR opened in a phone's browser while logged out gets the
// "open in the app" page before any of this page's API calls go out.
definePageMeta({ middleware: ['medicine-open-in-app'] })

import { medicineJournalService } from '@/components/api/user/MedicineJournalService'
import { medicineHistoryService } from '@/components/api/user/MedicineHistoryService'
import { formFieldConfigService } from '@/components/api/user/FormFieldConfigService'
import { prescriptionRenewalService } from '@/components/api/user/PrescriptionRenewalService'
import { useI18n } from "vue-i18n"
import { useAlert } from '@/composables/alert'
import { medicineDoseTiming } from '@/composables/medicineDoseTiming'
import { medicinePnStatus } from '@/composables/medicinePnStatus'
import { useCustomPagesStore } from '@/store/custom-pages'
import { useCitizenMedicineStore } from '@/store/citizen-medicines'
import { TIME_SLOTS, distinctDoseTimes, filterDosesByTime, isTimeFilterActive, medicineMatches } from '@/composables/medicineTimeSlots'
import { useMedicineTimeFilter } from '@/composables/useMedicineTimeFilter'
import { registeredDoseTime, registeredDoseLabelKey } from '@/utils/medicineGivenTime'
import { usePermissions } from '@/composables/usePermissions'
import { useUserStore } from '@/store/user'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import type { Error } from '@/types'
import { saveAs } from 'file-saver'

const runtimeConfig = useRuntimeConfig()
const { successAlert, errorAlert } = useAlert()
const { t } = useI18n()
const { isAtLeast, can } = usePermissions()
// Giving medication registers a dose, not an edit of the medicine - mirror the backend rule in CitizenMedicineHistoryService.
const canGiveMedicine = computed(() => isAtLeast('Admin') || can('create_citizen_medicine') || can('update_citizen_medicine'))
const { formatDateToReadable, formatDateWithWeekdayToReadable } = useDatetimeFormatter()
const userStore = useUserStore() as any
const customPagesStore = useCustomPagesStore() as any
const citizenMedicineStore = useCitizenMedicineStore() as any
const language = useI18n()

const intlLocale = computed(() =>
    language.locale.value === 'dk' ? 'da-DK' :
        language.locale.value === 'no' ? 'nb-NO' :
            language.locale.value === 'sv' ? 'sv-SE' :
                'en-GB'
)

const weekDayHeaders = computed(() =>
    language.locale.value === 'dk'
        ? ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn']
        : language.locale.value === 'no'
            ? ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn']
            : language.locale.value === 'sv'
                ? ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön']
                : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
)

function getMedicineName(medicine: any): string {
    const locale = language.locale.value
    if (locale === 'en') return medicine?.medicine?.en_name ?? ''
    if (locale === 'no') return medicine?.medicine?.no_name ?? medicine?.medicine?.dk_name ?? ''
    if (locale === 'sv') return medicine?.medicine?.sv_name ?? medicine?.medicine?.dk_name ?? ''
    return medicine?.medicine?.dk_name ?? ''
}

function getDosageName(medicine: any): string {
    const locale = language.locale.value
    if (locale === 'en') return medicine?.dosage?.en_name ?? medicine?.dosage?.dk_name ?? ''
    if (locale === 'no') return medicine?.dosage?.no_name ?? medicine?.dosage?.dk_name ?? ''
    if (locale === 'sv') return medicine?.dosage?.sv_name ?? medicine?.dosage?.dk_name ?? ''
    return medicine?.dosage?.dk_name ?? medicine?.dosage?.en_name ?? ''
}
const router = useRouter()
const citizenUuid = router?.currentRoute?.value?.params?.uuid

// The current list: what the citizen takes now. "Download oversigt" is the
// log of given doses for a period, which is not what staff hand to a doctor.
async function downloadCurrentMedicineList() {
    try {
        const blob = await medicineJournalService.downloadCurrentMedicineList(citizenUuid)
        if (blob) {
            saveAs(blob, `${t('citizens.medicineJournals.currentListFileName')}.pdf`)
        }
    } catch (error: any) {
        errorAlert(`${t('alert.error')}!`, error?.message ?? '')
    }
}
let currentTablePage = 1

// FMK is per staff member: only those with an FMK licence see the way in.
const hasFmkLicence = computed(() => !!userStore.getUser?.has_fmk_licence)

const breadcrumbLinks = [
    { name: 'citizens.tabs.medicineCard', translate: true, href: `/citizens/${citizenUuid}/medicine-journals` },
]

const viewModes = computed(() => [
    { key: 'day', label: t('citizens.medicineJournals.page.viewModeDay'), icon: 'ph:calendar-dot' },
    { key: 'week', label: t('citizens.medicineJournals.page.viewModeWeek'), icon: 'ph:calendar-dots' },
    { key: 'month', label: t('citizens.medicineJournals.page.viewModeMonth'), icon: 'ph:calendar-blank' },
    { key: 'list', label: t('citizens.medicineJournals.page.viewModeList'), icon: 'ph:list' },
])

const state = reactive({
    viewMode: 'day',
    statsFilter: null as string | null,
    columnHeaders: [
        { name: 'citizens.medicineJournals.table.medicine', isTranslateName: true, sorter: true, key: language.locale.value === 'en' ? 'en_name' : language.locale.value === 'no' ? 'no_name' : language.locale.value === 'sv' ? 'sv_name' : 'dk_name' },
        { name: 'citizens.medicineJournals.table.strength', isTranslateName: true },
        { name: 'citizens.medicineJournals.table.maxDailyDose', isTranslateName: true },
        { name: 'citizens.medicineJournals.table.dosageForm', isTranslateName: true, sorter: true, key: 'max_daily_dose' },
        { name: 'citizens.medicineJournals.table.currentStocks', isTranslateName: true },
        { name: '' },
    ],
    currentPageLength: 10,
    dataFilter: { search: '' },
    error: {} as Error,
    isTableLoading: false,
    medicines: [] as any,
    modal: {
        isAddMedicineOpen: false,
        isAnbrudOpen: false,
        isActivateMedicineOpen: false,
        isDeactivateMedicineOpen: false,
        isDownloadMedicineOverviewOpen: false,
        isGivenMedicineExportOpen: false,
        isEditMedicineOpen: false,
        isFilterMedicineOpen: false,
        isGiveAllDueOpen: false,
        isGiveMedicineOpen: false,
        isGiveMedicinesOpen: false,
        isBatchDispenseOpen: false,
        isGivePNMedicineOpen: false,
        isNewPouringOpen: false,
        isNewPlannedDeliveryOpen: false,
        isPlannedDeliveriesOpen: false,
        isViewMedicineOpen: false,
        isViewMedicineHistoryOpen: false,
        isViewPouringHistoryOpen: false,
    },
    pouringPreselectedMedicineUuid: null as string | null,
    plannedDeliveryPreselected: [] as string[],
    selectedMedicine: {} as any,
    sortData: { sortField: '', sortOrder: '' },
    pnExpanded: true,
    pausedExpanded: true,
    preselectedDate: null as string | null,
    preselectedTime: null as string | null,
    missedWarning: null as any,
    now: new Date(),
    weekOffset: 0,
    historyCache: {} as Record<string, Record<string, string>>, // medicineUuid_date -> time -> status
    monthOffset: 0,
})

let clockInterval: any

// Whether the "Current stocks" field is switched on for this company
// (Settings > Medicine form fields). A company that doesn't track stock at
// all shouldn't see stock-derived low-stock warnings either.
const medicineFormConfig = ref<Record<string, boolean>>({})

function isFieldVisible(fieldKey: string): boolean {
    if (Object.keys(medicineFormConfig.value).length === 0) return true
    return medicineFormConfig.value[fieldKey] !== false
}

async function fetchMedicineFormConfig() {
    try {
        const response = await formFieldConfigService.getFormConfigs({ entity_type: 'citizen_medicine' })
        const config = response?.data?.find((c: any) => c.form_type === 'edit')
        if (config?.form_fields) {
            medicineFormConfig.value = config.form_fields
        }
    } catch (e) { /* silent — all fields visible on error */ }
}

onMounted(() => {
    citizenMedicineStore.resetFilterByActiveInactiveDeactivated()
    citizenMedicineStore.setFilterMedicationType('all')
    // The store is persisted, so a selection can outlive the page it was made on
    // (another citizen, or a closed tab). Start clean.
    citizenMedicineStore.resetSelectedMedicine()
    fetchCitizenMedicines()
    fetchMedicineFormConfig()
    openRenewalFromQuery()
    openEditFromQuery()
    clockInterval = setInterval(() => { state.now = new Date() }, 60_000)
})

// "Create prescription" in the renewal inbox lands here with ?renewal=<uuid>: the add dialog opens with the
// request's medicine chosen, and saving closes the request.
const renewalToPrescribe = ref<any>(null)

async function openRenewalFromQuery() {
    const renewalUuid = router.currentRoute.value.query?.renewal
    if (typeof renewalUuid !== 'string' || !renewalUuid) return
    try {
        const response = await prescriptionRenewalService.getRequest(renewalUuid)
        const renewal = response?.data
        if (renewal && renewal.citizen?.uuid === citizenUuid && ['pending', 'approved'].includes(renewal.status)) {
            renewalToPrescribe.value = renewal
            state.modal.isAddMedicineOpen = true
        }
    } catch {
        // Not allowed or gone: the page works as usual.
    }
}

// "Ret i CitizenOne" / "Udfyld doseringsplan" on the FMK screen lands here with ?edit=<uuid>: that
// medicine's edit dialog opens straight away (also for drafts, which the list may not show).
async function openEditFromQuery() {
    const medicineUuid = router.currentRoute.value.query?.edit
    if (typeof medicineUuid !== 'string' || !medicineUuid) return
    try {
        const response = await medicineJournalService.getMedicine(medicineUuid)
        const medicine = response?.data ?? response
        if (medicine?.uuid) editMedicine(medicine)
    } catch {
        // Not allowed or gone: the page works as usual.
    } finally {
        const { edit: _edit, ...query } = router.currentRoute.value.query
        router.replace({ query })
    }
}

function closeAddMedicineModal() {
    state.modal.isAddMedicineOpen = false
    if (renewalToPrescribe.value || router.currentRoute.value.query?.renewal) {
        renewalToPrescribe.value = null
        const { renewal: _renewal, ...query } = router.currentRoute.value.query
        router.replace({ query })
    }
}

onUnmounted(() => {
    citizenMedicineStore.resetSelectedMedicine()
    clearInterval(clockInterval)
})

// --- Command palette (⌘K) + keyboard shortcuts ------------------------------
function focusSearch() {
    const el = document.querySelector('input[name="search"]') as HTMLInputElement | null
    el?.focus()
}

const paletteCommands = computed(() => {
    const u = citizenUuid
    const pages = userStore.getUser?.pages || []
    const hasPage = (n: string) => pages.some((p: any) => p.name === n)
    const A = t('commandPalette.actions')
    const G = t('commandPalette.citizen')
    const cmds: any[] = []

    if (isAtLeast('Admin') || can('create_citizen_medicine')) {
        cmds.push({ id: 'new-medicine', group: A, icon: 'ph:plus', hint: 'N', label: t('citizens.medicineJournals.newMedicine'), run: () => { state.modal.isAddMedicineOpen = true } })
    }
    cmds.push({ id: 'focus-search', group: A, icon: 'ph:magnifying-glass', hint: '/', label: t('search'), run: () => focusSearch() })
    if (isAtLeast('Admin') || can('update_citizen_medicine')) {
        if (hasFmkLicence.value) cmds.push({ id: 'fmk-card', group: A, icon: 'ph:pill', label: t('fmk.open'), run: () => navigateTo(`/citizens/${citizenUuid}/fmk`) })
        cmds.push({ id: 'fmk', group: A, icon: 'ph:arrow-square-out', label: t('citizens.medicineJournals.openFmkOnline'), run: () => navigateToExternalLink('https://fmk-online.dk/fmk') })
    }
    cmds.push({ id: 'download', group: A, icon: 'ph:download', label: t('citizens.medicineJournals.downloadOverview'), run: () => { state.modal.isDownloadMedicineOverviewOpen = true } })
    cmds.push({ id: 'export-given-medicine', group: A, icon: 'ph:microsoft-excel-logo', label: t('givenMedicineExport.menu'), run: () => { state.modal.isGivenMedicineExportOpen = true } })
    cmds.push({ id: 'download-current-list', group: A, icon: 'ph:list-checks', label: t('citizens.medicineJournals.downloadCurrentList'), run: () => downloadCurrentMedicineList() })
    cmds.push({ id: 'filter', group: A, icon: 'ic:outline-filter-list', label: t('filter'), run: () => { state.modal.isFilterMedicineOpen = true } })

    const nav = (cond: boolean, label: string, icon: string, href: string) => {
        if (cond) cmds.push({ id: 'go-' + href, group: G, icon, label, run: () => navigateTo(href) })
    }
    nav(hasPage('Journals'), t('citizens.tabs.journals'), 'ph:notebook', `/citizens/${u}/journals`)
    nav(hasPage('Plans and goals'), t('citizens.tabs.plansAndGoals'), 'ph:target', `/citizens/${u}/plans-and-goals/all`)
    nav(hasPage('Health'), t('citizens.tabs.health'), 'ph:heartbeat', `/citizens/${u}/nursing-areas?open=nursing-professional-records`)
    nav(hasPage('Documents'), t('citizens.tabs.documents'), 'ph:files', `/citizens/${u}/documents`)
    nav(hasPage('Calendar'), t('citizens.tabs.calendar'), 'ph:calendar-blank', `/citizens/${u}/calendar`)
    nav(hasPage('Attendance'), t('citizens.tabs.attendance'), 'ph:clock', `/citizens/${u}/attendance`)
    nav(hasPage('Economy'), t('citizens.tabs.economy'), 'ph:wallet', `/citizens/${u}/wallets`)
    nav(hasPage('Contacts'), t('citizens.tabs.contacts'), 'ph:address-book', `/citizens/${u}/contacts`)
    return cmds
})

function onMedicineShortcut(e: KeyboardEvent) {
    const el = e.target as HTMLElement
    const tag = (el?.tagName || '').toLowerCase()
    if (tag === 'input' || tag === 'textarea' || el?.isContentEditable) return
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === '/') {
        e.preventDefault()
        focusSearch()
    } else if (e.key.toLowerCase() === 'n' && (isAtLeast('Admin') || can('create_citizen_medicine'))) {
        e.preventDefault()
        state.modal.isAddMedicineOpen = true
    }
}
onMounted(() => window.addEventListener('keydown', onMedicineShortcut))
onUnmounted(() => window.removeEventListener('keydown', onMedicineShortcut))

// Contribute this page's commands + shortcuts to the global palette / help overlay.
const { setPageCommands, clearPageCommands, setPageShortcuts, clearPageShortcuts } = useCommandPalette()
watchEffect(() => setPageCommands(paletteCommands.value))
watchEffect(() => {
    const sc = [{ keys: '/', label: t('search') }]
    if (isAtLeast('Admin') || can('create_citizen_medicine')) {
        sc.push({ keys: 'N', label: t('citizens.medicineJournals.newMedicine') })
    }
    setPageShortcuts(sc)
})
onUnmounted(() => { clearPageCommands(); clearPageShortcuts() })

watch(() => state.modal.isViewMedicineHistoryOpen, (val: any) => { if (!val) fetchCitizenMedicines() })
watch(() => state.viewMode, (newMode) => fetchCitizenMedicines(newMode))
watch(() => state.weekOffset, () => fetchCitizenMedicines(state.viewMode))
watch(() => state.monthOffset, () => fetchCitizenMedicines(state.viewMode))
watch(() => language.locale.value, () => fetchCitizenMedicines())

// ─── Medicine schedule helpers ────────────────────────────────

function isMedicineActiveOnDate(medicine: any, dateStr: string): boolean {
    // 0. Day-of-week / recurrence gate — backend computes exactly which dates
    //    in the fetched range this medicine is actually due on (e.g. a
    //    weekly medicine scheduled for Thursdays only lists Thursdays), so a
    //    non-daily medicine no longer shows as an empty row every day.
    //    `occurs_dates` is null for PN medicines (always available, no fixed
    //    schedule) - only gate when the backend actually computed it.
    if (Array.isArray(medicine?.occurs_dates) && !medicine.occurs_dates.includes(dateStr)) {
        return false
    }

    // 1. Check recurring_until — if set, it is the true end of the schedule
    if (medicine?.recurring_until && dateStr > medicine.recurring_until) return false

    // 2. Check end_date — only applies when there is no recurring_until
    //    (recurring_until extends the schedule beyond the initial end_date)
    if (!medicine?.recurring_until && medicine?.end_date && dateStr > medicine.end_date) return false

    // 3. Check start_date
    if (medicine?.start_date && dateStr < medicine.start_date) return false

    // 4. Check treatment_periods — only restrict if there is at least one valid (filled) period
    const periods = medicine?.treatment_periods
    if (periods && Array.isArray(periods) && periods.length > 0) {
        // Ignore incomplete rows where start or end was never filled in
        const validPeriods = periods.filter((p: any) => p.start && p.end)
        if (validPeriods.length > 0) {
            const inPeriod = validPeriods.some((p: any) => dateStr >= p.start && dateStr <= p.end)
            // Also allow extra_dates to override
            const isExtraDate = (medicine?.extra_dates ?? []).includes(dateStr)
            if (!inPeriod && !isExtraDate) return false
        }
    }

    // 5. Extra dates always count (already handled above or standalone)
    return true
}

// ─── Computed ─────────────────────────────────────────────────

const allMedicines = computed(() => state.medicines?.data ?? [])
const regularMedicines = computed(() => allMedicines.value.filter((m: any) => !m.is_pn_medicine))
const pnMedicines = computed(() => allMedicines.value.filter((m: any) => m.is_pn_medicine))
// Between two treatment periods today: not due, so left out of the round, but
// listed as paused so staff can still see it (AW-2026-12288).
const pausedMedicines = computed(() => {
    const today = moment().format('YYYY-MM-DD')
    return regularMedicines.value.filter((m: any) => m?.pause && !isMedicineActiveOnDate(m, today))
})

// ─── Roadmap #610: time-of-day filter ──────────────────────────
// Combines with the status filter and the filter modal: it narrows which
// doses are shown (and counted), and which medicines have one to show.
const timeFilter = useMedicineTimeFilter(String(citizenUuid))
const timeFilterActive = computed(() => isTimeFilterActive(timeFilter.value))
function tf(doses: any[] | null | undefined): any[] {
    return filterDosesByTime(doses, timeFilter.value)
}
// The dates a medicine has doses for in what is loaded (the day, week or month in view).
const loadedDates = (m: any) => Object.keys(m?.dosage_status_by_date ?? {})
const exactTimeOptions = computed(() => distinctDoseTimes(allMedicines.value, [...new Set(allMedicines.value.flatMap(loadedDates))]))
const shownPnMedicines = computed(() => (!timeFilterActive.value || timeFilter.value.showPn) ? pnMedicines.value : [])
const weekMedicines = computed(() => regularMedicines.value.filter((m: any) => medicineMatches(m, timeFilter.value, loadedDates(m))))
const monthMedicines = weekMedicines
const listMedicines = computed(() => (state.medicines?.data ?? []).filter((m: any) => medicineMatches(m, timeFilter.value, loadedDates(m))))
const timeFilterLabel = computed(() => {
    const f = timeFilter.value
    if (f.exact) return f.exact
    const slot = TIME_SLOTS.find((x) => x.key === f.slot)
    return slot ? `${t(`citizens.medicineJournals.timeFilter.slots.${slot.key}`)} ${slot.range}` : ''
})
const todayStr = computed(() => moment().format('YYYY-MM-DD'))

const timeColumns = computed(() => {
    const times = new Set()
    regularMedicines.value.forEach((m: any) => {
        const entries: any[] = tf(m?.dosage_status_by_date?.[todayStr.value])
        entries.forEach((d: any) => { if (d?.time) times.add(d.time) })
    })
    return Array.from(times).sort() as string[]
})

const todayLabel = computed(() => {
    const loc = intlLocale.value
    return new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())
})

const currentPeriodLabel = computed(() => {
    const loc = intlLocale.value
    const start = moment().add(state.weekOffset, 'weeks').startOf('isoWeek').toDate()
    const end = moment().add(state.weekOffset, 'weeks').endOf('isoWeek').toDate()
    const fmtShort = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short' })
    const fmtFull = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', year: 'numeric' })
    return `${fmtShort.format(start)} – ${fmtFull.format(end)}`
})

const weekDays = computed(() => {
    const loc = intlLocale.value
    const fmtShort = new Intl.DateTimeFormat(loc, { weekday: 'short' })
    const start = moment().add(state.weekOffset, 'weeks').startOf('isoWeek')
    return Array.from({ length: 7 }, (_, i) => {
        const day = start.clone().add(i, 'days')
        const date = day.toDate()
        return {
            dateStr: day.format('YYYY-MM-DD'),
            dayShort: fmtShort.format(date),
            dayNum: day.format('D/M'),
            isToday: day.isSame(moment(), 'day'),
        }
    })
})

const stats = computed(() => {
    const today = moment().format('YYYY-MM-DD')
    let overdue = 0, dueSoon = 0, given = 0, pending = 0
    regularMedicines.value
        .filter((m: any) => isMedicineActiveOnDate(m, today))
        .forEach((m: any) => {
            const entries: any[] = tf(m?.dosage_status_by_date?.[today])
            entries.forEach((d: any) => {
                const s = d?.status
                if (s === 'given' || s === 'delivered') given++
                // Self-administered medicine is handed out periodically, not given dose
                // by dose, so an unlogged slot is never actually overdue - it just
                // hasn't been (and won't be) logged per dose. Matches the missed-dose
                // notification/list suppression already in place for is_self_administered.
                else if (m?.is_self_administered) pending++
                else if (isMissed(d?.time)) overdue++
                else if (isDueSoon(d?.time)) dueSoon++
                else pending++
            })
        })
    return { overdue, dueSoon, given, pending }
})

const alarmBanners = computed(() => {
    const banners: any[] = []
    const today = moment().format('YYYY-MM-DD')
    // Same active-on-date filter as `stats` below — without it, a medicine
    // that isn't actually scheduled today (different recurrence day, ended
    // treatment period) but still has a stale dosage_status_by_date[today]
    // entry shows up as an alarm banner while being correctly excluded from
    // the "X Overdue" count, so the two disagree.
    regularMedicines.value
        .filter((m: any) => isMedicineActiveOnDate(m, today))
        .forEach((m: any) => {
            const name = getMedicineName(m)
            const entries: any[] = m?.dosage_status_by_date?.[today] ?? []
            entries.forEach((d: any) => {
                if (d?.status) return
                // Self-administered medicine is handed out periodically, not given dose
                // by dose - an unlogged slot is expected, not overdue, so it never
                // raises the overdue banner (matches the missed-dose notification/list
                // suppression already in place for is_self_administered).
                if (m?.is_self_administered) return
                if (isMissed(d?.time)) {
                    const mins = minutesSince(d?.time)
                    banners.push({ uuid: `${m.uuid}_${d.time}`, type: 'overdue', medicineName: name, time: d.time, message: t('citizens.medicineJournals.page.medicineIsOverdue', { time: formatMinutesSince(mins) }), medicine: m, dosage: d })
                } else if (isDueSoon(d?.time)) {
                    banners.push({ uuid: `${m.uuid}_${d.time}_soon`, type: 'soon', medicineName: name, time: d.time, message: t('citizens.medicineJournals.page.dueInMinutes', { minutes: minutesUntil(d?.time) }) })
                }
            })
        })
    return banners.slice(0, 4)
})

// ─── Time helpers ─────────────────────────────────────────────
// Thin wrappers over the shared composable, closing over state.now so every
// existing call site below keeps its original single-argument signature.
// See composables/medicineDoseTiming.ts for the range-time fix (2026-08-24) -
// some dosage slots carry a "HH:mm - HH:mm" window instead of a point time,
// which the old inline version silently mishandled (isMissed always false).

const doseTiming = medicineDoseTiming()

function isMissed(time: string): boolean {
    return doseTiming.isMissed(time, state.now)
}

function isDueSoon(time: string): boolean {
    return doseTiming.isDueSoon(time, state.now)
}

function minutesSince(time: string): number {
    return doseTiming.minutesSince(time, state.now)
}

function minutesUntil(time: string): number {
    return doseTiming.minutesUntil(time, state.now)
}

function formatMinutesSince(mins: number): string {
    if (mins < 60) return `${mins} min`
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return m > 0 ? `${h}h ${m}min` : `${h} hour${h !== 1 ? 's' : ''}`
}

// AW-2026-3581 backend follow-up: the PN row's "wait N more" badge used to
// read medicine.last_given_minutes_ago, a field that never existed anywhere
// in the API, so it never rendered. The backend now exposes last_given_at /
// pn_minimum_interval_minutes instead -- these derive the same numbers from
// the real fields (see composables/medicinePnStatus.ts).
const pnStatus = medicinePnStatus()

function pnMinutesSinceLastGiven(medicine: any): number | null {
    return pnStatus.minutesSinceLastGiven(medicine?.last_given_at, state.now)
}

function pnMinutesRemaining(medicine: any): number | null {
    return pnStatus.minutesRemainingInInterval(medicine?.last_given_at, medicine?.pn_minimum_interval_minutes, state.now)
}

// ─── Slot helpers ─────────────────────────────────────────────

function getDosageForTime(medicine: any, time: string) {
    const today = moment().format('YYYY-MM-DD')
    const entries: any[] = medicine?.dosage_status_by_date?.[today] ?? []
    return entries.find((d: any) => d?.time === time) ?? null
}

function getSlotClass(dosage: any, time: string): string {
    const s = dosage?.status
    if (s === 'given') return 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100 cursor-pointer'
    if (s === 'delivered') return 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 cursor-pointer'
    if (s === 'deviated') return 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100 cursor-pointer'
    if (isMissed(time)) return 'bg-red-100 text-red-800 border-red-300 hover:bg-red-200 animate-pulse cursor-pointer'
    if (isDueSoon(time)) return 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 cursor-pointer'
    return 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100 cursor-pointer'
}

function getSlotIcon(dosage: any): string {
    const s = dosage?.status
    if (s === 'given') return 'ph:check-circle'
    if (s === 'delivered') return 'ph:package'
    if (s === 'deviated') return 'ph:warning-circle'
    return 'ph:pill'
}

function getSlotTooltip(dosage: any, time: string): string {
    const s = dosage?.status
    if (s === 'given' && dosage?.given_via_pouring) return t('citizens.medicineJournals.givenViaPouringContainer')
    if (s === 'given') return customPagesStore.getCustomPagesName?.giveMedicine ?? t('citizens.medicineJournals.page.givenLegend')
    if (s === 'delivered' && dosage?.delivered_via_planned_delivery) return t('citizens.medicineJournals.deliveredViaPlannedDelivery')
    if (s === 'delivered') return t('citizens.medicineJournals.history.form.type.delivered')
    if (s === 'deviated') return t('citizens.medicineJournals.history.form.type.deviated')
    if (isMissed(time)) return t('citizens.medicineJournals.page.slotOverdue', { time })
    if (isDueSoon(time)) return t('citizens.medicineJournals.page.slotDueSoon', { minutes: minutesUntil(time), time })
    return t('citizens.medicineJournals.page.slotClickToGive', { time })
}

function getSlotTimeLabel(dosage: any, time: string): string {
    const s = dosage?.status
    // Roadmap #507: with the time it was registered, when there is one.
    const registered = registeredDoseTime(dosage)
    const registeredKey = registeredDoseLabelKey(s)
    if (registered && registeredKey) return t(registeredKey, { time: registered })
    if (s === 'given') return t('citizens.medicineJournals.page.slotGiven')
    if (s === 'delivered') return t('citizens.medicineJournals.page.slotDelivered')
    if (s === 'deviated') return t('citizens.medicineJournals.page.slotDeviation')
    if (isMissed(time)) return `+${formatMinutesSince(minutesSince(time))}`
    if (isDueSoon(time)) return t('citizens.medicineJournals.page.slotInMinutes', { minutes: minutesUntil(time) })
    return t('citizens.medicineJournals.page.slotAt', { time })
}

function getSlotTimeClass(dosage: any, time: string): string {
    const s = dosage?.status
    if (s === 'given') return 'text-green-600'
    if (s === 'delivered') return 'text-blue-600'
    if (s === 'deviated') return 'text-red-600'
    if (isMissed(time)) return 'text-red-600'
    if (isDueSoon(time)) return 'text-amber-600'
    return 'text-gray-400'
}

// The name column used to be a bare 1fr, so each extra dose time squeezed it
// until the labels wrapped one word per line. It now has a floor, and the slot
// columns keep a constant width - the grid scrolls horizontally instead of
// shrinking to fit, so min-width has to be declared for the scroll container.
const DAY_NAME_COL_MIN = 300
const DAY_SLOT_COL = 112

function gridStyle(colCount: number) {
    if (!colCount) return {}
    return {
        display: 'grid',
        gridTemplateColumns: `minmax(${DAY_NAME_COL_MIN}px, 1fr) repeat(${colCount}, ${DAY_SLOT_COL}px)`,
        minWidth: `${DAY_NAME_COL_MIN + colCount * DAY_SLOT_COL}px`,
    }
}

function getWeekDosagesForDay(medicine: any, day: any): any[] {
    if (!isMedicineActiveOnDate(medicine, day.dateStr)) return []
    return tf(medicine?.dosage_status_by_date?.[day.dateStr])
}

function getWeekSlotClass(dosage: any, day: any): string {
    const s = dosage?.status
    const isPast = moment(day.dateStr).isBefore(moment(), 'day')
    const isFuture = moment(day.dateStr).isAfter(moment(), 'day')
    // Only show status colors if there actually IS a status
    if (s === 'given') return 'bg-green-100 text-green-800 border border-green-200 cursor-pointer'
    if (s === 'delivered') return 'bg-blue-100 text-blue-800 border border-blue-200 cursor-pointer'
    if (s === 'deviated') return 'bg-red-100 text-red-800 border border-red-200 cursor-pointer'
    // No status: use date-based coloring
    if (isFuture) return 'bg-gray-50 text-gray-300 border border-gray-100 cursor-pointer'
    if (day.isToday && isMissed(dosage?.time)) return 'bg-red-100 text-red-700 border border-red-200 animate-pulse cursor-pointer'
    if (day.isToday && isDueSoon(dosage?.time)) return 'bg-amber-50 text-amber-700 border border-amber-200 cursor-pointer'
    if (day.isToday) return 'bg-primary/10 text-primary border border-primary/20 cursor-pointer'
    // Past not given = missed
    if (isPast && !s) return 'bg-red-50 text-red-400 border border-red-100'
    return 'bg-gray-50 text-gray-400'
}

function getStatusLabel(dosage: { status?: string | null, given_via_pouring?: boolean, delivered_via_planned_delivery?: boolean } | null): string {
    const status = dosage?.status ?? null
    if (status === 'given' && dosage?.given_via_pouring) return t('citizens.medicineJournals.givenViaPouringContainer')
    if (status === 'given') return customPagesStore.getCustomPagesName?.giveMedicine ?? t('citizens.medicineJournals.page.givenLegend')
    if (status === 'delivered' && dosage?.delivered_via_planned_delivery) return t('citizens.medicineJournals.deliveredViaPlannedDelivery')
    if (status === 'delivered') return t('citizens.medicineJournals.history.form.type.delivered')
    if (status === 'deviated') return t('citizens.medicineJournals.history.form.type.deviated')
    return t('citizens.medicineJournals.page.notGivenStatus')
}

function getStatusBg(status: string | null): string {
    if (status === 'given') return 'bg-green-600'
    if (status === 'delivered') return 'bg-primary'
    if (status === 'deviated') return 'bg-red-600'
    return 'bg-gray-400'
}

function formatScheduleFrequency(medicine: any): string {
    const freq = medicine?.schedule_frequency
    const map: Record<string, string> = {
        everyday: t('citizens.medicineJournals.scheduleFrequencies.everyday'),
        every_other_day: t('citizens.medicineJournals.scheduleFrequencies.every2Days'),
        every_third_day: t('citizens.medicineJournals.scheduleFrequencies.every3Days'),
        every_four_days: t('citizens.medicineJournals.scheduleFrequencies.every4Days'),
        every_five_days: t('citizens.medicineJournals.scheduleFrequencies.every5Days'),
        every_six_days: t('citizens.medicineJournals.scheduleFrequencies.every6Days'),
        weekly: t('citizens.medicineJournals.scheduleFrequencies.weekly'),
        biweekly: t('citizens.medicineJournals.scheduleFrequencies.biweekly'),
        monthly: t('citizens.medicineJournals.scheduleFrequencies.monthly'),
        bimonthly: t('citizens.medicineJournals.scheduleFrequencies.bimonthly'),
        quarterly: t('citizens.medicineJournals.scheduleFrequencies.quarterly'),
        annually: t('citizens.medicineJournals.scheduleFrequencies.annually'),
        custom: t('recurring.custom'),
    }
    return map[freq] ?? freq ?? ''
}

// ADR 0001: a schedule without stored dates counts from the creation day, so the card says so next
// to the next dose date. Custom and stored-date schedules count from their own dates (generated
// from the start date), so the hint would be wrong there.
function countsFromCreationDay(medicine: any): boolean {
    const hasStoredDates = Array.isArray(medicine?.recurring_dates) && medicine.recurring_dates.length > 0
    return !!medicine?.created_at && medicine?.schedule_frequency !== 'custom' && !hasStoredDates
}

function navigateDate(dir: number) {
    if (state.viewMode === "month") {
        state.monthOffset += dir
    } else {
        state.weekOffset += dir
    }
}

function goToToday() {
    state.weekOffset = 0
    state.monthOffset = 0
}

async function navigateToExternalLink(link: any) {
    await navigateTo(link, { external: true, open: { target: '_blank' } })
}


const currentMonthLabel = computed(() => {
    const loc = intlLocale.value
    return new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' }).format(
        moment().add(state.monthOffset, 'months').toDate()
    )
})

const monthDays = computed(() => {
    const target = moment().add(state.monthOffset, 'months')
    const start = target.clone().startOf('month').startOf('isoWeek')
    const end = target.clone().endOf('month').endOf('isoWeek')
    const days = []
    let cur = start.clone()
    while (cur.isSameOrBefore(end, 'day')) {
        days.push({
            dateStr: cur.format('YYYY-MM-DD'),
            dayNum: cur.date(),
            isCurrentMonth: cur.month() === target.month(),
            isToday: cur.isSame(moment(), 'day'),
        })
        cur.add(1, 'day')
    }
    return days
})

const filteredRegularMedicines = computed(() => {
    const today = moment().format('YYYY-MM-DD')
    // First filter by active on today
    const activeMedicines = regularMedicines.value.filter((m: any) => isMedicineActiveOnDate(m, today))
        .filter((m: any) => medicineMatches(m, timeFilter.value, [today]))
    if (!state.statsFilter) return activeMedicines
    return activeMedicines.filter((m: any) => {
        const entries: any[] = tf(m?.dosage_status_by_date?.[today])
        if (state.statsFilter === 'given') return entries.some((d: any) => d?.status === 'given' || d?.status === 'delivered')
        if (state.statsFilter === 'overdue') return entries.some((d: any) => !d?.status && isMissed(d?.time))
        if (state.statsFilter === 'soon') return entries.some((d: any) => !d?.status && isDueSoon(d?.time))
        if (state.statsFilter === 'pending') return entries.some((d: any) => !d?.status && !isMissed(d?.time) && !isDueSoon(d?.time))
        return true
    })
})

function toggleStatsFilter(filter: string) {
    state.statsFilter = state.statsFilter === filter ? null : filter
    if (state.statsFilter) state.viewMode = 'day'
}

function getMonthDosagesForDay(medicine: any, dateStr: string): any[] {
    if (!isMedicineActiveOnDate(medicine, dateStr)) return []
    return tf(medicine?.dosage_status_by_date?.[dateStr])
}

function getMonthSlotClass(status: string | null, time: string, dateStr: string): string {
    const s = status
    const isFuture = dateStr > moment().format('YYYY-MM-DD')
    if (s === 'given') return 'bg-green-100 text-green-800'
    if (s === 'delivered') return 'bg-blue-100 text-blue-800'
    if (s === 'deviated') return 'bg-red-100 text-red-800'
    if (isFuture) return 'text-gray-300'
    return 'text-gray-400'
}

function getMonthSlotBorderClass(status: string | null, time: string, dateStr: string): string {
    const isFuture = dateStr > moment().format('YYYY-MM-DD')
    const isToday = dateStr === moment().format('YYYY-MM-DD')
    if (status === 'given') return 'border-green-300'
    if (status === 'delivered') return 'border-blue-300'
    if (status === 'deviated') return 'border-red-300'
    if (isFuture) return 'border-gray-100'
    if (isToday && isMissed(time)) return 'border-red-300'
    if (isToday) return 'border-primary/30'
    return 'border-gray-200'
}

function getMonthSlotBgClass(status: string | null, time: string, dateStr: string): string {
    const isFuture = dateStr > moment().format('YYYY-MM-DD')
    const isToday = dateStr === moment().format('YYYY-MM-DD')
    if (status === 'given') return 'bg-green-50 text-green-800'
    if (status === 'delivered') return 'bg-blue-50 text-blue-800'
    if (status === 'deviated') return 'bg-red-50 text-red-800'
    if (isFuture) return 'bg-gray-50 text-gray-300'
    if (isToday && isMissed(time)) return 'bg-red-50 text-red-700'
    if (isToday) return 'bg-primary/5 text-primary'
    return 'bg-white text-gray-500'
}

async function fetchCitizenMedicines(viewMode?: string) {
    state.error = {} as Error
    state.isTableLoading = true
    const activeMode = viewMode ?? state.viewMode
    try {
        // Send date range based on view mode so backend returns correct statuses
        const today = moment().format('YYYY-MM-DD')
        let startDate = today
        let endDate = today
        if (activeMode === 'week') {
            startDate = moment().add(state.weekOffset, 'weeks').startOf('isoWeek').format('YYYY-MM-DD')
            endDate = moment().add(state.weekOffset, 'weeks').endOf('isoWeek').format('YYYY-MM-DD')
        } else if (activeMode === 'month') {
            startDate = moment().add(state.monthOffset, 'months').startOf('month').format('YYYY-MM-DD')
            endDate = moment().add(state.monthOffset, 'months').endOf('month').format('YYYY-MM-DD')
        } else {
            // Day view: fetch 30 days back to show history
            startDate = moment().subtract(30, 'days').format('YYYY-MM-DD')
            endDate = moment().add(30, 'days').format('YYYY-MM-DD')
        }

        const params: any = {
            citizen_uuid: citizenUuid,
            medication_type: citizenMedicineStore.getFilterMedicationType,
            page: currentTablePage,
            page_length: state.currentPageLength,
            sortField: state.sortData.sortField,
            sortOrder: state.sortData.sortOrder,
            start_date: startDate,
            end_date: endDate,
            ...state.dataFilter,
        }
        if (citizenMedicineStore.getFilterByActiveInactiveDeactivated === 'deactivated') {
            params.is_deactivated = true
        } else {
            params.is_active = citizenMedicineStore.getFilterByActiveInactiveDeactivated === 'active'
        }
        const response = await medicineJournalService.getMedicines(params)
        if (response) {
            state.medicines = response
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function previous() {
    currentTablePage--
    fetchCitizenMedicines()
}

function next() {
    currentTablePage++
    fetchCitizenMedicines()
}

function changePageLength(event: any) {
    currentTablePage = 1
    state.currentPageLength = Number(event.target.value)
    fetchCitizenMedicines()
}

function sort(s: any) {
    currentTablePage = 1
    state.sortData = { sortField: s.column, sortOrder: s.sort }
    fetchCitizenMedicines()
}

function handleSearch(value: any) {
    currentTablePage = 1
    state.dataFilter.search = value?.[0] === '' ? [] : value
    fetchCitizenMedicines()
}

function setFilter(filter: any) {
    citizenMedicineStore.setFilterByActiveInactiveDeactivated(filter.isActive.value)
    citizenMedicineStore.setFilterMedicationType(filter.medicationType)
    fetchCitizenMedicines()
}

function addRemoveMedicine(medicine: any) {
    citizenMedicineStore.addRemoveSelectedMedicine(medicine)
}

function viewMedicine(medicine: any) {
    state.selectedMedicine = medicine
    state.modal.isViewMedicineOpen = true
}

function closeViewMedicineModal() {
    state.modal.isViewMedicineOpen = false
    state.selectedMedicine = {}
}

function closeGiveMedicineModal() {
    state.modal.isGiveMedicineOpen = false
    state.preselectedDate = null
    state.preselectedTime = null
    state.historyCache = {}
    fetchCitizenMedicines()
}

// A give-medicine dialog can hit an empty pouring container (HTTP 409,
// `pouring_empty: true`) and offer "New pouring" as one of the two ways
// forward — that closes the give dialog it came from and opens this one,
// pre-selecting the medicine when the caller knows exactly which one it is
// (the bulk "give all" flow does not, since the 409 doesn't say which
// medicine in the batch ran out, so it is left unset there).
function openNewPouringFromGiveMedicine(medicineUuid: string | null) {
    state.modal.isGiveMedicineOpen = false
    state.pouringPreselectedMedicineUuid = medicineUuid ?? null
    state.modal.isNewPouringOpen = true
}

function openNewPouringFromGiveMultiple() {
    state.modal.isGiveMedicinesOpen = false
    state.pouringPreselectedMedicineUuid = null
    state.modal.isNewPouringOpen = true
}

function closeNewPouringModal() {
    state.modal.isNewPouringOpen = false
    state.pouringPreselectedMedicineUuid = null
}

// Roadmap #624: a planned delivery covers several medicines at once. From the
// selection bar it starts with the ticked medicines; from the toolbar with
// every scheduled (non-PN) medicine - a weekend leave usually needs them all.
function openNewPlannedDelivery(selectedUuids: string[] = []) {
    state.plannedDeliveryPreselected = selectedUuids.length
        ? [...selectedUuids]
        : regularMedicines.value.filter((m: any) => !m.is_deactivated && !m.is_draft).map((m: any) => m.uuid)
    state.modal.isNewPlannedDeliveryOpen = true
}

// Taken over from FMK without a dosage plan yet: the backend refuses to give it.
const awaitsFmkPlan = (medicine: any) => Boolean(medicine.is_from_fmk && medicine.is_draft)

function giveMedicine(medicine: any) {
    state.selectedMedicine = medicine
    state.modal.isGiveMedicineOpen = true
}

function givePNMedicine(medicine: any) {
    state.selectedMedicine = medicine
    state.modal.isGivePNMedicineOpen = true
}

// ─── Bulk selection / bulk give ────────────────────────────────

// Only what is actually on screen can be "all" — the list is paginated, so
// selecting rows the user cannot see would be a lie. The two views render
// different collections: day view shows filteredRegularMedicines + pnMedicines,
// list view shows every loaded row.
const visibleMedicines = computed(() =>
    state.viewMode === 'list'
        ? listMedicines.value
        : [...filteredRegularMedicines.value, ...shownPnMedicines.value]
)

// AW-2026-3581: "select all" used to sweep PN medicines in too, unlike the
// one-click "give all due" (dueNowDoses below), which deliberately excludes
// them since PN needs an evaluator picked per dose. PN rows stay individually
// selectable -- the bulk-give modal already has a dedicated, working PN
// section -- they're just not swept in/out by the "select all" toggle.
const selectableMedicines = computed(() =>
    visibleMedicines.value.filter((m: any) => !m.is_pn_medicine)
)

const isAllSelected = computed(() =>
    selectableMedicines.value.length > 0 &&
    selectableMedicines.value.every((m: any) => citizenMedicineStore.getSelectedMedicines?.includes(m.uuid))
)

function toggleSelectAll() {
    if (isAllSelected.value) {
        citizenMedicineStore.removeSelectedMedicines(selectableMedicines.value)
    } else {
        citizenMedicineStore.addSelectedMedicines(selectableMedicines.value)
    }
}

// Every scheduled dose that is due or overdue today and not yet registered.
// PN needs an evaluator and self-administered medicines are the citizen's own
// responsibility, so neither belongs in a one-click bulk registration.
const shownDoseCountToday = computed(() =>
    filteredRegularMedicines.value.reduce((n: number, m: any) => n + tf(m?.dosage_status_by_date?.[todayStr.value]).length, 0))

const dueNowDoses = computed(() => {
    const doses: any[] = []
    filteredRegularMedicines.value.forEach((medicine: any) => {
        if (medicine.is_self_administered || medicine.is_deactivated) return
        const entries: any[] = tf(medicine?.dosage_status_by_date?.[todayStr.value])
        entries.forEach((d: any) => {
            if (d?.status || !d?.dosage) return
            if (isMissed(d?.time) || isDueSoon(d?.time)) doses.push({ medicine, dosage: d })
        })
    })
    return doses
})

async function giveAllDue() {
    state.modal.isGiveAllDueOpen = false
    if (!dueNowDoses.value.length) return

    const byMedicine = new Map<string, any>()
    dueNowDoses.value.forEach(({ medicine, dosage }: any) => {
        if (!byMedicine.has(medicine.uuid)) {
            byMedicine.set(medicine.uuid, {
                citizen_medicine_uuid: medicine.uuid,
                is_pn_medicine: false,
                dosages: [],
            })
        }
        byMedicine.get(medicine.uuid).dosages.push({
            medicine_uuid: medicine.uuid,
            time: dosage.time,
            dosage: dosage.dosage,
            type: 'given',
            comment: '',
        })
    })

    state.isTableLoading = true
    try {
        const response = await medicineHistoryService.saveAllMedicineHistory({
            date: todayStr.value,
            medicines: Array.from(byMedicine.values()),
        })
        if (response?.warning) {
            state.error = { message: response.message } as Error
            return
        }
        if (response?.data) {
            successAlert(`${t('alert.success')}!`, `${t('citizens.medicineJournals.history.form.alert.successfullyAdded')}.`)
            state.historyCache = {}
            await fetchCitizenMedicines()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function openGiveMedicineOnDate(medicine: any, dosage: any, day: any) {
    if (!isMedicineActiveOnDate(medicine, day.dateStr)) return
    state.selectedMedicine = medicine
    state.preselectedDate = day.dateStr
    state.preselectedTime = dosage?.time ?? null
    state.modal.isGiveMedicineOpen = true
}

function openGiveMedicine(medicine: any, dosage: any) {
    state.selectedMedicine = medicine
    // Preselect the slot that was clicked, the same way the week/month views do.
    // Without this the modal opens with nothing chosen and the user has to pick
    // the dose again — which is what made the day view cost an extra click.
    state.preselectedDate = todayStr.value
    state.preselectedTime = dosage?.time ?? null
    state.modal.isGiveMedicineOpen = true
}
function quickGive(alarm: any) {
    if (alarm.medicine) {
        state.selectedMedicine = alarm.medicine
        state.preselectedDate = todayStr.value
        state.preselectedTime = alarm?.time ?? null
        state.modal.isGiveMedicineOpen = true
    }
}

function giveFromWarning() {
    state.modal.isGiveMedicineOpen = true
    state.missedWarning = null
}

function viewMedicineHistory(medicine: any) {
    state.selectedMedicine = medicine
    state.modal.isViewMedicineHistoryOpen = true
}

function viewPouringHistory(medicine: any) {
    state.selectedMedicine = medicine
    state.modal.isViewPouringHistoryOpen = true
}

function editMedicine(medicine: any) {
    state.selectedMedicine = medicine
    state.modal.isEditMedicineOpen = true
}

function closeEditMedicineModal() {
    state.modal.isEditMedicineOpen = false
    state.selectedMedicine = {}
}

function confirmMedicineActivation(medicine: any) {
    state.selectedMedicine = medicine
    state.modal.isActivateMedicineOpen = true
}

function confirmMedicineDeactivation(medicine: any) {
    state.selectedMedicine = medicine
    state.modal.isDeactivateMedicineOpen = true
}

async function toggleActivateDeactivateMedicine() {
    state.error = {} as Error
    state.isTableLoading = true
    try {
        const response = await medicineJournalService.activateDeactivateMedicine(state.selectedMedicine.uuid)
        if (response?.data) {
            fetchCitizenMedicines()
            successAlert(`${t('alert.success')}!`, response.data.is_deactivated ? `${t('citizens.medicineJournals.alert.successfullyDeactivated')}.` : `${t('citizens.medicineJournals.alert.successfullyActivated')}.`)
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}
</script>

<style scoped>
/* Soft attention pulse on the "Overdue" stat card when something is overdue. */
@keyframes pulse-danger {
    0%, 100% { box-shadow: 0 0 0 0 rgba(248, 113, 113, 0); }
    50% { box-shadow: 0 0 0 4px rgba(248, 113, 113, 0.35); }
}
.pulse-danger {
    animation: pulse-danger 1.8s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
    .pulse-danger { animation: none; }
}
</style>
