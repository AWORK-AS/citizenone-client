<template>
    <div class="space-y-5">
        <Alert type="danger" :text="state.error?.message"
            v-if="state.error?.message && state.error.message.length > 0" />

        <div class="flex flex-wrap items-start justify-between gap-3">
            <p class="max-w-3xl text-sm text-gray-500">
                {{ inquiryUuid ? $t('consultantMatch.description') : $t('consultantMatch.generalDescription') }}
            </p>
            <!-- The whole list, not the current result: the search criteria
                 do not travel with it. -->
            <FormButton type="button" buttonStyle="secondary" :disabled="state.isExporting"
                :title="$t('consultantMatch.exportHint')" @click="exportConsultants">
                <Icon name="ph:file-xls" class="size-4" />
                {{ state.isExporting ? $t('consultantMatch.exporting') : $t('consultantMatch.export') }}
            </FormButton>
        </div>

        <div class="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <!-- What the case needs -->
            <div class="rounded-lg border border-gray-200 bg-white p-4">
                <p class="mb-4 text-sm font-semibold text-gray-900">
                    {{ $t('consultantMatch.criteria') }}
                </p>
                <p v-if="state.prefilledFrom.length" class="-mt-2 mb-4 text-xs text-gray-500">
                    {{ $t('consultantMatch.prefilled', { fields: state.prefilledFrom.join(', ') }) }}
                </p>

                <div class="space-y-3.5">
                    <div v-for="type in SKILL_TYPES" :key="type">
                        <div class="flex items-center justify-between gap-2">
                            <FormLabel :for="`crit-${type}`"
                            :label="skillTypeTitle(type)" />
                            <RequiredToggle criterion="skill_uuids" :required="state.form.required" @toggle="toggleRequired" />
                        </div>
                        <FormSelectMultiple :id="`crit-${type}`" :modelValue="selectedSkills(type)"
                            :options="skillOptions(type)"
                            @update:modelValue="(value: any) => setSkills(type, value)" />
                    </div>

                    <!-- One language filter: met when the consultant speaks any
                         of the chosen languages. The other filters combine with AND. -->
                    <div>
                        <div class="flex items-center justify-between gap-2">
                            <FormLabel for="crit-languages"
                            :label="$t('consultantMatch.form.languagesAndDialects')" />
                            <RequiredToggle criterion="spoken_language_uuids" :required="state.form.required" @toggle="toggleRequired" />
                        </div>
                        <FormSelectMultiple id="crit-languages" v-model="state.form.spoken_language_uuids"
                            :options="languageOptions" />
                        <p class="mt-1 text-[11px] text-slate-400">{{ $t('consultantMatch.form.languagesHint') }}</p>
                    </div>

                    <div>
                        <div class="flex items-center justify-between gap-2">
                            <FormLabel for="crit-municipality"
                            :label="$t('consultantProfile.form.municipality')" />
                            <RequiredToggle criterion="municipality_uuid" :required="state.form.required" @toggle="toggleRequired" />
                        </div>
                        <FormSelect id="crit-municipality" v-model="state.form.municipality_uuid"
                            :options="municipalityOptions" />
                    </div>

                    <div>
                        <div class="flex items-center justify-between gap-2">
                            <FormLabel for="crit-region" :label="$t('consultantProfile.form.region')" />
                            <RequiredToggle criterion="region_uuid" :required="state.form.required" @toggle="toggleRequired" />
                        </div>
                        <FormSelect id="crit-region" v-model="state.form.region_uuid"
                            :options="regionOptions" />
                    </div>

                    <div>
                        <div class="flex items-center justify-between gap-2">
                            <FormLabel for="crit-status" :label="$t('consultantProfile.form.status')" />
                            <RequiredToggle criterion="consultant_status" :required="state.form.required" @toggle="toggleRequired" />
                        </div>
                        <FormSelectMultiple id="crit-status" v-model="state.form.consultant_status"
                            :options="statusOptions" />
                    </div>

                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <FormLabel for="crit-km" :label="$t('consultantMatch.form.travelsUpToKm')" />
                            <FormTextField id="crit-km" name="crit-km" v-model="state.form.min_travel_km"
                                placeholder="0" />
                        </div>
                        <div>
                            <FormLabel for="crit-hours" :label="$t('consultantMatch.form.minAvailableHours')" />
                            <FormTextField id="crit-hours" name="crit-hours"
                                v-model="state.form.min_weekly_hours" placeholder="0" />
                        </div>
                    </div>

                    <!-- Wished hours a week less what she is already given on indsatser. -->
                    <div>
                        <div class="flex items-center justify-between gap-2">
                            <FormLabel for="crit-free-hours" :label="$t('consultantMatch.form.minFreeWeeklyHours')" />
                            <RequiredToggle criterion="min_free_weekly_hours" :required="state.form.required" @toggle="toggleRequired" />
                        </div>
                        <FormTextField id="crit-free-hours" name="crit-free-hours"
                            v-model="state.form.min_free_weekly_hours" placeholder="0" />
                    </div>

                    <div>
                        <div class="flex items-center justify-between gap-2">
                            <FormLabel for="crit-step" :label="$t('consultantMatch.form.minStep')" />
                            <RequiredToggle criterion="min_step_assessment" :required="state.form.required" @toggle="toggleRequired" />
                        </div>
                        <div class="flex flex-wrap gap-1.5">
                            <button v-for="step in stepAssessmentMax" :key="step" type="button"
                                class="size-9 rounded-lg border text-[13px] font-bold transition-colors"
                                :class="Number(state.form.min_step_assessment) === step
                                    ? 'border-secondary bg-secondary text-white'
                                    : 'border-surface-200 bg-white text-slate-500 hover:bg-surface-50'"
                                @click="state.form.min_step_assessment = Number(state.form.min_step_assessment) === step ? null : step">
                                {{ step }}
                            </button>
                        </div>
                    </div>

                    <!-- Where the case takes place comes from the inquiry itself;
                         distances are measured from there. -->
                    <div v-if="inquiryUuid" class="rounded-lg border border-surface-200 bg-surface-50 px-3 py-2.5">
                        <p class="text-xs font-bold text-slate-500">{{ $t('inquiryMatchNeeds.location') }}</p>
                        <p class="mt-0.5 text-[13px] text-slate-700">
                            {{ inquiryLocation || $t('consultantMatch.location.none') }}
                        </p>
                        <p v-if="inquiryLocation" class="mt-0.5 text-[11px] text-slate-400">{{ locationStatus }}</p>
                        <div v-if="state.inquiry?.location_geocoded"
                            class="mt-2 flex w-fit cursor-pointer items-center gap-2"
                            @click="state.form.within_travel_range_only = !state.form.within_travel_range_only">
                            <FormCheckbox :value="state.form.within_travel_range_only" />
                            <span class="text-sm">{{ $t('consultantMatch.form.withinTravelRangeOnly') }}</span>
                        </div>
                    </div>
                    <!-- Without an inquiry a place can be given to measure distances
                         from: an address, place name or postal code (AW-2026-11749). -->
                    <div v-else class="rounded-lg border border-surface-200 bg-surface-50 px-3 py-2.5">
                        <FormLabel for="crit-location" :label="$t('consultantMatch.form.distanceFrom')" />
                        <FormTextField id="crit-location" name="crit-location" v-model="state.form.location"
                            :placeholder="$t('consultantMatch.form.distanceFromPlaceholder')" />
                        <p class="mt-1 text-[11px] text-slate-400">
                            {{ state.locationMeta && !state.locationMeta.geocoded
                                ? $t(state.locationMeta.enabled === false ? 'inquiryMatchNeeds.unavailable'
                                    : state.locationMeta.unavailable ? 'inquiryMatchNeeds.lookupFailed' : 'consultantMatch.form.distanceFromNotFound')
                                : $t('consultantMatch.form.distanceFromHint') }}
                        </p>
                        <div v-if="state.locationGeocoded"
                            class="mt-2 flex w-fit cursor-pointer items-center gap-2"
                            @click="state.form.within_travel_range_only = !state.form.within_travel_range_only">
                            <FormCheckbox :value="state.form.within_travel_range_only" />
                            <span class="text-sm">{{ $t('consultantMatch.form.withinTravelRangeOnly') }}</span>
                        </div>
                    </div>

                    <div class="flex items-center justify-between gap-2">
                        <div class="flex w-fit cursor-pointer items-center gap-2"
                            @click="state.form.has_car = state.form.has_car ? null : true">
                            <FormCheckbox :value="!!state.form.has_car" />
                            <span class="text-sm">{{ $t('consultantMatch.form.needsCar') }}</span>
                        </div>
                        <RequiredToggle v-if="state.form.has_car" criterion="has_car" :required="state.form.required" @toggle="toggleRequired" />
                    </div>
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex w-fit cursor-pointer items-center gap-2"
                            @click="state.form.has_drivers_license = state.form.has_drivers_license ? null : true">
                            <FormCheckbox :value="!!state.form.has_drivers_license" />
                            <span class="text-sm">{{ $t('consultantMatch.form.needsDriversLicense') }}</span>
                        </div>
                        <RequiredToggle v-if="state.form.has_drivers_license" criterion="has_drivers_license" :required="state.form.required" @toggle="toggleRequired" />
                    </div>
                    <!-- The values come from the consultants' own profiles (free text),
                         so the list fills after the first search. -->
                    <div v-if="state.drivingValues.length" class="space-y-1">
                        <FormLabel for="crit-driving" :label="$t('consultantMatch.form.drivingWillingness')" />
                        <FormSelectMultiple id="crit-driving" v-model="state.form.driving_willingness"
                            :options="state.drivingValues.map((value: string) => ({ value, label: value }))" />
                    </div>
                </div>

                <div class="mt-4 flex items-center justify-between gap-2">
                    <FormButton type="button" buttonStyle="cancel" @click="reset">
                        {{ $t('consultantMatch.clear') }}
                    </FormButton>
                    <FormButton type="button" buttonStyle="primary" :disabled="state.isSearching"
                        @click="search">
                        <Icon name="ph:magnifying-glass" class="size-4" />
                        {{ state.isSearching ? $t('consultantMatch.searching') : $t('consultantMatch.search') }}
                    </FormButton>
                </div>
            </div>

            <!-- Who fits, and how well -->
            <div class="space-y-3 lg:col-span-2">
                <!-- Finds a consultant by name among everyone the match returns,
                     whatever the criteria say about them. -->
                <div class="relative">
                    <Icon name="ph:magnifying-glass"
                        class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <input id="match-name" v-model="state.nameQuery" type="search"
                        :placeholder="$t('consultantMatch.nameSearch')" :aria-label="$t('consultantMatch.nameSearch')"
                        class="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-secondary focus:outline-none"
                        @focus="!state.hasSearched && !state.isSearching && search()" />
                </div>
                <div v-if="state.hasSearched" class="flex flex-wrap items-center justify-between gap-3">
                    <p class="text-xs text-slate-400">
                        <!-- With no criteria every consultant trivially meets them all,
                             which is no answer to give. -->
                        {{ state.criteriaAsked.length ? $t('consultantMatch.resultSummary', {
                            total: state.results.length,
                            full: fullCount,
                            criteria: state.criteriaAsked.length,
                        }) : $t('consultantMatch.resultSummaryNoCriteria', { total: state.results.length }) }}
                    </p>
                    <div v-if="state.locationGeocoded"
                        class="flex items-center gap-1 rounded-lg border border-surface-200 bg-white p-0.5">
                        <button v-for="option in ['match', 'distance']" :key="option" type="button"
                            class="rounded-md px-2.5 py-1 text-[12px] font-semibold transition-colors"
                            :class="state.form.sort === option ? 'bg-secondary text-white' : 'text-slate-500 hover:bg-surface-50'"
                            @click="setSort(option)">
                            {{ $t('consultantMatch.sort.' + option) }}
                        </button>
                    </div>
                    <FormButton v-if="inquiryUuid && state.picked.length" type="button" buttonStyle="primary"
                        :disabled="state.isInviting" @click="invite">
                        <Icon name="ph:paper-plane-tilt" class="size-4" />
                        {{ $t('consultantMatch.askSelected', { count: state.picked.length }) }}
                    </FormButton>
                    <!-- On the inquiry without a message: the coordinator phones them first. -->
                    <FormButton v-if="inquiryUuid && state.picked.length" type="button" buttonStyle="secondary"
                        :disabled="state.isInviting" @click="pickWithoutAsking">
                        <Icon name="ph:hand-pointing" class="size-4" />
                        {{ $t('consultantMatch.pickSelected', { count: state.picked.length }) }}
                    </FormButton>
                </div>

                <p v-if="state.hasSearched && !shownResults.length"
                    class="rounded-lg border border-gray-200 bg-white px-4 py-6 text-sm text-gray-400">
                    {{ $t('consultantMatch.noConsultants') }}
                </p>

                <div v-for="result in shownResults" :key="result.uuid"
                    class="rounded-lg border bg-white p-4"
                    :class="result.match === 'full' ? 'border-[#1f9d6b]/40' : 'border-gray-200'">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                        <div class="flex min-w-0 items-start gap-3">
                            <!-- Asking is a decision per consultant, so each
                                 one is picked rather than the whole result set. -->
                            <!-- Someone who must not be contacted is shown, never asked. -->
                            <div v-if="inquiryUuid && result.contact_status !== 'do_not_contact'" class="mt-0.5 shrink-0 cursor-pointer" @click="togglePick(result.uuid)">
                                <FormCheckbox :value="state.picked.includes(result.uuid)" />
                            </div>
                            <div class="min-w-0">
                            <div class="flex flex-wrap items-center gap-2">
                                <p class="text-sm font-semibold text-gray-900">
                                    {{ (result.firstname || '') + ' ' + (result.lastname || '') }}
                                </p>
                                <span class="rounded-full px-2.5 py-[3px] text-[11.5px] font-bold"
                                    :class="matchClass(result.match)">
                                    {{ $t('consultantMatch.matches.' + result.match, {
                                        met: result.met.length,
                                        asked: state.criteriaAsked.length,
                                    }) }}
                                </span>
                                <span v-if="!result.is_ready"
                                    class="rounded-full bg-[#fbe9e5] px-2.5 py-[3px] text-[11.5px] font-bold text-[#c0442c]">
                                    {{ $t('consultantMatch.notReady') }}
                                </span>
                                <!-- Archived consultants are matched too ("Inaktiv - kan kontaktes");
                                     this says they have to be reactivated and given a licence
                                     before the case. Whoever must not be contacted only
                                     comes back when the company switched that on; then
                                     they carry this badge and are never asked. -->
                                <span v-if="result.contact_status === 'do_not_contact'"
                                    class="rounded-full bg-red-50 px-2.5 py-[3px] text-[11.5px] font-bold text-red-700">
                                    {{ $t('consultantProfile.contact.doNotContact') }}
                                </span>
                                <span v-if="result.is_archived" :title="$t('consultantMatch.archivedHint')"
                                    class="rounded-full bg-surface-100 px-2.5 py-[3px] text-[11.5px] font-bold text-slate-600">
                                    {{ $t('consultantMatch.archived') }}
                                </span>
                                <span v-if="result.active_cases"
                                    class="rounded-full bg-[#eef6fb] px-2.5 py-[3px] text-[11.5px] font-bold text-secondary">
                                    {{ $t('consultantMatch.activeCases', { count: result.active_cases }, result.active_cases) }}
                                </span>
                                <!-- Pay, for the margin on the case: only sent to those who read HR data. -->
                                <span v-if="result.profile?.hourly_rate !== null && result.profile?.hourly_rate !== undefined"
                                    class="rounded-full bg-surface-100 px-2.5 py-[3px] text-[11.5px] font-bold tabular-nums text-slate-600">
                                    {{ $t('consultantMatch.hourlyRate', { amount: money(result.profile.hourly_rate) }) }}
                                </span>
                                <span v-if="result.capacity?.free_weekly_hours !== null && result.capacity?.free_weekly_hours !== undefined"
                                    :title="$t('consultantMatch.freeCapacityHint', {
                                        allocated: hours(result.capacity.allocated_weekly_hours),
                                        desired: hours(result.capacity.desired_weekly_hours),
                                    })"
                                    class="rounded-full px-2.5 py-[3px] text-[11.5px] font-bold tabular-nums"
                                    :class="result.capacity.free_weekly_hours > 0 ? 'bg-[#e6f6ee] text-[#177a53]' : 'bg-surface-100 text-slate-600'">
                                    {{ $t('consultantMatch.freeCapacity', { hours: hours(result.capacity.free_weekly_hours) }) }}
                                </span>
                                <!-- Distance from the case to their home; approximate
                                     when their home is only known by postal code. -->
                                <span v-if="state.locationGeocoded"
                                    class="inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11.5px] font-bold"
                                    :class="distanceClass(result)">
                                    <Icon name="ph:map-pin" class="size-3" />
                                    {{ distanceText(result) }}
                                </span>
                                <!-- Already asked ("Spørg") or picked without a message
                                     ("Vælg") on this inquiry, what they answered, and
                                     whether they were chosen for the case. -->
                                <template v-if="invitationFor(result.uuid)">
                                    <span :title="invitationTitle(invitationFor(result.uuid))"
                                        class="inline-flex items-center gap-1 rounded-full bg-[#eef6fb] px-2.5 py-[3px] text-[11.5px] font-bold text-secondary">
                                        <Icon :name="wasPicked(invitationFor(result.uuid)) ? 'ph:hand-pointing' : 'ph:paper-plane-tilt'" class="size-3" />
                                        {{ $t('consultantMatch.invitation.' + (wasPicked(invitationFor(result.uuid)) ? 'picked' : 'asked')) }}
                                    </span>
                                    <span class="rounded-full px-2.5 py-[3px] text-[11.5px] font-bold"
                                        :class="answerClass(invitationFor(result.uuid).status)">
                                        {{ $t('consultantMatch.invitation.answers.' + answerKey(invitationFor(result.uuid).status)) }}
                                    </span>
                                    <span v-if="invitationFor(result.uuid).is_selected"
                                        class="inline-flex items-center gap-1 rounded-full bg-[#1f9d6b] px-2.5 py-[3px] text-[11.5px] font-bold text-white">
                                        <Icon name="ph:check-circle" class="size-3" />
                                        {{ $t('consultantMatch.invitation.selected') }}
                                    </span>
                                </template>
                            </div>
                                <p class="mt-1 text-xs text-slate-500">{{ profileLine(result) }}</p>
                                <!-- Konsulentprofiltekst, so her profile need not be opened. -->
                                <p v-if="result.profile?.profile_text"
                                    class="mt-1.5 line-clamp-3 whitespace-pre-line text-[12.5px] text-slate-600"
                                    :title="result.profile.profile_text">
                                    {{ result.profile.profile_text }}
                                </p>
                                <!-- The team's comment, e.g. how long a holiday lasts. -->
                                <p v-if="result.profile?.comment"
                                    class="mt-1.5 flex items-start gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-[12.5px] text-amber-900"
                                    :title="result.profile.comment">
                                    <Icon name="ph:chat-text" class="mt-0.5 size-3.5 shrink-0" />
                                    <span class="line-clamp-3 whitespace-pre-line">{{ result.profile.comment }}</span>
                                </p>
                                <!-- Still working (on active indsatser) but archived by the
                                     migration without a login: says what to do. -->
                                <p v-if="result.is_archived && result.active_cases" class="mt-1 text-xs font-semibold text-[#8a6208]">
                                    {{ $t('consultantMatch.archivedOnCases', { count: result.active_cases }) }}
                                </p>
                            </div>
                        </div>
                        <div class="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1">
                            <!-- A new tab, so the result list and its criteria stay as they are. -->
                            <NuxtLink :to="`/employees/${result.uuid}/consultant-profile`" target="_blank"
                                rel="noopener" class="text-[13px] font-semibold text-secondary hover:underline">
                                {{ $t('consultantMatch.openProfile') }}
                            </NuxtLink>
                            <!-- Opened for a recruitment case: the answer is one
                                 consultant, chosen here. -->
                            <FormButton v-if="pickMode" type="button" buttonStyle="primary" @click="emit('pick', result)">
                                {{ $t('recruitment.chooseConsultant') }}
                            </FormButton>
                            <NuxtLink :to="`/consultant-calendar?consultant=${result.uuid}`"
                                class="text-[13px] font-semibold text-primary hover:underline">
                                {{ $t('consultantCalendar.seeCalendar') }}
                            </NuxtLink>
                        </div>
                    </div>

                    <!-- What they do not meet is the reason they are not a
                         full match, so it is stated rather than implied. -->
                    <div v-if="result.unmet.length" class="mt-3 flex flex-wrap gap-1.5">
                        <span v-for="key in result.unmet" :key="key"
                            class="rounded-full bg-surface-100 px-2.5 py-[3px] text-[11.5px] font-semibold text-slate-500">
                            {{ $t('consultantMatch.criteriaNames.' + key) }}
                        </span>
                    </div>

                    <!-- The latest child protection certificate and when it runs out. -->
                    <p v-if="result.child_certificate" class="mt-2 text-[12.5px] text-slate-600">
                        {{ $t('consultantMatch.childCertificate', {
                            issued: formatDay(result.child_certificate.issued_at),
                            expires: formatDay(result.child_certificate.expires_at),
                        }) }}
                    </p>
                    <ul v-if="result.readiness.length" class="mt-3 space-y-1 border-t border-surface-100 pt-3">
                        <li v-for="(finding, index) in result.readiness" :key="index"
                            class="flex items-start gap-2 text-[12.5px]"
                            :class="finding.blocking ? 'text-[#c0442c]' : 'text-[#8a6208]'">
                            <span class="mt-1.5 size-1.5 shrink-0 rounded-full"
                                :class="finding.blocking ? 'bg-[#c0442c]' : 'bg-[#c98a12]'" />
                            <span>{{ findingText(finding) }}</span>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
/**
 * Finds consultants by name, skills, languages, place, status, car and
 * driving licence. Run for an inquiry it starts from what the inquiry
 * records, measures distances from where the case takes place and can ask
 * the chosen consultants; without one it is the general consultant search.
 */
import { citizenInquiryService } from '@/components/api/user/CitizenInquiryService'
import RequiredToggle from '@/components/modules/user/consultant/RequiredToggle.vue'
import { consultantSkillService } from '@/components/api/user/ConsultantSkillService'
import { inquiryFieldService } from '@/components/api/user/InquiryFieldService'
import { inquiryConsultantInvitationService } from '@/components/api/user/InquiryConsultantInvitationService'
import { municipalityService } from '@/components/api/user/MunicipalityService'
import { regionService } from '@/components/api/user/RegionService'
import { spokenLanguageService } from '@/components/api/user/SpokenLanguageService'
import { useAlert } from '@/composables/alert'
import { saveAs } from 'file-saver'
import { formatWeekHours } from '@/composables/citizenWeeklyHours'
import { useSpokenLanguages } from '@/composables/useSpokenLanguages'
import { useI18n } from 'vue-i18n'
import { useTerminology } from '@/composables/useTerminology'
import { useUserStore } from '@/store/user'
import { notifiedChannels } from '@/utils/consultantNotifiedVia'
import type { Error } from '@/types'

const props = defineProps({
    inquiryUuid: {
        type: String,
        default: null,
    },
    // For a recruitment case: each result gets a "Choose consultant" action
    // that emits the consultant instead of inviting.
    pickMode: {
        type: Boolean,
        default: false,
    },
})
const emit = defineEmits<{ pick: [consultant: any] }>()
const { t, locale } = useI18n()
const { skillTypeTitle } = useTerminology()
const { toOptions } = useSpokenLanguages()
const { successAlert, errorAlert } = useAlert()
const userStore = useUserStore() as any

// Same reasoning as the consultant profile page: a company's step scale
// isn't always 5.
const stepAssessmentMax = computed(() => {
    const max = Number(userStore.getUser?.company?.onboarding_preferences?.consultant_step_count)
    return Number.isInteger(max) && max >= 1 && max <= 10 ? max : 5
})

const SKILL_TYPES = ['competence', 'course', 'topic']

const inquiryUuid = props.inquiryUuid

function emptyForm() {
    return {
        skill_uuids: [] as string[],
        spoken_language_uuids: [] as string[],
        municipality_uuid: null as string | null,
        region_uuid: null as string | null,
        has_car: null as boolean | null,
        has_drivers_license: null as boolean | null,
        driving_willingness: [] as string[],
        min_travel_km: '',
        consultant_status: [] as string[],
        min_step_assessment: null as number | null,
        min_weekly_hours: '',
        min_free_weekly_hours: '',
        within_travel_range_only: false,
        // Where distances run from when the search is not for an inquiry.
        location: '',
        sort: 'match' as 'match' | 'distance',
        // Criteria marked "must be met": a consultant missing one is left out.
        required: [] as string[],
    }
}

function toggleRequired(criterion: string) {
    const required = state.form.required
    state.form.required = required.includes(criterion)
        ? required.filter((key: string) => key !== criterion)
        : [...required, criterion]
}

// The inquiry's own languages (primary and secondary), as the starting point
// of a search. Either one is enough for a consultant to match.
function prefillLanguagesFromInquiry() {
    const uuids = [
        state.inquiry?.primary_spoken_language?.uuid,
        state.inquiry?.secondary_spoken_language?.uuid,
    ].filter((uuid): uuid is string => typeof uuid === 'string' && uuid !== '')
    state.form.spoken_language_uuids = [...new Set([...state.form.spoken_language_uuids, ...uuids])]
}

const state = reactive({
    error: {} as Error,
    catalogue: [] as any[],
    criteriaAsked: [] as string[],
    hasSearched: false,
    isSearching: false,
    isExporting: false,
    languages: [] as any[],
    municipalities: [] as any[],
    regions: [] as any[],
    results: [] as any[],
    nameQuery: '',
    picked: [] as string[],
    // Everyone already asked or picked on this inquiry, by consultant uuid.
    invitations: {} as Record<string, any>,
    drivingValues: [] as string[],
    isInviting: false,
    inquiry: null as any,
    locationGeocoded: false,
    locationMeta: null as any,
    form: emptyForm(),
    prefilledFrom: [] as string[],
})

const inquiryLocation = computed(() =>
    [state.inquiry?.location_address, state.inquiry?.location_postal_code].filter(Boolean).join(', ')
)

const locationStatus = computed(() => {
    if (state.inquiry?.location_geocoded) {
        return t('inquiryMatchNeeds.geocoded.' + (state.inquiry.location_geocode_source || 'address'))
    }

    if (state.inquiry?.location_geocoded_at) return t('inquiryMatchNeeds.notFound')

    // The search tried to place it and the map service refused (AW-2026-11749).
    if (state.locationMeta?.unavailable) return t('inquiryMatchNeeds.lookupFailed')

    // Nothing will ever place it without a geocoding token; say so rather than
    // promising a point that never comes.
    return state.inquiry?.location_geocoding_enabled === false ? t('inquiryMatchNeeds.unavailable') : t('inquiryMatchNeeds.pending')
})

function distanceText(result: any) {
    if (result.distance_km === null || result.distance_km === undefined) {
        return t('consultantMatch.distance.unknown')
    }

    const km = Number(result.distance_km).toLocaleString('da-DK', { maximumFractionDigits: 1 })

    return result.distance_basis === 'postal_code'
        ? t('consultantMatch.distance.approx', { km })
        : t('consultantMatch.distance.km', { km })
}

function distanceClass(result: any) {
    if (result.distance_km === null || result.distance_km === undefined) return 'bg-surface-100 text-slate-500'

    return result.unmet.includes('within_travel_range')
        ? 'bg-[#fdf3df] text-[#8a6208]'
        : 'bg-[#eef6fb] text-secondary'
}

function money(value: number | string) {
    return Number(value).toLocaleString('da-DK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function setSort(sort: 'match' | 'distance') {
    if (state.form.sort === sort) return
    state.form.sort = sort
    if (state.hasSearched) search()
}

const fullCount = computed(() => state.results.filter((r: any) => r.match === 'full').length)

// Every word typed must be found in the first or last name, so "anna jen" finds Anna Jensen.
const shownResults = computed(() => {
    const words = state.nameQuery.toLocaleLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return state.results

    return state.results.filter((r: any) => {
        const name = `${r.firstname ?? ''} ${r.lastname ?? ''}`.toLocaleLowerCase()
        return words.every((word) => name.includes(word))
    })
})

const municipalityOptions = computed(() =>
    state.municipalities.map((m: any) => ({ value: m.uuid, label: m.name }))
)
const regionOptions = computed(() => state.regions.map((r: any) => ({ value: r.uuid, label: r.name })))
const languageOptions = computed(() => toOptions(state.languages))
const statusOptions = computed(() =>
    ['available', 'partially_available', 'on_vacation', 'unavailable', 'inactive']
        .map((value) => ({ value, label: t('consultantProfile.statuses.' + value) }))
)

onMounted(() => {
    fetchLookups()
    if (inquiryUuid) {
        fetchInquiry()
        fetchInvitations()
    }
})

async function fetchInvitations() {
    try {
        setInvitations((await inquiryConsultantInvitationService.getForInquiry(inquiryUuid))?.data)
    } catch {
        // Without them the match still works; the list just carries no markers.
    }
}

function setInvitations(list: any) {
    if (!Array.isArray(list)) return
    const byConsultant: Record<string, any> = {}
    for (const invitation of list) {
        const uuid = invitation?.consultant?.uuid
        if (uuid) byConsultant[uuid] = invitation
    }
    state.invitations = byConsultant
}

function invitationFor(uuid: string) {
    return state.invitations[uuid] ?? null
}

// "Vælg" records the invitation without telling anyone; "Spørg" sends it.
function wasPicked(invitation: any) {
    return invitation?.notified_via?.skipped === true
}

function answerKey(status: string) {
    if (status === 'interested') return 'accepted'
    if (status === 'declined') return 'declined'

    return 'awaiting'
}

function answerClass(status: string) {
    if (status === 'interested') return 'bg-[#e6f6ee] text-[#177a53]'
    if (status === 'declined') return 'bg-[#fbe9e5] text-[#c0442c]'

    return 'bg-surface-100 text-slate-600'
}

function invitationTitle(invitation: any) {
    const by = [invitation?.invited_by?.firstname, invitation?.invited_by?.lastname].filter(Boolean).join(' ')
    const date = invitation?.created_at ? formatDay(String(invitation.created_at).slice(0, 10)) : ''

    return t('consultantMatch.invitation.when', { date, name: by || t('inquiryInvitations.unknownConsultant') })
}

async function fetchInquiry() {
    try {
        const response = await citizenInquiryService.getSelectedInquiry(inquiryUuid)
        state.inquiry = response?.data ?? null
        prefillLanguagesFromInquiry()
    } catch (error: any) {
        state.error = error
    }
}

function skillOptions(type: string) {
    return state.catalogue
        .filter((skill: any) => skill.type === type && skill.is_active)
        .map((skill: any) => ({ value: skill.uuid, label: skill.name }))
}

function selectedSkills(type: string) {
    return state.form.skill_uuids.filter(
        (uuid) => state.catalogue.find((skill: any) => skill.uuid === uuid)?.type === type
    )
}

function setSkills(type: string, uuids: string[]) {
    // Replace this type's selection and leave the others alone, so picking a
    // course cannot clear the competences.
    const others = state.form.skill_uuids.filter(
        (uuid) => state.catalogue.find((skill: any) => skill.uuid === uuid)?.type !== type
    )
    state.form.skill_uuids = [...others, ...(uuids ?? [])]
}

// 2026-02-10 -> 10.02.2026
function formatDay(date: string | null) {
    if (!date) return '-'
    const [y, m, d] = date.split('-')
    return `${d}.${m}.${y}`
}

function togglePick(uuid: string) {
    state.picked = state.picked.includes(uuid)
        ? state.picked.filter((picked) => picked !== uuid)
        : [...state.picked, uuid]
}

async function pickWithoutAsking() {
    state.isInviting = true
    try {
        const response = await inquiryConsultantInvitationService.invite(inquiryUuid, state.picked, false)
        state.picked = []
        setInvitations(response?.data)
        successAlert(`${t('alert.success')}!`, response?.message ?? t('consultantMatch.picked'))
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('consultantMatch.askFailed'))
    }
    state.isInviting = false
}

async function invite() {
    state.isInviting = true
    try {
        const response = await inquiryConsultantInvitationService.invite(inquiryUuid, state.picked)
        state.picked = []
        setInvitations(response?.data)
        successAlert(`${t('alert.success')}!`, inviteMessage(response))
    } catch (error: any) {
        errorAlert(t('alert.warning'), error?.message ?? t('consultantMatch.askFailed'))
    }
    state.isInviting = false
}

// Says per consultant how they were told (mail, app, SMS) or that nobody
// reached them. An older backend sends only `notified`, and then the message is
// the count of inactive consultants, as before.
function inviteMessage(response: any) {
    const message = response?.message ?? t('consultantMatch.asked')
    const invitees = response?.invitees ?? []

    if (invitees.length && invitees.every((invitee: any) => 'sms' in invitee)) {
        const lines = invitees.map((invitee: any) => {
            const result = state.results.find((r: any) => r.uuid === invitee.consultant_uuid)
            const name = result
                ? `${result.firstname ?? ''} ${result.lastname ?? ''}`.trim()
                : t('inquiryInvitations.unknownConsultant')
            const channels = notifiedChannels(invitee)

            return channels.length
                ? t('consultantMatch.toldVia', { name, channels: channels.map((c) => t('inquiryInvitations.channels.' + c)).join(', ') })
                : t('consultantMatch.notReached', { name })
        })

        return [message, ...lines].join(' ')
    }

    const notNotified = invitees.filter((invitee: any) => invitee.notified === false).length

    return notNotified
        ? `${message} ${t('consultantMatch.notNotified', { count: notNotified }, notNotified)}`
        : message
}

function matchClass(match: string) {
    if (match === 'full') return 'bg-[#e6f6ee] text-[#177a53]'
    if (match === 'partial') return 'bg-[#fdf3df] text-[#8a6208]'

    return 'bg-surface-100 text-slate-500'
}

function hours(value: number) {
    return formatWeekHours(value, locale.value)
}

function profileLine(result: any) {
    const p = result.profile ?? {}

    return [
        p.municipality_name,
        p.consultant_status ? t('consultantProfile.statuses.' + p.consultant_status) : '',
        // Why they are inactive, e.g. absent.
        p.status_reason ? t('consultantProfile.contact.reasons.' + p.status_reason) : '',
        p.has_car ? t('consultantProfile.form.hasCar') : '',
        p.max_travel_km ? `${p.max_travel_km} km` : '',
        p.has_drivers_license ? t('consultantProfile.form.hasDriversLicense') : '',
        p.driving_willingness ? `${t('consultantProfile.form.drivingWillingness')}: ${p.driving_willingness}` : '',
        p.desired_weekly_hours ? `${p.desired_weekly_hours} t/uge` : '',
        p.step_assessment ? `${t('consultantProfile.form.stepAssessment')} ${p.step_assessment}` : '',
    ].filter(Boolean).join(' · ')
}

function findingText(finding: any) {
    if (finding.code === 'skill_expired') {
        return t('consultantProfile.findings.skill_expired', { skill: finding.skill, date: finding.expires_at })
    }

    if (finding.document_type) {
        return t('consultantProfile.findings.' + finding.code, {
            document: t('consultantProfile.documentTypes.' + finding.document_type),
            date: finding.expires_at ?? '',
        })
    }

    return t('consultantProfile.findings.' + finding.code)
}

async function fetchLookups() {
    try {
        const [catalogue, municipalities, regions, languages] = await Promise.all([
            consultantSkillService.getSkills(),
            municipalityService.getAllMunicipalities(),
            regionService.getAllRegions(),
            spokenLanguageService.getSpokenLanguages(),
        ])
        state.catalogue = catalogue?.data ?? []
        state.municipalities = municipalities?.data ?? []
        state.regions = regions?.data ?? []
        state.languages = languages?.data ?? []
    } catch (error: any) {
        state.error = error
    }

    if (inquiryUuid) await prefillFromInquiry()
}

/**
 * Starts the criteria from what the henvendelse already records - its
 * languages, kommune, region and skills - so a coordinator does not type in
 * again what the intake asked for. Only a starting point: every criterion can
 * still be changed or cleared before searching.
 */
async function prefillFromInquiry() {
    let fields: any[] = []
    try {
        fields = (await inquiryFieldService.getFields(inquiryUuid))?.data ?? []
    } catch {
        // No fields to read is no reason to stop the match; it starts empty.
        return
    }

    const asList = (answer: any): string[] =>
        (Array.isArray(answer) ? answer : [answer]).filter((uuid) => typeof uuid === 'string' && uuid)
    const activeSkills = new Set(state.catalogue.filter((skill: any) => skill.is_active).map((skill: any) => skill.uuid))
    const used: string[] = []

    for (const field of fields) {
        if (field.type !== 'lookup' || field.answer == null) continue

        const source = String(field.options?.source ?? '')
        const uuids = asList(field.answer)
        const before = JSON.stringify(state.form)

        if (source === 'spoken_languages') {
            state.form.spoken_language_uuids = [...new Set([...state.form.spoken_language_uuids, ...uuids])]
        } else if (source.startsWith('consultant_skills')) {
            // A skill since deactivated would be a criterion nobody can meet.
            const skills = uuids.filter((uuid) => activeSkills.has(uuid))
            state.form.skill_uuids = [...new Set([...state.form.skill_uuids, ...skills])]
        } else if (source === 'municipalities' && !state.form.municipality_uuid) {
            state.form.municipality_uuid = uuids[0] ?? null
        } else if (source === 'regions' && !state.form.region_uuid) {
            state.form.region_uuid = uuids[0] ?? null
        }

        if (JSON.stringify(state.form) !== before) used.push(field.label)
    }

    state.prefilledFrom = used
}

function reset() {
    state.form = emptyForm()
    state.prefilledFrom = []
    state.results = []
    state.criteriaAsked = []
    state.hasSearched = false
}

async function search() {
    state.isSearching = true
    state.error = {}
    try {
        // Only what was actually filled in is sent: an empty criterion must not
        // become a requirement nobody can meet.
        // The case being matched: its location is where distances run from.
        const payload: Record<string, any> = { sort: state.form.sort }
        if (inquiryUuid) payload.inquiry_uuid = inquiryUuid
        else if (state.form.location.trim()) payload.location = state.form.location.trim()
        if (state.form.within_travel_range_only) payload.within_travel_range_only = true
        if (state.form.skill_uuids.length) payload.skill_uuids = state.form.skill_uuids
        if (state.form.spoken_language_uuids.length) payload.spoken_language_uuids = state.form.spoken_language_uuids
        if (state.form.municipality_uuid) payload.municipality_uuid = state.form.municipality_uuid
        if (state.form.region_uuid) payload.region_uuid = state.form.region_uuid
        if (state.form.has_car !== null) payload.has_car = state.form.has_car
        if (state.form.has_drivers_license !== null) payload.has_drivers_license = state.form.has_drivers_license
        if (state.form.driving_willingness.length) payload.driving_willingness = state.form.driving_willingness
        if (state.form.min_travel_km !== '') payload.min_travel_km = Number(state.form.min_travel_km)
        if (state.form.consultant_status.length) payload.consultant_status = state.form.consultant_status
        if (state.form.min_step_assessment !== null) payload.min_step_assessment = state.form.min_step_assessment
        if (state.form.min_weekly_hours !== '') payload.min_weekly_hours = Number(state.form.min_weekly_hours)
        if (state.form.min_free_weekly_hours !== '') payload.min_free_weekly_hours = Number(String(state.form.min_free_weekly_hours).replace(',', '.'))
        // Only a must for a criterion that is asked; the backend ignores the rest too.
        const required = state.form.required.filter((key: string) => key in payload)
        if (required.length) payload.required = required

        const response = await consultantSkillService.match(payload)
        state.results = response?.data ?? []
        state.criteriaAsked = response?.meta?.criteria_asked ?? []
        state.drivingValues = response?.meta?.driving_willingness_values ?? state.drivingValues
        state.locationGeocoded = !!response?.meta?.location?.geocoded
        state.locationMeta = response?.meta?.location ?? null
        // The search places an inquiry that was never placed; show it as placed.
        if (state.inquiry && state.locationMeta?.geocoded && !state.inquiry.location_geocoded) {
            state.inquiry.location_geocoded = true
            state.inquiry.location_geocoded_at = new Date().toISOString()
            state.inquiry.location_geocode_source = state.locationMeta.source
        }
        state.hasSearched = true
        // A new result set makes an old selection meaningless.
        state.picked = []
    } catch (error: any) {
        state.error = error
    }
    state.isSearching = false
}

async function exportConsultants() {
    state.isExporting = true
    state.error = {}
    try {
        const file = await consultantSkillService.exportConsultants()
        if (file) saveAs(file, `${t('consultantMatch.exportFileName')}.xlsx`)
    } catch (error: any) {
        state.error = error
    }
    state.isExporting = false
}
</script>
