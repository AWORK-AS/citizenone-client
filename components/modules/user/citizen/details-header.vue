<template>
    <div data-search-exclude>
        <LoadingSpinner :isActive="state.isPageLoading">
            <Alert type="danger" :text="state?.error?.message"
                v-if="state.error?.message && state.error.message.length > 0" />
            <!-- A suggestion only: nothing is created unless the user chooses to. -->
            <div v-if="showEpikriseHint"
                class="mb-4 flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 sm:flex-row sm:items-center"
                role="status">
                <Icon name="ph:file-text" class="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <p class="grow text-sm text-slate-700">{{ $t('epikrise.dischargeHint.text') }}</p>
                <div class="flex items-center gap-2">
                    <FormButton type="button" buttonStyle="action" @click="state.modal.isNewEpikriseOpen = true">
                        {{ $t('epikrise.dischargeHint.create') }}
                    </FormButton>
                    <button type="button"
                        class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-surface-100 hover:text-primary"
                        :aria-label="$t('epikrise.dischargeHint.dismiss')" @click="dismissEpikriseHint">
                        <Icon name="heroicons:x-mark" class="h-5 w-5" aria-hidden="true" />
                    </button>
                </div>
            </div>
            <!-- Roadmap #403: a note marked "Opmærksomhed", shown above everything
                 and whether or not the details are open. The same element as the
                 note in the details, so "Vis mere" works the same way. -->
            <div v-if="showAttention" data-testid="note-attention-box"
                class="mb-4 flex gap-3 rounded-xl border border-orange-300 border-l-4 border-l-orange-500 bg-orange-50 px-4 py-3"
                role="status">
                <Icon name="ph:warning" class="h-5 w-5 shrink-0 text-orange-600" aria-hidden="true" />
                <div class="min-w-0 flex-1 space-y-1 text-sm">
                    <p class="font-semibold text-orange-800">{{ $t('citizens.noteAttention') }}</p>
                    <div ref="noteContentRef" class="text-gray-800" :class="state.showExpandedNote ? '' : 'line-clamp-6'">
                        <div v-html="state.selectedCitizen?.data?.note" class="content" />
                    </div>
                    <button v-if="state.noteOverflows" type="button" @click="state.showExpandedNote = !state.showExpandedNote"
                        class="text-xs font-medium text-orange-800 hover:text-orange-900 underline-offset-2 hover:underline">
                        {{ state.showExpandedNote ? $t('showLess') : $t('showMore') }}
                    </button>
                </div>
            </div>
            <!-- Roadmap #643: a dental patient who is not billed the usual way.
                 The header is on every patient tab, Invoices included, so the
                 clinic sees it before it bills. -->
            <div v-if="payerWarningKeys.length > 0" data-testid="payer-warning"
                class="mb-4 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3"
                role="status">
                <Icon name="ph:warning" class="h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                <div class="text-sm text-amber-900">
                    <p class="font-semibold">{{ $t('citizens.form.dental.payerWarning.title') }}</p>
                    <p v-for="key in payerWarningKeys" :key="key">
                        {{ $t(`citizens.form.dental.payerWarning.${key}`) }}
                    </p>
                </div>
            </div>
            <ModulesUserCitizenNursingAreasActiveProblems :citizenUuid="citizenUuid" />
            <div class="grid grid-cols-12 gap-6 relative">
                <div :class="[
                    'col-span-12',
                    'w-full bg-white ring-1 ring-surface-200 rounded-xl p-5'
                ]">
                    <div class="md:flex md:items-start md:gap-x-6">
                        <div class="flex justify-center flex-shrink-0">
                            <Tooltip :text="$t('citizens.riskHistory.title')">
                                <button type="button" class="relative" @click="state.modal.isRiskHistoryOpen = true">
                                    <img :src="state.selectedCitizen?.data?.image ?? avatarUrl(`${state.selectedCitizen?.data?.firstname + ' ' + state.selectedCitizen?.data?.lastname}`)"
                                        :class="[
                                            state.selectedCitizen?.data?.latest_risk_assessment === null && 'border-secondary',
                                            state.selectedCitizen?.data?.latest_risk_assessment?.assessment === 'no risk' && 'border-green-700',
                                            state.selectedCitizen?.data?.latest_risk_assessment?.assessment === 'increased risk' && 'border-yellow-500',
                                            state.selectedCitizen?.data?.latest_risk_assessment?.assessment === 'acute increased risk' && 'border-red-600',
                                            'rounded-full w-14 h-14 object-cover border-[3px]'
                                        ]" />
                                    <span class="absolute inset-0 rounded-full shadow-inner" aria-hidden="true" />
                                </button>
                            </Tooltip>
                        </div>
                        <div class="w-full min-w-0 space-y-3">
                            <div class="text-center md:text-left">
                                <div class="flex justify-between gap-x-4">
                                    <div class="min-w-0">
                                        <!-- The chips wrap to a second line; the name never does.
                                             It broke over two lines beside four controls. -->
                                        <div class="flex flex-wrap items-center gap-x-1 gap-y-1.5">
                                            <h1 class="text-xl font-semibold text-slate-900 whitespace-nowrap mr-1">
                                                {{ state.selectedCitizen?.data?.firstname }}
                                                {{ state.selectedCitizen?.data?.lastname }}
                                            </h1>
                                            <Tooltip :text="$t('citizens.table.actions.edit')"
                                                v-if="userStore.getUser?.roles?.[0]?.name === 'Admin' || userStore.user?.permissions?.find((p: any) => p.name === 'update_citizen')">
                                                <button type="button" class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-surface-100 hover:text-primary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                                                    :aria-label="$t('citizens.table.actions.edit')"
                                                    @click="navigateTo(`/citizens/${state.selectedCitizen?.data?.uuid}/view-edit`)">
                                                    <Icon name="ph:pencil-simple" class="w-5 h-5" aria-hidden="true" />
                                                </button>
                                            </Tooltip>
                                            <!-- Roadmap #560: the citizen's traffic lights, read-only. Only
                                                 when one has text and the company shows the fields. -->
                                            <Tooltip :text="$t('citizens.trafficLights.view')" v-if="showTrafficLights">
                                                <button type="button" data-testid="traffic-lights-button"
                                                    class="relative inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-surface-100 hover:text-primary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                                                    :aria-label="$t('citizens.trafficLights.view')"
                                                    @click="state.modal.isTrafficLightsOpen = true">
                                                    <Icon name="ph:traffic-signal" class="w-5 h-5" aria-hidden="true" />
                                                    <span v-if="currentTrafficLight" aria-hidden="true"
                                                        :class="['absolute top-1 right-1 size-2 rounded-full ring-2 ring-white',
                                                            currentTrafficLight === 'green' && 'bg-green-700',
                                                            currentTrafficLight === 'yellow' && 'bg-yellow-500',
                                                            currentTrafficLight === 'red' && 'bg-red-600']" />
                                                </button>
                                            </Tooltip>
                                            <ModulesUserMeetingsStartNowButton :citizenUuid="state.selectedCitizen?.data?.uuid" />
                                            <Tooltip :text="$t('citizens.openInNewWindow')" v-if="isDesktopApp">
                                                <button type="button" class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-surface-100 hover:text-primary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                                                    :aria-label="$t('citizens.openInNewWindow')"
                                                    @click="openInNewDesktopWindow($route.fullPath)">
                                                    <Icon name="ph:arrow-square-out" class="w-5 h-5" aria-hidden="true" />
                                                </button>
                                            </Tooltip>
                                            <!-- Follow-ups belong to care plans. A dental clinic
                                                 writes none, and the bell sat on every patient. -->
                                            <Tooltip :text="$t('plansandgoals.followUps')" v-if="hasCarePlans">
                                                <button type="button" class="relative inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-surface-100 hover:text-primary transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                                                    :aria-label="$t('plansandgoals.followUps')"
                                                    @click="state.modal.isFollowUpNotificationsOpen = true">
                                                    <Icon name="ph:bell-ringing" class="w-5 h-5" aria-hidden="true" />
                                                    <span v-if="state.followUpReminderCount > 0"
                                                        class="absolute -top-0.5 -right-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-red-500 rounded-full">
                                                        {{ state.followUpReminderCount }}
                                                    </span>
                                                </button>
                                            </Tooltip>
                                            <span v-if="isBirthdayToday"
                                                class="inline-flex items-center gap-x-1 rounded-full bg-secondary-50 px-2.5 py-1 text-xs font-semibold text-secondary ring-1 ring-secondary-100">
                                                <Icon name="ph:cake" class="h-4 w-4" aria-hidden="true" />
                                                {{ $t('citizens.birthdayToday') }}
                                            </span>
                                            <span v-if="state.selectedCitizen?.data?.requires_interpreter"
                                                class="inline-flex items-center gap-x-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                                                <Icon name="ph:translate" class="h-4 w-4" aria-hidden="true" />
                                                {{ $t('citizens.form.requiresInterpreter') }}
                                            </span>
                                            <!-- Whether this patient can reach the portal, on the
                                                 screen the clinician actually works from. -->
                                            <button v-if="hasPatientPortal" type="button"
                                                class="inline-flex items-center gap-x-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1"
                                                :class="hasPortalAccess
                                                    ? 'bg-green-50 text-green-800 ring-green-200 hover:bg-green-100'
                                                    : 'bg-gray-50 text-gray-600 ring-gray-200 hover:bg-gray-100'"
                                                :title="$t('patient.staff.portalBadgeHelp')"
                                                @click="navigateTo(`/citizens/${state.selectedCitizen?.data?.uuid}/view-edit`)">
                                                <Icon :name="hasPortalAccess ? 'ph:device-mobile-speaker' : 'ph:device-mobile-slash'"
                                                    class="h-4 w-4" aria-hidden="true" />
                                                {{ hasPortalAccess ? $t('patient.staff.portalActive') : $t('patient.staff.portalInactive') }}
                                            </button>

                                        </div>
                                        <div class="mt-0.5 flex flex-wrap items-center gap-x-3">
                                        <p class="text-sm text-slate-500 tabular-nums"
                                            v-if="hasSocialSecurityNumberAccess()">
                                            {{ state.selectedCitizen?.data?.social_security_number }}
                                        </p>
                                        <!-- Only customers who came from another system have one,
                                             so the line is left out rather than shown empty. -->
                                        <Tooltip v-if="state.selectedCitizen?.data?.case_number && showsCitizenField('Case number')"
                                            :text="$t('citizens.form.caseNumberHint')" class="w-fit">
                                            <p class="text-sm text-slate-500 tabular-nums">
                                                {{ $t('citizens.table.caseNumber') }}: {{ state.selectedCitizen.data.case_number }}
                                            </p>
                                        </Tooltip>
                                        <!-- AW-2026-12233: back to the inquiries this intervention came from,
                                             for those with the Inquiries page only. -->
                                        <NuxtLink v-for="inquiry in state.linkedInquiries" :key="inquiry.uuid"
                                            :to="`/inquiries/${inquiry.uuid}`"
                                            class="inline-flex items-center gap-1 text-sm text-primary hover:underline tabular-nums">
                                            <Icon name="ph:tray" class="size-4" aria-hidden="true" />
                                            {{ $t('inquiryCaseLink.inquiryNumber', { number: inquiry.inquiry_number }) }}
                                        </NuxtLink>
                                        <!-- Roadmap #643: journal number, who pays and the risk
                                             profile on every patient tab. Left out on the tooth
                                             chart, whose own strip already shows them. -->
                                        <template v-if="showDentalFacts">
                                            <p v-if="dentalProfile.patient_number" data-testid="dental-patient-number"
                                                class="text-sm text-slate-500 tabular-nums">
                                                {{ $t('citizens.form.dental.patientNumber') }}: {{ dentalProfile.patient_number }}
                                            </p>
                                            <p v-if="dentalPayer" data-testid="dental-payer" class="text-sm text-slate-500">
                                                {{ $t('citizens.toothChart.strip.payer') }}: {{ dentalPayer }}
                                            </p>
                                            <p v-if="dentalProfile.risk_profile" data-testid="dental-risk"
                                                class="inline-flex items-center gap-1.5 text-sm text-slate-500">
                                                <span class="size-2.5 rounded-full" aria-hidden="true"
                                                    :style="{ backgroundColor: dentalRiskColor(dentalProfile) }" />
                                                {{ $t('citizens.form.dental.riskProfile.label') }}:
                                                {{ $t(`citizens.form.dental.riskProfile.${dentalProfile.risk_profile}`) }}
                                            </p>
                                        </template>
                                        </div>
                                    </div>
                                    <div>
                                        <LoadingSpinner :isActive="state.isPageLoading">
                                            <div v-if="isInterventionCheckinEnabled"
                                                class="bg-white rounded-md flex items-center justify-between gap-x-2 px-4">
                                                <p class="text-sm text-primary font-semibold whitespace-nowrap">
                                                    {{ state.selectedCitizen?.data?.is_checked_in ?
                                                        $t('timeRegistration.checkOut') :
                                                        $t('timeRegistration.checkIn') }}
                                                </p>
                                                <div class="flex items-center gap-x-1">
                                                    <FormSwitch
                                                        :value="state.selectedCitizen?.data?.is_checked_in ?? false"
                                                        @toggleSwitch="toggleLogin" />
                                                </div>
                                            </div>
                                            <div class="w-fit flex items-center gap-x-1 cursor-pointer px-4"
                                                @click="state.modal.isViewPatienCareHoursOpen = true"
                                                v-if="hasInterventionHoursAccess()">
                                                <Tooltip :text="$t('citizens.interventionHours.interventionHours')"
                                                    class="flex items-center mt-0.5 shrink-0">
                                                    <Icon name="ph:clock" class="h-4 w-4 text-slate-400" aria-hidden="true" />
                                                </Tooltip>
                                                <p class="text-sm text-slate-700">
                                                    {{ formatNumber(language.locale.value,
                                                        state.selectedCitizen?.data?.patient_care_hours) }}
                                                </p>
                                            </div>
                                        </LoadingSpinner>
                                        <!-- The QR card used to be a column of its own, stretching the
                                             header to its height with empty space. -->
                                        <div v-if="$route.name === 'citizens-uuid-medicine-journals' && !userStore.getUser?.company?.medicine_qr_code_hidden" class="flex justify-end px-4 pt-2">
                                            <Popover class="relative">
                                                <PopoverButton
                                                    class="inline-flex items-center gap-x-1.5 rounded-lg border-1.5 border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:border-blue-700">
                                                    <Icon name="ph:qr-code" class="size-4" aria-hidden="true" />
                                                    {{ $t('citizens.medicineJournals.qrCode') }}
                                                    <Icon name="ph:caret-down" class="size-3" aria-hidden="true" />
                                                </PopoverButton>
                                                <PopoverPanel
                                                    class="absolute right-0 z-30 mt-2 w-64 rounded-xl bg-white p-4 shadow-lg ring-1 ring-black/5">
                                                    <ModulesUserCitizenMedicineQrHeader :selectedCitizen="state.selectedCitizen" />
                                                </PopoverPanel>
                                            </Popover>
                                        </div>
                                        <div v-if="$route.name === 'citizens-uuid-journals' && (showUseOfForce || showIncidents)" class="flex justify-end px-4 pt-2">
                                            <ModulesUserCitizenReportMenu :selectedCitizen="state.selectedCitizen"
                                                :showUseOfForce="showUseOfForce" :showIncidents="showIncidents"
                                                @help="state.modal.isViewRelevantHelpLinksOpen = true" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <!-- Collapsed, the header is name, flags and CAVE: what someone needs
                                 before writing a note. The rest is one click away and the choice
                                 is remembered. -->
                            <template v-if="state.showDetails">
                            <dl class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-3 border-t border-surface-100 pt-4">
                                <div class="sm:col-span-2" v-if="(state.selectedCitizen?.data?.address?.street ||
                                    state.selectedCitizen?.data?.address?.region ||
                                    state.selectedCitizen?.data?.address?.municipality ||
                                    state.selectedCitizen?.data?.address?.city ||
                                    state.selectedCitizen?.data?.address?.post_code) && hasAddressAccess()">
                                    <dt class="text-xs text-slate-500">{{ $t('citizens.address') }}</dt>
                                    <dd class="mt-0.5 text-sm text-slate-800"><span v-if="state.selectedCitizen?.data?.address?.street">
                                            {{ state.selectedCitizen?.data?.address?.street }},
                                        </span>
                                        <span v-if="state.selectedCitizen?.data?.address?.region?.name">
                                            {{ state.selectedCitizen?.data?.address?.region?.name }},
                                        </span>
                                        <span v-if="state.selectedCitizen?.data?.address?.municipality">
                                            {{ state.selectedCitizen?.data?.address?.municipality?.name }},
                                        </span>
                                        <span v-if="state.selectedCitizen?.data?.address?.city">
                                            {{ state.selectedCitizen?.data?.address?.city }},
                                        </span>
                                        <span v-if="state.selectedCitizen?.data?.address?.post_code">
                                            {{ state.selectedCitizen?.data?.address?.post_code }}
                                        </span></dd>
                                        </div>
                                <div class="contents">
                                    <div v-if="state.selectedCitizen?.data?.birthday && hasBirthdayAccess()">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.birthday') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ formatDateToReadable(state.selectedCitizen?.data?.birthday) }}</dd>
                                    </div>
                                    <div v-if="state.selectedCitizen?.data?.email && hasEmailAddressAccess()">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.emailAddress') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ state.selectedCitizen?.data?.email }}</dd>
                                    </div>
                                    <div v-if="state.selectedCitizen?.data?.phone && showsCitizenField('Phone')">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.phone') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ state.selectedCitizen?.data?.phone }}</dd>
                                    </div>
                                    <div v-if="spokenLanguagesSummary && showsCitizenField('Spoken languages')">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.spokenLanguages') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ spokenLanguagesSummary }}</dd>
                                    </div>
                                    <div v-if="primaryCaseworkerName && showsCitizenField('Case worker')">
                                        <dt class="text-xs text-slate-500">{{ term('caseworker', $t('citizens.form.primaryCaseworker')) }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ primaryCaseworkerName }}</dd>
                                    </div>
                                    <!-- Paragraf / indsatstype, when the company shows it under "Borgerens visning". -->
                                    <div v-if="interventionTypeLabel && showsCitizenField('Intervention type')" data-testid="citizen-intervention-type">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.interventionType') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ interventionTypeLabel }}</dd>
                                    </div>
                                    <div v-if="state.selectedCitizen?.data?.date_admitted && hasDateAdmittedAccess()">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.dateAdmitted') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ formatDateToReadable(state.selectedCitizen?.data?.date_admitted) }}</dd>
                                    </div>
                                    <div v-if="state.selectedCitizen?.data?.date_discharged && hasDateDischargedAccess()">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.dateDischarged') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ formatDateToReadable(state.selectedCitizen?.data?.date_discharged) }}</dd>
                                    </div>
                                    <button
                                        class="flex items-center gap-x-2 text-sm text-slate-700 outline-none hover:text-primary"
                                        @click="state.modal.isInquiryStayDataOpen = true"
                                        v-if="userStore.getUser?.company?.industry?.system_name === 'social_welfare' && ['Crisis center', 'Shelter'].includes(userStore.getUser?.company?.facility_type?.en_name)">
                                        <div class="flex items-center mt-0.5 shrink-0">
                                            <Icon name="ph:file" class="h-4 w-4 text-slate-400" aria-hidden="true" />
                                        </div>
                                        {{ $t('citizens.inquiryStayData.inquiryAndStayData') }}
                                    </button>
                                    <button
                                        class="flex items-center gap-x-2 text-sm text-slate-700 outline-none hover:text-primary"
                                        @click="state.modal.isDevelopmentGraphOpen = true"
                                        v-if="userStore.getUser?.company?.industry?.system_name === 'employment_services'">
                                        <div class="flex items-center mt-0.5 shrink-0">
                                            <Icon name="ph:chart-bar" class="h-4 w-4 text-slate-400" aria-hidden="true" />
                                        </div>
                                        {{ $t('citizens.developmentGraph.title') }}
                                    </button>
                                    <button
                                        class="flex items-center gap-x-2 text-sm text-slate-700 outline-none hover:text-primary"
                                        @click="state.modal.isEmploymentProgramOpen = true"
                                        v-if="userStore.getUser?.company?.industry?.system_name === 'employment_services'">
                                        <div class="flex items-center mt-0.5 shrink-0">
                                            <Icon name="ph:briefcase" class="h-4 w-4 text-slate-400" aria-hidden="true" />
                                        </div>
                                        {{ $t('citizens.sections.employmentProgram') }}
                                    </button>
                                </div>
                                <div class="contents">
                                    <div v-if="state.selectedCitizen?.data?.ean_number && hasEANNumberAccess()">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.eanNumber') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ state.selectedCitizen?.data?.ean_number }}</dd>
                                    </div>
                                    <div v-if="state.selectedCitizen?.data?.pricing && hasPricingAccess()">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.pricing') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ formatNumber(language.locale.value,
                                                state.selectedCitizen?.data?.pricing) }}</dd>
                                                </div>
                                    <div v-if="state.selectedCitizen?.data?.pricing_start_date">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.pricingStartDate') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ formatDateToReadable(state.selectedCitizen?.data?.pricing_start_date) }}</dd>
                                    </div>
                                    <div v-if="state.selectedCitizen?.data?.paying_municipality && hasPayingMunicipalityAccess()">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.payingMunicipality') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ state.selectedCitizen?.data?.paying_municipality?.name }}</dd>
                                    </div>
                                    <div v-if="state.selectedCitizen?.data?.assessment_municipality && hasAssessmentMunicipalityAccess()">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.assessmentMunicipality') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ state.selectedCitizen?.data?.assessment_municipality?.name }}</dd>
                                    </div>
                                    <div v-if="state.selectedCitizen?.data?.responsible_municipality && hasResponsibleMunicipalityAccess()">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.responsibleMunicipality') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ state.selectedCitizen?.data?.responsible_municipality?.name }}</dd>
                                    </div>
                                    <div v-if="state.selectedCitizen?.data?.transportation && hasTransportationAccess()">
                                        <dt class="text-xs text-slate-500">{{ $t('citizens.form.transportation') }}</dt>
                                        <dd class="mt-0.5 text-sm text-slate-800">{{ state.selectedCitizen?.data?.transportation }}</dd>
                                    </div>
                                </div>
                            </dl>
                            <dl class="flex flex-wrap gap-x-8 gap-y-3">
                                <div v-if="state.selectedCitizen?.data?.departments?.length > 0 && hasDepartmentAccess()">
                                    <dt class="text-xs text-slate-500">{{ $t('citizens.departments') }}</dt>
                                    <dd class="mt-1 flex flex-wrap gap-1.5">
                                    <span v-for="(department, index) in state.selectedCitizen?.data?.departments"
                                        :key=index class="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary">
                                        {{ department?.name }}
                                    </span>
                                </dd>
                            </div>
                                <div v-if="state.selectedCitizen?.data?.addictions?.length > 0 && hasAddictionsAccess()">
                                    <dt class="text-xs text-slate-500">{{ customPagesStore.getCustomPagesName?.addictions }}</dt>
                                    <dd class="mt-1 flex flex-wrap gap-1.5">
                                    <span v-for="(addiction, index) in state.selectedCitizen?.data?.addictions"
                                        :key=index class="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary">
                                        {{ addiction?.name }}
                                    </span>
                                </dd>
                            </div>
                                <div v-if="state.selectedCitizen?.data?.diagnoses?.length > 0 && hasDiagnosesAccess()">
                                    <dt class="text-xs text-slate-500">{{ $t('citizens.diagnoses') }}</dt>
                                    <dd class="mt-1 flex flex-wrap gap-1.5">
                                    <span v-for="(diagnosis, index) in state.selectedCitizen?.data?.diagnoses"
                                        :key=index class="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary">
                                        {{ diagnosis?.name }}
                                    </span>
                                </dd>
                            </div>
                                <div v-if="state.selectedCitizen?.data?.allergies?.length > 0 && hasMedicationAllergiesAccess()">
                                    <dt class="text-xs text-slate-500">{{ $t('citizens.medicationAllergies') }}</dt>
                                    <dd class="mt-1 flex flex-wrap gap-1.5">
                                    <!-- Red, not the brand chip: CAVE is the one tag here that is a warning. -->
                                    <span v-for="(allergy, index) in state.selectedCitizen?.data?.allergies" :key=index
                                        class="rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-200">
                                        {{ allergy?.name }}
                                    </span>
                                </dd>
                            </div>
                                <div v-if="state.selectedCitizen?.data?.rooms?.length > 0 && hasRoomsAccess() &&
                                        userStore.getUser?.company?.industry?.system_name === 'social_welfare' && ['Crisis center', 'Shelter'].includes(userStore.getUser?.company?.facility_type?.en_name)">
                                    <dt class="text-xs text-slate-500">{{ $t('citizens.rooms') }}</dt>
                                    <dd class="mt-1 flex flex-wrap gap-1.5">
                                    <span v-for="(room, index) in state.selectedCitizen?.data?.rooms" :key=index
                                        class="rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary">
                                        {{ room?.name }}
                                    </span>
                                    </dd>
                                </div>
                            </dl>
                            <div ref="noteContentRef" class="text-sm text-gray-700"
                                :class="state.showExpandedNote ? '' : 'line-clamp-1'"
                                v-if="hasNoteAccess() && state.selectedCitizen?.data?.note && !showAttention">
                                <div v-html="state.selectedCitizen?.data?.note" class="content" />
                            </div>
                            <button @click="state.showExpandedNote = !state.showExpandedNote"
                                class="text-primary text-xs hover:text-primary-700"
                                v-if="hasNoteAccess() && state.noteOverflows && !showAttention">
                                {{ state.showExpandedNote ? $t('showLess') : $t('showMore') }}
                            </button>
                            <div class="space-y-1">
                                <button @click="toggleTimeline" class="text-primary text-xs hover:text-primary-700"
                                    v-if="state.timelineEntries.length > 0">
                                    {{ state.showTimeline ? $t('citizens.hideTimeline') : $t('citizens.showTimeline') }}
                                </button>
                                <div v-if="state.showTimeline">
                                    <LoadingSpinner :isActive="state.isTimelineLoading">
                                        <div class="max-h-96 overflow-y-auto">
                                            <ModulesUserCitizenTimelineEntryList :timeline="state.timelineEntries"
                                                @delete="handleTimelineDelete" />
                                        </div>
                                    </LoadingSpinner>
                                    <NuxtLink :to="`/citizens/${citizenUuid}/timeline`"
                                        class="text-primary text-xs hover:text-primary-700">
                                        {{ $t('citizens.timeline.viewFullTimeline') }}
                                    </NuxtLink>
                                </div>
                            </div>
                            </template>
                            <div v-else-if="state.selectedCitizen?.data?.allergies?.length > 0 && hasMedicationAllergiesAccess()"
                                class="text-xs flex items-center flex-wrap gap-1.5">
                                <p>{{ $t('citizens.medicationAllergies') }}:</p>
                                <span v-for="(allergy, index) in state.selectedCitizen?.data?.allergies" :key=index
                                    class="rounded-md bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-200">
                                    {{ allergy?.name }}
                                </span>
                            </div>
                            <button type="button" @click="toggleDetails" :aria-expanded="state.showDetails"
                                class="inline-flex items-center gap-x-1 text-xs font-medium text-primary hover:text-primary-700">
                                {{ state.showDetails ? $t('citizens.hideDetails') : $t('citizens.showDetails') }}
                                <Icon :name="state.showDetails ? 'ph:caret-up' : 'ph:caret-down'" class="size-3" aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <ModulesUserCitizenPlanStatusTemplateModalFollowUpNotifications
                :isModalOpen="state.modal.isFollowUpNotificationsOpen" :citizenUuid="citizenUuid"
                @close="state.modal.isFollowUpNotificationsOpen = false" @refreshCount="fetchFollowUpReminderCount" />
            <ModulesUserCitizenInquiryStayDataModalView :isModalOpen="state.modal.isInquiryStayDataOpen"
                @close="state.modal.isInquiryStayDataOpen = false" :selectedCitizen="state.selectedCitizen" />
            <ModulesUserCitizenEmploymentProgramModalView :isModalOpen="state.modal.isEmploymentProgramOpen"
                @close="state.modal.isEmploymentProgramOpen = false" :selectedCitizen="state.selectedCitizen" />
            <ModulesUserCitizenInterventionHoursModalView :isModalOpen="state.modal.isViewPatienCareHoursOpen"
                @close="state.modal.isViewPatienCareHoursOpen = false" @refreshCitizenDetails="fetchCitizen()"
                @openTimeLogs="switchToTimeLogs" />
            <ModulesUserCitizenTimeLogsModalView :isModalOpen="state.modal.isViewTimeLogsOpen"
                :citizenUuid="citizenUuid" @close="state.modal.isViewTimeLogsOpen = false"
                @openInterventionHours="switchToInterventionHours" />
            <ModulesUserCitizenUseOfForceModalRelevantHelpLinks :isModalOpen="state.modal.isViewRelevantHelpLinksOpen"
                @close="state.modal.isViewRelevantHelpLinksOpen = false" />
            <ModulesUserCitizenDevelopmentGraphModalView :isModalOpen="state.modal.isDevelopmentGraphOpen"
                @close="state.modal.isDevelopmentGraphOpen = false" />
            <ModulesUserCitizenRiskHistoryModalView :isModalOpen="state.modal.isRiskHistoryOpen"
                :citizenUuid="citizenUuid" @close="state.modal.isRiskHistoryOpen = false" />
            <ModulesUserCitizenTrafficLightsModalView :isModalOpen="state.modal.isTrafficLightsOpen"
                :citizen="state.selectedCitizen?.data ?? {}" :canEdit="canEditCitizen"
                @close="state.modal.isTrafficLightsOpen = false" />
            <ModulesUserCitizenTimeRegistrationModalType :isModalOpen="state.modal.isTimeInTypeModalOpen"
                :hourTypes="checkInHourTypes" :showTransport="isTransportRegistrationEnabled"
                @close="state.modal.isTimeInTypeModalOpen = false" @openTransport="openTransportLogin"
                @open-work="workLogin" />
            <ModulesUserCitizenTimeRegistrationModalTransport type="login"
                :isModalOpen="state.modal.isTransportLoginOpen" @transportLogin="transportLogin"
                @close="state.modal.isTransportLoginOpen = false" @submitTransportLogin="transportLogin" />
            <ModulesUserCitizenTimeRegistrationModalTransport type="logout"
                :isModalOpen="state.modal.isTransportLogoutOpen" @transportLogout="transportLogout"
                @close="state.modal.isTransportLogoutOpen = false" @submitTransportLogout="transportLogout" />

            <!-- Arrival Confirmation Modal -->
            <ModulesUserCitizenTimeRegistrationModalConfirmArrival :isModalOpen="state.modal.isConfirmArrivalOpen"
                :citizenName="`${state.selectedCitizen?.data?.firstname || ''} ${state.selectedCitizen?.data?.lastname || ''}`"
                :citizenAddress="state.selectedCitizen?.data?.address?.street || ''"
                :distanceInMeters="state.arrivalDistance" :totalDistanceKm="locationTracking.getTotalDistanceKm()"
                @close="state.modal.isConfirmArrivalOpen = false" @confirmed="onArrivalConfirmed"
                @dismissed="onArrivalDismissed" />

            <!-- Work Confirmation Modal -->
            <ModulesUserCitizenTimeRegistrationModalConfirmWorking :isModalOpen="state.modal.isConfirmWorkingOpen"
                :citizenName="`${state.selectedCitizen?.data?.firstname || ''} ${state.selectedCitizen?.data?.lastname || ''}`"
                :workingMinutes="state.workingMinutes" @close="state.modal.isConfirmWorkingOpen = false"
                @confirmed="onWorkConfirmed" @dismissed="onWorkDismissed" />

            <ModulesUserEpikriseModalNew v-if="epikrise.canCreate.value" :isModalOpen="state.modal.isNewEpikriseOpen"
                :citizenUuid="citizenUuid" :admissionDate="state.selectedCitizen?.data?.date_admitted ?? ''"
                :dischargeDate="state.selectedCitizen?.data?.date_discharged ?? ''"
                @close="state.modal.isNewEpikriseOpen = false" @created="onEpikriseCreated" />
        </LoadingSpinner>
    </div>
</template>

<script setup lang="ts">
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue'
import { citizenService } from '@/components/api/user/CitizenService'
import { interventionHoursService } from '@/components/api/user/InterventionHoursService'
import { useCheckInHourTypes } from '@/composables/useCheckInHourTypes'
import { reportService } from '@/components/api/user/ReportService'
import { timelineService } from '@/components/api/user/TimelineService'
import { TIMELINE_PAGE_SIZE } from '@/composables/timelinePaging'
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { useCustomPagesStore } from '@/store/custom-pages'
import { useCitizenStore } from '@/store/citizen'
import { useUserStore } from '@/store/user'
import { usePermissions } from '@/composables/usePermissions'
import { useCitizenFieldVisibility } from '@/composables/useCitizenFieldVisibility'
import { useConfetti } from '@/composables/useConfetti'
import { useRecentCitizens } from '@/composables/useRecentCitizens'
import { useContinuity } from '@/composables/useContinuity'
import { useIsDesktopApp, reportRecentDesktopItem, openInNewDesktopWindow } from '@/composables/useIsDesktopApp'
import { useNumberFormatter } from '@/composables/numberFormatter'
import { useTerminology } from '@/composables/useTerminology'
import { useSpokenLanguages } from '@/composables/useSpokenLanguages'
import { useAlert } from '@/composables/alert'
import { formFieldConfigService } from '@/components/api/user/FormFieldConfigService'
import { activeLight, filledLights, trafficLightsVisible } from '@/utils/trafficLights'
import { payerWarnings } from '@/utils/payerWarning'
import { showAttentionNote } from '@/utils/citizenNoteAttention'
import { dentalRiskColor, hasDentalFacts, payerSummary } from '@/utils/dentalPatientFacts'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'
import { canOpenPage, canReportIncidents, canReportUseOfForce } from '@/composables/pageAccess'
import { citizenInquiryService } from '@/components/api/user/CitizenInquiryService'

const router = useRouter()
const { formatDateToReadable } = useDatetimeFormatter()
const { formatNumber } = useNumberFormatter()
const language = useI18n()
const { t } = useI18n()
const { term } = useTerminology()
const { warningAlert } = useAlert()
const customPagesStore = useCustomPagesStore() as any
const citizenStore = useCitizenStore() as any
const userStore = useUserStore() as any

// Care plans, their follow-ups and the score that feeds the development graph. Off for an
// industry that writes no care plans; the company can switch it back on under "What do you use?".
const hasCarePlans = computed(() => userStore.getUser?.company?.onboarding_preferences?.modules?.carePlans !== false)
const { isAtLeast, can } = usePermissions()
// Which fields the company shows, and to which roles. Shared with the hover card.
const { showsCitizenField } = useCitizenFieldVisibility()
const epikrise = useEpikrise()
const citizenUuid = router?.currentRoute?.value?.params?.uuid as string
const isDesktopApp = useIsDesktopApp()

const locationTracking = useLocationTracking()
const workTimeTracking = useWorkTimeTracking()

const noteContentRef = ref<HTMLElement | null>(null)

// "Show more" depends on whether the clamped note overflows, which can only be
// measured while the note is on screen. The note lives inside the details, so
// with details collapsed at load there is nothing to measure: measure again
// whenever the note element appears and when its width changes.
function measureNoteOverflow() {
    const el = noteContentRef.value
    if (!el) return
    // Expanded, the note never overflows; keep the button so it can collapse again.
    if (state.showExpandedNote) return
    state.noteOverflows = el.scrollHeight > el.clientHeight + 2
}
let noteResizeObserver: ResizeObserver | null = null
watch(noteContentRef, (el) => {
    noteResizeObserver?.disconnect()
    noteResizeObserver = null
    if (!el) return
    measureNoteOverflow()
    if (typeof ResizeObserver !== 'undefined') {
        noteResizeObserver = new ResizeObserver(() => measureNoteOverflow())
        noteResizeObserver.observe(el)
    }
}, { flush: 'post' })
onBeforeUnmount(() => noteResizeObserver?.disconnect())

// The citizen's paragraph / intervention type, as the citizen list shows it.
const interventionTypeLabel = computed(() => {
    const section = state.selectedCitizen?.data?.section
    return section?.label || section?.name || ''
})

const DETAILS_KEY = 'citizenHeader.showDetails'

function readShowDetails() {
    try {
        return localStorage.getItem(DETAILS_KEY) === '1'
    } catch {
        return false
    }
}

const state = reactive({
    showDetails: import.meta.client ? readShowDetails() : false,
    error: {} as Error,
    isPageLoading: false,
    followUpReminderCount: 0,
    modal: {
        isFollowUpNotificationsOpen: false,
        isInquiryStayDataOpen: false,
        isViewPatienCareHoursOpen: false,
        isViewRelevantHelpLinksOpen: false,
        isViewTimeLogsOpen: false,
        isTimeInTypeModalOpen: false,
        isTransportLoginOpen: false,
        isTransportLogoutOpen: false,
        isConfirmArrivalOpen: false,
        isConfirmWorkingOpen: false,
        isDevelopmentGraphOpen: false,
        isEmploymentProgramOpen: false,
        isRiskHistoryOpen: false,
        isTrafficLightsOpen: false,
        isNewEpikriseOpen: false,
    },
    epikriseHintDismissed: false,
    selectedCitizen: {} as any,
    showExpandedNote: false,
    noteOverflows: false,
    showTimeline: false,
    timelineEntries: [] as any[],
    isTimelineLoading: false,
    arrivalDistance: 0,
    workingMinutes: 0,
    linkedInquiries: [] as any[],
})

// AW-2026-12233: the inquiries this intervention was made from. Consultants and others without
// the Inquiries page never ask, and the API refuses them anyway.
async function fetchLinkedInquiries() {
    if (!citizenUuid || !canOpenPage(userStore.getUser, 'Inquiries', 'inquiry_pipeline_enabled')) return
    try {
        const response = await citizenInquiryService.getInquiriesForCitizen(citizenUuid)
        state.linkedInquiries = (response?.data ?? []).filter((inquiry: any) => inquiry.inquiry_number)
    } catch {
        state.linkedInquiries = []
    }
}
// Patient portal status, shown as a chip on the header for clinics that run it.
const hasPatientPortal = computed(() => !!userStore.getUser?.has_patient_app)
const hasPortalAccess = computed(() => !!state.selectedCitizen?.data?.has_system_access)

const arrivalCheckState = reactive({
    hasShownPrompt: false,
    isCheckingArrival: false,
})

const workCheckState = reactive({
    hasShownPrompt: false,
})

const isTransportRegistrationEnabled = computed(() => {
    return userStore.getUser?.can_register_transport === true
})

const isInterventionCheckinEnabled = computed(() => {
    return userStore.getUser?.company?.intervention_checkin_enabled === true
})

// The hour types chosen when checking in; empty unless the company uses them.
const { checkInHourTypes, fetchHourTypes, checkInPayload } = useCheckInHourTypes()

const primaryCaseworkerName = computed(() => {
    const caseworker = state.selectedCitizen?.data?.primary_case_worker
    if (!caseworker?.firstname && !caseworker?.lastname) return null
    return [caseworker?.firstname, caseworker?.lastname].filter(Boolean).join(' ')
})

// The hint is remembered per citizen and discharge date, so a new discharge asks again.
const epikriseHintKey = computed(() => `epikrise-hint-dismissed:${citizenUuid}:${state.selectedCitizen?.data?.date_discharged ?? ''}`)

// Group 4, BUT or a foreign patient: who pays is not the usual (Roadmap #643).
const showAttention = computed(() => showAttentionNote(state.selectedCitizen?.data, hasNoteAccess()))
const payerWarningKeys = computed(() => payerWarnings(state.selectedCitizen?.data?.dental_profile))

// Journal number, who pays and the risk profile under the name (Roadmap #643).
// Not on the tooth chart: its strip shows the same, with more.
const dentalProfile = computed(() => state.selectedCitizen?.data?.dental_profile ?? {})
const dentalPayer = computed(() => payerSummary(state.selectedCitizen?.data?.dental_profile, t))
const showDentalFacts = computed(() =>
    hasDentalFacts(state.selectedCitizen?.data?.dental_profile)
    && !String(router.currentRoute.value.name ?? '').startsWith('citizens-uuid-tooth-chart'))

const showEpikriseHint = computed(() =>
    epikrise.canCreate.value
    && !!state.selectedCitizen?.data?.date_discharged
    && !state.epikriseHintDismissed
    && !String(router.currentRoute.value.name ?? '').startsWith('citizens-uuid-epikriser'))

watch(epikriseHintKey, (key: string) => {
    try {
        state.epikriseHintDismissed = localStorage.getItem(key) === '1'
    } catch {
        state.epikriseHintDismissed = false
    }
}, { immediate: true })

function dismissEpikriseHint() {
    state.epikriseHintDismissed = true
    try {
        localStorage.setItem(epikriseHintKey.value, '1')
    } catch { /* the hint simply comes back next time */ }
}

function onEpikriseCreated(created: any) {
    state.modal.isNewEpikriseOpen = false
    if (created?.uuid) navigateTo(`/citizens/${citizenUuid}/epikriser/${created.uuid}`)
}

const { celebrate } = useConfetti()
const { recordVisit } = useRecentCitizens()
const { reportContinuity } = useContinuity()
let birthdayCelebrated = false

function isTodaysBirthday(birthday?: string | null) {
    if (!birthday) return false
    const now = new Date()
    const todayMonthDay = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    return String(birthday).slice(5, 10) === todayMonthDay
}

// Tells the user why the confetti fired, right on the citizen's header.
const isBirthdayToday = computed(() => isTodaysBirthday(state.selectedCitizen?.data?.birthday))

// Which languages the citizen speaks, mother tongue first, so staff can see it
// before starting a conversation.
const { summarise: summariseSpokenLanguages } = useSpokenLanguages()
const spokenLanguagesSummary = computed(() =>
    summariseSpokenLanguages(state.selectedCitizen?.data?.spoken_languages, term('motherTongue', t('citizens.form.motherTongue')).toLowerCase())
)

// A little 🎂 confetti when you open a citizen on their birthday.
function celebrateBirthdayIfToday(birthday?: string | null) {
    if (birthdayCelebrated || !isTodaysBirthday(birthday)) return
    birthdayCelebrated = true
    celebrate()
}

// ─── Roadmap #560: traffic lights ───────────────────────────────
// The company's citizen edit-form settings decide whether the fields are shown
// at all, the same setting the edit form follows.
const citizenFormFields = ref<Record<string, boolean> | null>(null)
async function fetchCitizenFormFields() {
    try {
        const response = await formFieldConfigService.getFormConfigs({ entity_type: 'citizen' })
        citizenFormFields.value = (response?.data ?? []).find((c: any) => c.form_type === 'edit')?.form_fields ?? null
    } catch { /* shown, as on the form, when the settings can't be read */ }
}
const showTrafficLights = computed(() =>
    trafficLightsVisible(citizenFormFields.value) && filledLights(state.selectedCitizen?.data).length > 0)
const currentTrafficLight = computed(() => {
    const light = activeLight(state.selectedCitizen?.data?.latest_risk_assessment)
    return light && filledLights(state.selectedCitizen?.data).some((l) => l.light === light) ? light : null
})
// The same check as the edit (pencil) button.
const canEditCitizen = computed(() => userStore.getUser?.roles?.[0]?.name === 'Admin'
    || !!userStore.user?.permissions?.find((p: any) => p.name === 'update_citizen'))

onMounted(() => {
    fetchLinkedInquiries()
    fetchCitizen()
    fetchCitizenFormFields()
    fetchFollowUpReminderCount()
    fetchTimeline()
    fetchHourTypes()

    if (isTransportRegistrationEnabled.value) {
        const savedLocationState = locationTracking.getSavedTrackingState()
        if (savedLocationState && savedLocationState.isTracking && savedLocationState.careHourUuid && savedLocationState.citizenUuid === citizenUuid) {
            nextTick(() => {
                if (state.selectedCitizen?.data?.is_checked_in && savedLocationState.careHourUuid) {
                    arrivalCheckState.hasShownPrompt = locationTracking.getArrivalPromptShown()
                    startLocationTracking(savedLocationState.careHourUuid)
                }
            })
        }
    }

    const savedWorkState = workTimeTracking.getSavedWorkTimeState()
    if (savedWorkState && savedWorkState.isWorking && savedWorkState.careHourUuid && savedWorkState.citizenUuid === citizenUuid) {

        nextTick(() => {
            if (state.selectedCitizen?.data?.is_checked_in && !state.selectedCitizen?.data?.current_care_hour?.is_transportation) {
                workTimeTracking.restoreFromState(savedWorkState, showWorkPrompt)
            }
        })
    }
})

watch(
    () => locationTracking.currentLocation.value,
    (newLocation) => {
        if (!isTransportRegistrationEnabled.value) return
        if (!newLocation || !state.selectedCitizen?.data?.is_checked_in) return
        if (!state.selectedCitizen?.data?.current_care_hour?.is_transportation) return
        if (arrivalCheckState.hasShownPrompt) return

        checkIfNearCitizen(newLocation)
    }
)

function checkIfNearCitizen(userLocation: { lat: number; lng: number }) {
    const citizen = state.selectedCitizen?.data
    if (!citizen?.address?.latitude || !citizen?.address?.longitude) return

    const destination = {
        lat: Number(citizen.address.latitude),
        lng: Number(citizen.address.longitude),
    }

    const { isNear, distance } = locationTracking.isNearDestination(destination, 150)

    if (isNear && !arrivalCheckState.hasShownPrompt) {
        arrivalCheckState.hasShownPrompt = true
        arrivalCheckState.isCheckingArrival = true
        state.modal.isConfirmArrivalOpen = true
        state.arrivalDistance = distance
        locationTracking.setArrivalPromptShown(true)
    }
}

function showWorkPrompt() {
    if (workCheckState.hasShownPrompt) return

    workCheckState.hasShownPrompt = true
    state.workingMinutes = workTimeTracking.getWorkingMinutes()
    state.modal.isConfirmWorkingOpen = true
}

async function onArrivalConfirmed() {
    await locationTracking.logCurrentLocation()

    const currentLat = locationTracking.currentLocation.value?.lat
    const currentLng = locationTracking.currentLocation.value?.lng
    const totalDistanceKm = locationTracking.getTotalDistanceKm()

    let arrivalAddress = ''
    if (currentLat && currentLng) {
        try {
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${currentLat}&lon=${currentLng}&zoom=18&addressdetails=1`,
                {
                    headers: {
                        'Accept-Language': 'da,en',
                    }
                }
            )
            const data = await response.json()
            if (data && data.display_name) {
                arrivalAddress = data.display_name
            }
        } catch (error) {
            console.error('Failed to get arrival address:', error)
            arrivalAddress = `${currentLat}, ${currentLng}`
        }
    }

    state.error = {}
    state.isPageLoading = true
    try {
        if (state.selectedCitizen?.data?.is_checked_in) {
            await stopLocationTracking()

            const params = {
                is_transportation: true,
                geo_end_lat: currentLat,
                geo_end_lng: currentLng,
                end_address: arrivalAddress,
                note: `${t('citizens.timeRegistration.confirmArrival.arrivedAt')} ${arrivalAddress}. ${t('citizens.timeRegistration.confirmArrival.totalDistance')}: ${totalDistanceKm.toFixed(2)}km`
            }

            const response = await interventionHoursService.checkout(citizenUuid, params)
            if (response?.data) {
                await fetchCitizen()
                state.modal.isConfirmArrivalOpen = false
            }
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

function onArrivalDismissed() {
    arrivalCheckState.hasShownPrompt = false
    state.modal.isConfirmArrivalOpen = false
    locationTracking.setArrivalPromptShown(false)
}

function onWorkConfirmed() {
    workCheckState.hasShownPrompt = false
    state.modal.isConfirmWorkingOpen = false
}

function onWorkDismissed() {
    workLogout()
}

function startLocationTracking(careHourUuid: string) {
    if (!isTransportRegistrationEnabled.value) return

    arrivalCheckState.hasShownPrompt = locationTracking.getArrivalPromptShown()

    locationTracking.startTracking(
        careHourUuid,
        (location) => {

        },
        (error) => {

        },
        30000,
        state.selectedCitizen?.data?.uuid,
        `${state.selectedCitizen?.data?.firstname} ${state.selectedCitizen?.data?.lastname}`,
        state.selectedCitizen?.data?.address?.street,
        Number(state.selectedCitizen?.data?.address?.latitude),
        Number(state.selectedCitizen?.data?.address?.longitude)
    )
}

async function stopLocationTracking() {
    await locationTracking.stopTracking()
    arrivalCheckState.hasShownPrompt = false
    arrivalCheckState.isCheckingArrival = false
}

async function fetchCitizen() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await citizenService.getCitizen(citizenUuid)
        if (response) {
            state.selectedCitizen = response
            citizenStore.setSelectedCitizen(response?.data)
            recordVisit(response?.data)
            reportContinuity('citizen', response?.data?.uuid, `${response?.data?.firstname ?? ''} ${response?.data?.lastname ?? ''}`)
            if (useIsDesktopApp() && response?.data?.uuid) {
                reportRecentDesktopItem({
                    type: 'citizen',
                    uuid: response.data.uuid,
                    label: `${response.data.firstname ?? ''} ${response.data.lastname ?? ''}`.trim(),
                })
            }
            celebrateBirthdayIfToday(response?.data?.birthday)
            await nextTick()
            measureNoteOverflow()
        }
    } catch (error: any) {
        state.error = error
        // Unknown, or outside the departments and assignments this user may
        // see (e.g. opened from an old link). Say so instead of an empty page.
        // On a fresh load this answer can beat the layout's user fetch, which
        // is what switches the app to the user's language, so use the one saved.
        if (error?.status === 404) {
            const options = { locale: userStore.getLanguage || undefined }
            warningAlert(t('citizens.notFoundOrNoAccess.title', {}, options), t('citizens.notFoundOrNoAccess.message', {}, options))
            navigateTo('/citizens', { replace: true })
        }
    }
    state.isPageLoading = false
}

function toggleDetails() {
    state.showDetails = !state.showDetails
    try {
        localStorage.setItem(DETAILS_KEY, state.showDetails ? '1' : '0')
    } catch {
        // Private windows can refuse storage; the toggle still works for this visit.
    }
}

// The company's use-of-force choice plus, as for incidents, the role's page
// (Roadmap #199: hidden per role under Settings -> Roles -> Page access).
const showUseOfForce = computed(() => canReportUseOfForce(userStore?.getUser))
const showIncidents = computed(() => canReportIncidents(userStore?.getUser))

function toggleTimeline() {
    state.showTimeline = !state.showTimeline
}

async function fetchTimeline() {
    state.isTimelineLoading = true
    try {
        // A preview: the newest page only, with a link to the full timeline.
        const response = await timelineService.getTimeline(citizenUuid, { page: 1, per_page: TIMELINE_PAGE_SIZE })
        state.timelineEntries = response?.data ?? []
    } catch (error: any) {
        state.error = error
    }
    state.isTimelineLoading = false
}

async function handleTimelineDelete(uuid: string) {
    try {
        await timelineService.deleteEvent(uuid)
        fetchTimeline()
    } catch (error: any) {
        state.error = error
    }
}

watch(() => language.locale.value, () => {
    state.timelineEntries = []
    if (state.showTimeline) {
        fetchTimeline()
    }
})

async function fetchFollowUpReminderCount() {
    try {
        const response = await reportService.getUserReportFollowUpByCitizen(citizenUuid)
        if (response?.data) {
            state.followUpReminderCount = response.data.length
        }
    } catch {
    }
}

function selectTimeInType() {
    if (!isTransportRegistrationEnabled.value && !checkInHourTypes.value.length) {
        workLogin()
        return
    }

    state.modal.isTimeInTypeModalOpen = true
}

async function workLogin(hourTypeUuid?: string) {
    state.error = {}
    state.isPageLoading = true
    try {
        if (!state.selectedCitizen?.data?.is_checked_in) {
            const params = checkInPayload(hourTypeUuid)
            const response = await interventionHoursService.checkin(citizenUuid, params)
            if (response?.data) {
                const careHourUuid = response.data.uuid || response.data.citizen_care_hour_uuid

                await fetchCitizen()

                if (careHourUuid) {
                    workTimeTracking.startTracking(
                        careHourUuid,
                        showWorkPrompt,
                        state.selectedCitizen?.data?.uuid,
                        `${state.selectedCitizen?.data?.firstname} ${state.selectedCitizen?.data?.lastname}`
                    )
                }
            }
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

function openTransportLogin() {
    if (!isTransportRegistrationEnabled.value) {
        console.warn('Transport registration is disabled')
        return
    }

    state.modal.isTimeInTypeModalOpen = false
    state.modal.isTransportLoginOpen = true
}

function openTransportLogout() {
    if (!isTransportRegistrationEnabled.value) {
        console.warn('Transport registration is disabled')
        return
    }

    state.modal.isTimeInTypeModalOpen = false
    state.modal.isTransportLogoutOpen = true
}

async function transportLogin(transportLoginDetails: any) {
    if (!isTransportRegistrationEnabled.value) {
        console.error('Transport registration is disabled')
        return
    }

    state.error = {}
    state.isPageLoading = true
    try {
        if (!state.selectedCitizen?.data?.is_checked_in) {
            const params = {
                is_transportation: true,
                geo_start_lat: transportLoginDetails.geo_start_lat,
                geo_start_lng: transportLoginDetails.geo_start_lng,
                start_address: transportLoginDetails.start_address,
                note: transportLoginDetails.note,
                vehicle_registration: transportLoginDetails.vehicle_registration ?? null,
            }
            const response = await interventionHoursService.checkin(citizenUuid, params)
            if (response?.data) {
                const careHourUuid = response.data.uuid || response.data.citizen_care_hour_uuid

                await fetchCitizen()
                state.modal.isTransportLoginOpen = false

                if (careHourUuid) {
                    startLocationTracking(careHourUuid)
                }
            }
        }
    } catch (error: any) {
        state.error = error
        // Refused by the case's registration rules (mileage not allowed, or
        // the month's kilometres used up): close the dialog so the message
        // above shows.
        if (error?.errors?.citizen_uuid) {
            state.modal.isTransportLoginOpen = false
        }
    }
    state.isPageLoading = false
}

function toggleLogin() {
    if (!state.selectedCitizen?.data?.is_checked_in) {
        selectTimeInType()
    } else {
        if (state.selectedCitizen?.data?.current_care_hour?.is_transportation && isTransportRegistrationEnabled.value) {
            openTransportLogout()
        } else {
            workLogout()
        }
    }
}

async function workLogout() {
    state.error = {}
    state.isPageLoading = true
    try {
        workTimeTracking.stopTracking()

        const params = {}
        const response = await interventionHoursService.checkout(citizenUuid, params)
        if (response?.data) {
            fetchCitizen()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function transportLogout(transportLogoutDetails: any) {
    if (!isTransportRegistrationEnabled.value) {
        console.error('Transport registration is disabled')
        return
    }

    state.error = {}
    state.isPageLoading = true
    try {
        if (state.selectedCitizen?.data?.is_checked_in) {
            await stopLocationTracking()

            const params = {
                is_transportation: true,
                geo_end_lat: transportLogoutDetails.geo_end_lat,
                geo_end_lng: transportLogoutDetails.geo_end_lng,
                end_address: transportLogoutDetails.end_address,
                note: transportLogoutDetails.note
            }
            const response = await interventionHoursService.checkout(citizenUuid, params)
            if (response?.data) {
                fetchCitizen()
                state.modal.isTransportLogoutOpen = false
            }
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

function switchToTimeLogs() {
    state.modal.isViewPatienCareHoursOpen = false
    state.modal.isViewTimeLogsOpen = true
}

function switchToInterventionHours() {
    state.modal.isViewTimeLogsOpen = false
    state.modal.isViewPatienCareHoursOpen = true
}


function hasSocialSecurityNumberAccess() {
    return showsCitizenField('Social security number')
}

function hasAddressAccess() {
    return showsCitizenField('Address')
}

function hasInterventionHoursAccess() {
    return showsCitizenField('Intervention hours')
}

function hasBirthdayAccess() {
    return showsCitizenField('Birthday')
}

function hasEmailAddressAccess() {
    return showsCitizenField('Email address')
}

function hasDateAdmittedAccess() {
    return showsCitizenField('Date admitted')
}

function hasDateDischargedAccess() {
    return showsCitizenField('Date discharged')
}

function hasEANNumberAccess() {
    return showsCitizenField('EAN number')
}

function hasPricingAccess() {
    return showsCitizenField('Pricing')
}

function hasPayingMunicipalityAccess() {
    return showsCitizenField('Paying municipality')
}

function hasAssessmentMunicipalityAccess() {
    return showsCitizenField('Assessment municipality')
}

function hasResponsibleMunicipalityAccess() {
    return showsCitizenField('Responsible municipality')
}

function hasTransportationAccess() {
    return showsCitizenField('Transportation')
}

function hasDepartmentAccess() {
    return showsCitizenField('Department')
}

function hasAddictionsAccess() {
    return showsCitizenField('Addictions')
}

function hasDiagnosesAccess() {
    return showsCitizenField('Diagnoses')
}

function hasMedicationAllergiesAccess() {
    return showsCitizenField('Medication allergies')
}

function hasRoomsAccess() {
    return showsCitizenField('Rooms')
}

function hasNoteAccess() {
    return showsCitizenField('Note')
}
</script>