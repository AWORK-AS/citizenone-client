<template>
    <form @submit.prevent="submitForm()" class="mt-6 pb-16 max-w-4xl">
        <Alert type="danger" :text="state?.error?.message"
            v-if="state.error?.message && state.error.message.length > 0" />
        <Alert type="danger" :text="props?.error?.message"
            v-if="props.error?.message && props.error.message.length > 0" />

        <div class="space-y-5">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-xl">
                <div class="space-y-1">
                    <FormLabel for="name" :label="$t('roles.form.name')" />
                    <FormTextField id="name" name="name" :placeholder="$t('roles.form.name')"
                        :disabled="state.formRole?.is_name_editable === false" v-model="state.formRole.name"
                        :style="state.formRole?.predefined ? 'pointer-events: none; opacity: 0.6; cursor: not-allowed;' : ''" />
                    <FormError :error="v$?.formRole?.name?.$errors[0]?.$message.toString()" />
                    <FormError :error="props?.error?.errors?.name?.[0]" />
                </div>
                <div class="space-y-1">
                    <FormLabel for="level" :label="$t('roles.form.level')" />
                    <FormSelect id="level" name="level" :options="levelOptions" v-model="state.formRole.level"
                        :disabled="state.formRole?.predefined" />
                    <!-- The level is also the citizen visibility rule; spell the consequence out here,
                         because a custom leader role left at the default level behaves like staff. -->
                    <div class="flex items-start gap-1.5 pt-1 text-xs text-slate-500">
                        <Icon name="ph:eye" class="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span class="flex-1">{{ levelVisibilityText }}</span>
                        <Tooltip :text="$t('citizenVisibility.levelHelp')" position="left" wrap>
                            <button type="button"
                                class="flex size-5 shrink-0 items-center justify-center rounded-full text-primary hover:bg-primary/10"
                                :aria-label="$t('citizenVisibility.levelHelpLabel')">
                                <Icon name="ph:question" class="size-3.5" aria-hidden="true" />
                            </button>
                        </Tooltip>
                    </div>
                    <FormError :error="props?.error?.errors?.level?.[0]" />
                </div>
            </div>

            <!-- Internal journal notes are hidden from this role's people. An Admin's call:
                 the backend ignores it from anyone else. -->
            <div v-if="isAtLeast('Admin')" class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formRole.hide_internal_journals = !state.formRole.hide_internal_journals">
                    <FormCheckbox id="hide_internal_journals" :value="state.formRole.hide_internal_journals" />
                    {{ $t('roles.form.hideInternalJournals') }}
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.hideInternalJournalsHelp') }}</p>
            </div>

            <!-- Colleagues' HR details and employee documents. An Admin's call: the backend
                 ignores it from anyone else (App\Support\HrDataAccess). -->
            <div v-if="isAtLeast('Admin')" class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formRole.sees_hr_data = !state.formRole.sees_hr_data">
                    <FormCheckbox id="sees_hr_data" :value="state.formRole.sees_hr_data" />
                    {{ $t('roles.form.seesHrData') }}
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.seesHrDataHelp') }}</p>
                <!-- Whose HR data: every colleague's, or only that of holders of chosen roles
                     (roles.hr_data_for). -->
                <div v-if="state.formRole.sees_hr_data" class="ml-7 space-y-2 pt-1">
                    <label class="flex w-fit items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input type="radio" value="all" v-model="state.formRole.hr_data_scope"
                            class="size-4 border-slate-300 text-primary focus:ring-primary" />
                        {{ $t('roles.form.hrDataForAll') }}
                    </label>
                    <label class="flex w-fit items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input type="radio" value="roles" v-model="state.formRole.hr_data_scope"
                            class="size-4 border-slate-300 text-primary focus:ring-primary" />
                        {{ $t('roles.form.hrDataForRoles') }}
                    </label>
                    <div v-if="state.formRole.hr_data_scope === 'roles'"
                        class="rounded-xl border border-slate-200 p-4">
                        <div class="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1.5">
                            <label v-for="role in reminderRoleOptions" :key="role.value"
                                class="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer rounded-md px-1.5 py-1 hover:bg-slate-50">
                                <input type="checkbox"
                                    class="size-4 rounded border-slate-300 text-primary focus:ring-primary"
                                    :value="role.value" v-model="state.formRole.hr_data_role_ids" />
                                {{ role.label }}
                            </label>
                        </div>
                    </div>
                    <FormError v-if="state.hrDataRolesMissing"
                        :error="$t('roles.form.certificateRemindersRolesPlaceholder')" />
                    <FormError :error="hrDataForError" />
                </div>
            </div>

            <!-- Certificate and CV reminders: whose this role's people receive, for every
                 employee or for holders of chosen roles. An Admin's call: the backend ignores
                 it from anyone else (App\Support\CertificateReminderRecipients). -->
            <div v-if="isAtLeast('Admin')" class="space-y-2">
                <div class="space-y-1">
                    <div class="w-fit flex items-center cursor-pointer"
                        @click="state.formRole.receives_certificate_reminders = !state.formRole.receives_certificate_reminders">
                        <FormCheckbox id="receives_certificate_reminders"
                            :value="state.formRole.receives_certificate_reminders" />
                        {{ $t('roles.form.certificateReminders') }}
                    </div>
                    <p class="text-xs text-slate-500">{{ $t('roles.form.certificateRemindersHelp') }}</p>
                </div>
                <div v-if="state.formRole.receives_certificate_reminders" class="ml-7 space-y-2">
                    <label class="flex w-fit items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input type="radio" value="all" v-model="state.formRole.certificate_reminder_scope"
                            class="size-4 border-slate-300 text-primary focus:ring-primary" />
                        {{ $t('roles.form.certificateRemindersForAll') }}
                    </label>
                    <label class="flex w-fit items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input type="radio" value="roles" v-model="state.formRole.certificate_reminder_scope"
                            class="size-4 border-slate-300 text-primary focus:ring-primary" />
                        {{ $t('roles.form.certificateRemindersForRoles') }}
                    </label>
                    <div v-if="state.formRole.certificate_reminder_scope === 'roles'"
                        class="rounded-xl border border-slate-200 p-4">
                        <div class="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1.5">
                            <label v-for="role in reminderRoleOptions" :key="role.value"
                                class="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer rounded-md px-1.5 py-1 hover:bg-slate-50">
                                <input type="checkbox"
                                    class="size-4 rounded border-slate-300 text-primary focus:ring-primary"
                                    :value="role.value" v-model="state.formRole.certificate_reminder_role_ids" />
                                {{ role.label }}
                            </label>
                        </div>
                    </div>
                    <FormError v-if="state.reminderRolesMissing"
                        :error="$t('roles.form.certificateRemindersRolesPlaceholder')" />
                    <FormError :error="props?.error?.errors?.certificate_reminder_for?.[0]" />
                </div>
            </div>

            <!-- The role's people are consultants, which decides what Employees → Attester →
                 Mangler asks them for (App\Support\RequiredEmployeeDocuments). Admin only. -->
            <div v-if="isAtLeast('Admin')" class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formRole.counts_as_consultant = !state.formRole.counts_as_consultant">
                    <FormCheckbox id="counts_as_consultant" :value="state.formRole.counts_as_consultant" />
                    {{ $t('roles.form.countsAsConsultant') }}
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.countsAsConsultantHelp') }}</p>
            </div>

            <!-- The role's people see only the citizens they are attached to under Contacts,
                 whatever their department or level (Citizen::scopeVisibleTo). Admin only. -->
            <div v-if="isAtLeast('Admin')" class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formRole.only_assigned_citizens = !state.formRole.only_assigned_citizens">
                    <FormCheckbox id="only_assigned_citizens" :value="state.formRole.only_assigned_citizens" />
                    {{ $t('roles.form.onlyAssignedCitizens') }}
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.onlyAssignedCitizensHelp') }}</p>
            </div>

            <!-- The role's people see only the bookings on an intervention they are on
                 (MyCalendar::scopeVisibleToViewer). Admin only. -->
            <div v-if="isAtLeast('Admin')" class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formRole.only_own_intervention_events = !state.formRole.only_own_intervention_events">
                    <FormCheckbox id="only_own_intervention_events"
                        :value="state.formRole.only_own_intervention_events" />
                    {{ $t('roles.form.onlyOwnInterventionEvents') }}
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.onlyOwnInterventionEventsHelp') }}</p>
            </div>

            <!-- "Kun egne indsatstimer": the role's people see, change and download only the care
                 hours they registered themselves (CitizenCareHour::seesOnlyOwn). Admin only. -->
            <div v-if="isAtLeast('Admin')" class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formRole.only_own_care_hours = !state.formRole.only_own_care_hours">
                    <FormCheckbox id="only_own_care_hours" :value="state.formRole.only_own_care_hours" />
                    {{ $t('roles.form.onlyOwnCareHours') }}
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.onlyOwnCareHoursHelp') }}</p>
            </div>

            <!-- "Ser kun egen kalender": only the calendar events the role's people own, created
                 or are invited to (MyCalendar::seesOnlyOwnCalendar). Admin only. AW-2026-11672. -->
            <div v-if="isAtLeast('Admin')" class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formRole.only_own_calendar = !state.formRole.only_own_calendar">
                    <FormCheckbox id="only_own_calendar" :value="state.formRole.only_own_calendar" />
                    {{ $t('roles.form.onlyOwnCalendar') }}
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.onlyOwnCalendarHelp') }}</p>
            </div>

            <!-- "Ser kun vagter hos egne borgere": in the duty schedule only own shifts and
                 colleagues' shifts on the role's own citizens (Schedule::seesOnlySharedCitizenShifts).
                 Admin only. AW-2026-11672. -->
            <div v-if="isAtLeast('Admin')" class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formRole.only_shared_citizen_shifts = !state.formRole.only_shared_citizen_shifts">
                    <FormCheckbox id="only_shared_citizen_shifts" :value="state.formRole.only_shared_citizen_shifts" />
                    {{ $t('roles.form.onlySharedCitizenShifts') }}
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.onlySharedCitizenShiftsHelp') }}</p>
            </div>

            <!-- Which overdue plans and goals the role's people are reminded of: the bell,
                 the daily reminder and the list (App\Support\PlanDeadlineScope). Admin only. -->
            <div v-if="isAtLeast('Admin')" class="space-y-2">
                <p class="text-sm font-medium text-slate-700">{{ $t('roles.form.planNotifications') }}</p>
                <div class="space-y-1.5">
                    <label v-for="option in planNotificationOptions" :key="option.value"
                        class="flex w-fit items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                        <input type="radio" :value="option.value" v-model="state.formRole.plan_notifications"
                            class="size-4 border-slate-300 text-primary focus:ring-primary" />
                        {{ option.label }}
                    </label>
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.planNotificationsHelp') }}</p>
            </div>

            <!-- "Kun se indsatstimer": the overview is read-only and the hourly rate and
                 contribution margin are kept (CitizenCareHour::isViewOnly). Admin only. -->
            <div v-if="isAtLeast('Admin')" class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formRole.care_hours_view_only = !state.formRole.care_hours_view_only">
                    <FormCheckbox id="care_hours_view_only" :value="state.formRole.care_hours_view_only" />
                    {{ $t('roles.form.careHoursViewOnly') }}
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.careHoursViewOnlyHelp') }}</p>
            </div>

            <!-- The note on a colleague, and "Løn og bank" on the HR tab, each by their own
                 setting (App\Support\HrDataAccess::seesNoteOf / seesPayBankOf). Admin only. -->
            <div v-if="isAtLeast('Admin')" class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formRole.sees_employee_note = !state.formRole.sees_employee_note">
                    <FormCheckbox id="sees_employee_note" :value="state.formRole.sees_employee_note" />
                    {{ $t('roles.form.seesEmployeeNote') }}
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.seesEmployeeNoteHelp') }}</p>
            </div>
            <div v-if="isAtLeast('Admin')" class="space-y-1">
                <div class="w-fit flex items-center cursor-pointer"
                    @click="state.formRole.sees_pay_bank = !state.formRole.sees_pay_bank">
                    <FormCheckbox id="sees_pay_bank" :value="state.formRole.sees_pay_bank" />
                    {{ $t('roles.form.seesPayBank') }}
                </div>
                <p class="text-xs text-slate-500">{{ $t('roles.form.seesPayBankHelp') }}</p>
            </div>

            <!-- Which contact titles the role's people see an address, phone number and email address
                 on. Each works on its own; off is no limit (App\Support\ContactFieldAccess). Admin only. -->
            <div v-if="isAtLeast('Admin')" class="space-y-3" data-testid="contact-field-limits">
                <div v-for="field in contactFieldLimits" :key="field.key" class="space-y-1">
                    <div class="w-fit flex items-center cursor-pointer" :data-testid="`limit-${field.key}`"
                        @click="toggleContactLimit(field.key)">
                        <FormCheckbox :id="field.key" :value="state.formRole[field.key] !== null" />
                        {{ $t(field.label) }}
                    </div>
                    <div v-if="state.formRole[field.key] !== null" class="max-w-xl space-y-1 pl-6">
                        <FormSelectMultiple :id="`${field.key}_select`" :options="contactTitleOptions"
                            v-model="state.formRole[field.key]" />
                        <p class="text-xs text-slate-500">{{ $t('roles.form.contactTitlesHelp') }}</p>
                    </div>
                    <FormError :error="props?.error?.errors?.[field.key]?.[0]" />
                </div>
            </div>

            <!-- Permissions: grouped by area so a role is built area-by-area instead of from one long flat list -->
            <div class="space-y-2">
                <div class="flex items-center justify-between flex-wrap gap-2">
                    <FormLabel for="permissions" :label="$t('roles.form.permissions')" />
                    <span class="text-xs text-slate-400">{{ state.formRole.permissions.length }} / {{
                        allPermissionUuids.length }}</span>
                </div>
                <div class="flex items-center justify-between flex-wrap gap-2">
                    <div class="relative max-w-xs flex-1 min-w-[12rem]">
                        <Icon name="ph:magnifying-glass"
                            class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                            aria-hidden="true" />
                        <input v-model="permSearch" type="text" :placeholder="$t('search') + '…'"
                            class="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-primary focus:outline-none" />
                    </div>
                    <div class="flex items-center gap-2 text-xs">
                        <button type="button" @click="selectAllPermissions"
                            class="rounded-lg border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-50">
                            {{ $t('roles.form.selectAll') }}
                        </button>
                        <button type="button" @click="clearAllPermissions"
                            class="rounded-lg border border-slate-200 px-3 py-2 text-slate-600 hover:bg-slate-50"
                            :class="state.formRole.permissions.length === 0 ? 'opacity-40 pointer-events-none' : ''">
                            {{ $t('roles.form.clearAll') }}
                        </button>
                    </div>
                </div>

                <FormError :error="v$?.formRole?.permissions?.$errors[0]?.$message.toString()" />
                <FormError :error="props?.error?.errors?.permission_uuid?.[0]" />

                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div v-for="group in filteredPermissionGroups" :key="group.key"
                        class="rounded-xl border border-slate-200 p-4">
                        <label class="flex items-center justify-between gap-2 mb-3 cursor-pointer">
                            <span class="text-sm font-semibold text-slate-800">{{ group.label }}</span>
                            <span class="flex items-center gap-2">
                                <span class="text-[11px] text-slate-400">{{ group.selectedCount }}/{{ group.items.length
                                    }}</span>
                                <input type="checkbox"
                                    class="size-4 rounded border-slate-300 text-primary focus:ring-primary"
                                    :checked="group.allSelected" v-indeterminate="group.someSelected"
                                    @change="toggleGroup(group, ($event.target as HTMLInputElement).checked)" />
                            </span>
                        </label>
                        <div class="space-y-1.5">
                            <label v-for="perm in group.items" :key="perm.uuid"
                                class="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer rounded-md px-1.5 py-1 hover:bg-slate-50">
                                <input type="checkbox"
                                    class="size-4 rounded border-slate-300 text-primary focus:ring-primary"
                                    :value="perm.uuid" v-model="state.formRole.permissions" />
                                {{ perm.label }}
                            </label>
                        </div>
                    </div>
                </div>
                <p v-if="permSearch && filteredPermissionGroups.length === 0" class="text-sm text-slate-400">
                    {{ $t('roles.form.noPermissionsMatch', { search: permSearch }) }}
                </p>
            </div>

            <!-- Page access: which sidebar pages this role can open -->
            <div class="space-y-2">
                <FormLabel for="pages" :label="$t('roles.form.pages')" />
                <div class="rounded-xl border border-slate-200 p-4">
                    <div class="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1.5">
                        <label v-for="page in pageOptions" :key="page.value"
                            class="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer rounded-md px-1.5 py-1 hover:bg-slate-50">
                            <input type="checkbox"
                                class="size-4 rounded border-slate-300 text-primary focus:ring-primary"
                                :value="page.value" v-model="state.formRole.page_uuid" />
                            {{ page.label }}
                        </label>
                    </div>
                </div>
                <FormError :error="props?.error?.errors?.page_uuid?.[0]" />
            </div>

            <!-- Employee groups a user assigned this role automatically joins (customer feedback) -->
            <div class="space-y-2">
                <FormLabel for="employee_groups" :label="$t('roles.form.employeeGroups')" />
                <div class="rounded-xl border border-slate-200 p-4">
                    <div class="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1.5" v-if="employeeGroupOptions.length">
                        <label v-for="group in employeeGroupOptions" :key="group.value"
                            class="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer rounded-md px-1.5 py-1 hover:bg-slate-50">
                            <input type="checkbox"
                                class="size-4 rounded border-slate-300 text-primary focus:ring-primary"
                                :value="group.value" v-model="state.formRole.employee_group_uuid" />
                            {{ group.label }}
                        </label>
                    </div>
                    <p v-else class="text-sm text-slate-400">{{ $t('roles.form.noEmployeeGroups') }}</p>
                </div>
                <FormError :error="props?.error?.errors?.employee_group_uuid?.[0]" />
            </div>
        </div>

        <div class="mt-6 max-w-xl">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormButton type="button" buttonStyle="cancel" @click="navigateTo('/settings/roles')">
                    {{ $t('cancel') }}
                </FormButton>
                <FormButton type="submit" buttonStyle="primary">
                    {{ props.formType === 'create' ? $t('save') : $t('update') }}
                </FormButton>
            </div>
        </div>
    </form>
</template>

<script setup lang="ts">
import { permissionService } from '@/components/api/user/PermissionService'
import { pageService } from '@/components/api/user/PageService'
import { employeeGroupService } from '@/components/api/user/EmployeeGroupService'
import { roleService } from '@/components/api/user/RoleService'
import { contactJobTitlesService } from '@/components/api/user/ContactJobTitlesService'
import { getPermissionLabel, usePermissions } from '@/composables/usePermissions'
import { PERMISSION_GROUP_ORDER, permissionGroup, permissionGroupLabel, sortWithinGroup } from '@/composables/permissionGroups'
import { useVuelidate } from "@vuelidate/core"
import { required, helpers } from '@vuelidate/validators'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'

const props = defineProps({
    error: {
        type: Object,
        required: false,
    },
    formType: {
        type: String,
        required: true,
    },
    selectedRole: {
        type: Object,
        required: false,
    },
})

const emit = defineEmits(['isPageLoading', 'submitForm'])

const { t, te, locale } = useI18n()

// Native checkboxes can't express "some but not all" via a prop — set the
// DOM indeterminate flag directly.
const vIndeterminate = {
    mounted(el: HTMLInputElement, binding: any) { el.indeterminate = !!binding.value },
    updated(el: HTMLInputElement, binding: any) { el.indeterminate = !!binding.value },
}

const planNotificationOptions = computed(() => [
    { value: 'all', label: t('roles.form.planNotificationsAll') },
    { value: 'assigned', label: t('roles.form.planNotificationsAssigned') },
    { value: 'none', label: t('roles.form.planNotificationsNone') },
])

const state = reactive({
    error: {} as Error,
    isPageLoading: false,
    formRole: {
        name: '',
        predefined: false,
        permissions: [] as any[],
        page_uuid: [] as any[],
        employee_group_uuid: [] as any[],
        is_name_editable: true,
        level: '20',
        hide_internal_journals: false,
        sees_hr_data: false,
        // hr_data_for as the form shows it; submitForm() turns it back into null
        // (every colleague) or role ids.
        hr_data_scope: 'all' as 'all' | 'roles',
        hr_data_role_ids: [] as number[],
        // certificate_reminder_for as the form shows it; submitForm() turns it back
        // into null (not a recipient), [] (every employee) or role ids.
        receives_certificate_reminders: false,
        certificate_reminder_scope: 'all' as 'all' | 'roles',
        certificate_reminder_role_ids: [] as number[],
        counts_as_consultant: false,
        only_assigned_citizens: false,
        only_own_intervention_events: false,
        only_own_care_hours: false,
        only_own_calendar: false,
        only_shared_citizen_shifts: false,
        plan_notifications: 'all' as 'all' | 'assigned' | 'none',
        care_hours_view_only: false,
        sees_employee_note: false,
        sees_pay_bank: false,
        // contact_job_titles uuids the role sees the field on; null is no limit.
        contact_address_titles: null as string[] | null,
        contact_phone_titles: null as string[] | null,
        contact_email_titles: null as string[] | null,
    },
    contactTitles: [] as any[],
    reminderRoles: [] as any[],
    reminderRolesMissing: false,
    hrDataRolesMissing: false,
    permissions: [] as any[],
    pages: [] as any[],
    employeeGroups: [] as any[],
})

const permSearch = ref('')

const levelOptions = computed(() => [
    { value: '20', label: t('roles.table.regular') },
    { value: '50', label: t('roles.table.manager') },
])

// Manager level (50) and above see every citizen in the company; below that, only their own.
const levelVisibilityText = computed(() => Number(state.formRole.level) >= 50
    ? t('citizenVisibility.levelAll')
    : t('citizenVisibility.levelLimited'))

const isInitializing = ref(true)

onMounted(() => {
    fetchAllPages()
    fetchAllEmployeeGroups()
    if (isAtLeast('Admin')) {
        fetchReminderRoles()
        fetchContactTitles()
    }
    if (props.formType === 'create') {
        fetchAllPermissions()
    }
    nextTick(() => { isInitializing.value = false })
})

watch(() => props.selectedRole, (newValue: any) => {
    if (newValue != null) {
        isInitializing.value = true
        state.formRole = {
            name: newValue.name,
            predefined: newValue.predefined || false,
            permissions: newValue.permissions || [],
            page_uuid: Array.isArray(newValue.pages) ? newValue.pages.map((p: any) => p.uuid) : [],
            employee_group_uuid: Array.isArray(newValue.employee_groups) ? newValue.employee_groups.map((g: any) => g.uuid) : [],
            is_name_editable: newValue.is_name_editable || false,
            level: String(newValue.level ?? 20),
            hide_internal_journals: !!newValue.hide_internal_journals,
            sees_hr_data: !!newValue.sees_hr_data,
            ...hrDataScopeFields(newValue.hr_data_for),
            ...certificateReminderFields(newValue.certificate_reminder_for),
            counts_as_consultant: !!newValue.counts_as_consultant,
            only_assigned_citizens: !!newValue.only_assigned_citizens,
            only_own_intervention_events: !!newValue.only_own_intervention_events,
            only_own_care_hours: !!newValue.only_own_care_hours,
            only_own_calendar: !!newValue.only_own_calendar,
            only_shared_citizen_shifts: !!newValue.only_shared_citizen_shifts,
            plan_notifications: newValue.plan_notifications ?? 'all',
            care_hours_view_only: !!newValue.care_hours_view_only,
            sees_employee_note: !!newValue.sees_employee_note,
            sees_pay_bank: !!newValue.sees_pay_bank,
            contact_address_titles: newValue.contact_address_titles ?? null,
            contact_phone_titles: newValue.contact_phone_titles ?? null,
            contact_email_titles: newValue.contact_email_titles ?? null,
        }
        fetchAllPermissions()
        nextTick(() => { isInitializing.value = false })
    }
})

watch(() => state.formRole.level, () => {
    if (isInitializing.value) return
    fetchAllPermissions()
})

const rules = computed(() => {
    return {
        formRole: {
            name: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
        },
    }
})

const { isAtLeast } = usePermissions()

const v$ = useVuelidate(rules, state)

async function fetchAllPermissions() {
    state.error = {}
    emit('isPageLoading', true)
    try {
        const params = {
            level: state.formRole.level,
        }
        const response = await permissionService.getAllPermissions(params)
        if (response?.data) {
            state.permissions = response.data
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}

async function fetchAllPages() {
    state.error = {}
    emit('isPageLoading', true)
    try {
        const response = await pageService.getAllPages()
        if (response?.data) {
            state.pages = response.data
        }
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}

const pageOptions = computed(() => {
    return state.pages
        // The module names Settings -> Company -> Modules shows, not the stored English name.
        .map((page: any) => ({ value: page.uuid, label: te(`companyModules.${page.name}`) ? t(`companyModules.${page.name}`) : page.name }))
        .sort((a: any, b: any) => a.label.localeCompare(b.label))
})

async function fetchAllEmployeeGroups() {
    state.error = {}
    emit('isPageLoading', true)
    try {
        const response = await employeeGroupService.getEmployeeGroups({ per_page: 200 })
        state.employeeGroups = response?.data ?? []
    } catch (error: any) {
        state.error = error
    }
    emit('isPageLoading', false)
}

// The roles whose holders a reminder role can be limited to: the company's own and
// the shared ones (Settings → Roller's list).
type ContactLimitKey = 'contact_address_titles' | 'contact_phone_titles' | 'contact_email_titles'

const contactFieldLimits: { key: ContactLimitKey, label: string }[] = [
    { key: 'contact_address_titles', label: 'roles.form.contactAddressTitles' },
    { key: 'contact_phone_titles', label: 'roles.form.contactPhoneTitles' },
    { key: 'contact_email_titles', label: 'roles.form.contactEmailTitles' },
]

// Off is no limit (null). On starts with every title selected, so nothing changes until an Admin
// removes the titles to hide; starting empty hid the field everywhere and read as "pick what to hide".
function toggleContactLimit(key: ContactLimitKey) {
    state.formRole[key] = state.formRole[key] === null ? contactTitleOptions.value.map((option: any) => option.value) : null
}

async function fetchContactTitles() {
    try {
        const response = await contactJobTitlesService.getAllContactJobTitles({})
        state.contactTitles = response?.data ?? []
    } catch (_) {
        state.contactTitles = []
    }
}

const contactTitleOptions = computed(() => state.contactTitles.map((item: any) => ({
    value: item?.uuid,
    label: locale.value === 'en' ? item?.en_title : item?.dk_title,
})))

async function fetchReminderRoles() {
    try {
        const response = await roleService.getAllRoles()
        state.reminderRoles = response?.data ?? []
    } catch (_) {
        state.reminderRoles = []
    }
}

const reminderRoleOptions = computed(() => {
    return state.reminderRoles
        .map((role: any) => ({ value: Number(role.id), label: role.name }))
        .sort((a: any, b: any) => a.label.localeCompare(b.label))
})

function certificateReminderFields(value: any) {
    const ids = Array.isArray(value) ? value.map((id: any) => Number(id)) : []
    return {
        receives_certificate_reminders: Array.isArray(value),
        certificate_reminder_scope: (ids.length ? 'roles' : 'all') as 'all' | 'roles',
        certificate_reminder_role_ids: ids,
    }
}

function hrDataScopeFields(value: any) {
    const ids = Array.isArray(value) ? value.map((id: any) => Number(id)) : []
    return {
        hr_data_scope: (ids.length ? 'roles' : 'all') as 'all' | 'roles',
        hr_data_role_ids: ids,
    }
}

function hrDataFor(): number[] | null {
    if (!state.formRole.sees_hr_data || state.formRole.hr_data_scope !== 'roles') return null
    return [...state.formRole.hr_data_role_ids]
}

// A refused role (another company's) comes back as hr_data_for.N.
const hrDataForError = computed(() => {
    const errors = props?.error?.errors ?? {}
    const key = Object.keys(errors).find((k) => k === 'hr_data_for' || k.startsWith('hr_data_for.'))
    return key ? errors[key]?.[0] : undefined
})

function certificateReminderFor(): number[] | null {
    if (!state.formRole.receives_certificate_reminders) return null
    return state.formRole.certificate_reminder_scope === 'roles' ? [...state.formRole.certificate_reminder_role_ids] : []
}

const employeeGroupOptions = computed(() => {
    return state.employeeGroups
        .map((group: any) => ({ value: group.uuid, label: group.name }))
        .sort((a: any, b: any) => a.label.localeCompare(b.label))
})

// --- Permission grouping -------------------------------------------------
// Shared with Settings → Roles → Permission overview, so both group the same way.
const groupOrder = PERMISSION_GROUP_ORDER
const permGroup = permissionGroup
const groupLabel = (key: string) => permissionGroupLabel(key, locale.value, t('terms.citizen'))

const allPermissionUuids = computed(() => state.permissions.map((p: any) => p.uuid))

const filteredPermissionGroups = computed(() => {
    const q = permSearch.value.trim().toLowerCase()
    const decorated = state.permissions.map((p: any) => ({
        uuid: p.uuid,
        name: p.name || '',
        label: getPermissionLabel(p, locale.value),
        group: permGroup(p.name || ''),
    }))
    return groupOrder
        .map((key) => {
            const items = sortWithinGroup(key, decorated.filter((p) => p.group === key), (p) => p.name)
                .filter((p) => !q || p.label.toLowerCase().includes(q))
            const selectedCount = items.filter((p) => state.formRole.permissions.includes(p.uuid)).length
            return {
                key,
                label: groupLabel(key),
                items,
                selectedCount,
                allSelected: items.length > 0 && selectedCount === items.length,
                someSelected: selectedCount > 0 && selectedCount < items.length,
            }
        })
        .filter((group) => group.items.length > 0)
})

function selectAllPermissions() {
    state.formRole.permissions = [...allPermissionUuids.value]
}
function clearAllPermissions() {
    state.formRole.permissions = []
}

function toggleGroup(group: any, checked: boolean) {
    const ids = group.items.map((p: any) => p.uuid)
    const current = new Set(state.formRole.permissions)
    if (checked) {
        ids.forEach((id: string) => current.add(id))
    } else {
        ids.forEach((id: string) => current.delete(id))
    }
    state.formRole.permissions = [...current]
}

function submitForm() {
    state.error = {}
    v$.value.$validate()
    // "For employees with these roles" needs at least one role, or it would read as everyone.
    state.reminderRolesMissing = state.formRole.receives_certificate_reminders
        && state.formRole.certificate_reminder_scope === 'roles'
        && state.formRole.certificate_reminder_role_ids.length === 0
    // Likewise "HR data of employees with these roles".
    state.hrDataRolesMissing = state.formRole.sees_hr_data
        && state.formRole.hr_data_scope === 'roles'
        && state.formRole.hr_data_role_ids.length === 0
    if (!v$.value.$error && !state.reminderRolesMissing && !state.hrDataRolesMissing) {
        const { receives_certificate_reminders, certificate_reminder_scope, certificate_reminder_role_ids, hr_data_scope, hr_data_role_ids, ...role } = state.formRole
        emit('submitForm', { ...role, certificate_reminder_for: certificateReminderFor(), hr_data_for: hrDataFor() })
    }
}
</script>
