<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('settings.tabs.company') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks" />
            </template>

            <template #header>{{ $t('settings.tabs.company') }}</template>

            <LoadingSpinner :isActive="state.isPageLoading">
                <form @submit.prevent="submitForm()" class="mt-8 max-w-4xl">
                    <Alert type="danger" :text="state?.error?.message"
                        v-if="state.error?.message && state.error.message.length > 0" />
                    <div class="grid grid-cols-1 gap-3">
                        <div class="space-y-1">
                            <div class="flex gap-x-4 items-center">
                                <FormLabel :label="$t('settings.company.form.companyLogo')" />
                                <Tooltip v-if="logoPreviewUrl" :text="$t('settings.company.form.remove')">
                                    <Icon name="ph:trash"
                                        class="p-2 size-4 cursor-pointer text-red-500 text-sm hover:text-red-700"
                                        @click="removeLogo" />
                                </Tooltip>
                            </div>
                            <input type="file" ref="logoInput" @change="onLogoChange"
                                accept="image/png,image/jpeg,image/svg+xml" class="hidden" />
                            <div class="flex items-center gap-4">
                                <div class="relative cursor-pointer" @click="triggerLogoInput">
                                    <div v-if="!logoPreviewUrl"
                                        class="w-32 h-32 rounded-md border-2 border-dashed border-gray-300 bg-gray-50 flex items-center justify-center hover:border-primary hover:bg-gray-100 transition-colors">
                                        <Icon name="ph:upload-simple" class="w-8 h-8 text-gray-400" />
                                    </div>
                                    <template v-else>
                                        <img :src="logoPreviewUrl" alt="Company logo"
                                            class="w-32 h-32 rounded-md object-contain border-2 border-gray-200 bg-white" />
                                        <div
                                            class="rounded-md absolute inset-0 bg-black bg-opacity-50 text-white opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                                            <span class="text-xs">{{ $t('changeImage') }}</span>
                                        </div>
                                    </template>
                                </div>
                            </div>
                        </div>

                        <div class="space-y-1">
                            <FormLabel for="name" :label="$t('settings.company.form.companyName')" />
                            <FormTextField id="name" name="name" :placeholder="$t('settings.company.form.companyName')"
                                v-model="state.formCompany.name" />
                            <FormError :error="v$?.formCompany?.name?.$errors[0]?.$message.toString()" />
                            <FormError :error="state?.error?.errors?.name?.[0]" />
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div class="space-y-1">
                                <FormLabel for="cvr" :label="$t('settings.company.form.cvr')" />
                                <FormTextField id="cvr" name="cvr" :placeholder="$t('settings.company.form.cvr')"
                                    v-model="state.formCompany.cvr" :maxLength="8" @input="validateCVR" />
                                <FormError :error="v$?.formCompany?.cvr?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.cvr?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabel for="website" :label="$t('settings.company.form.website')" />
                                <FormTextField id="website" name="website"
                                    :placeholder="$t('settings.company.form.website')"
                                    v-model="state.formCompany.website" />
                                <FormError :error="v$?.formCompany?.website?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.website?.[0]" />
                            </div>
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="accountant_email" :label="$t('settings.company.form.accountantEmail')" />
                            <FormTextField id="accountant_email" name="accountant_email"
                                :placeholder="$t('settings.company.form.accountantEmail')"
                                v-model="state.formCompany.accountant_email" />
                            <FormError :error="v$?.formCompany?.accountant_email?.$errors[0]?.$message.toString()" />
                            <FormError :error="state?.error?.errors?.accountant_email?.[0]" />
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="phone" :label="$t('settings.company.form.phone')" />
                            <FormTextField id="phone" name="phone" :placeholder="$t('settings.company.form.phone')"
                                v-model="state.formCompany.phone" />
                            <FormError :error="v$?.formCompany?.phone?.$errors[0]?.$message.toString()" />
                            <FormError :error="state?.error?.errors?.phone?.[0]" />
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="street" :label="$t('settings.company.form.street')" />
                            <FormTextField id="street" name="street" :placeholder="$t('settings.company.form.street')"
                                v-model="state.formCompany.street" />
                            <FormError :error="v$?.formCompany?.street?.$errors[0]?.$message.toString()" />
                            <FormError :error="state?.error?.errors?.street?.[0]" />
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div class="space-y-1">
                                <FormLabel for="region" :label="$t('settings.company.form.region')" />
                                <FormSelect id="region" :options="state.options.regions"
                                    v-model="state.formCompany.region" @change="changeSelectedRegion" />
                                <FormError :error="v$?.formCompany?.region?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.region_uuid?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabel for="municipality" :label="$t('settings.company.form.municipality')" />
                                <FormSelect id="municipality" :options="state.options.municipalities"
                                    v-model="state.formCompany.municipality" />
                                <FormError :error="v$?.formCompany?.municipality?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.municipality_uuid?.[0]" />
                            </div>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div class="space-y-1">
                                <FormLabel for="city" :label="$t('settings.company.form.city')" />
                                <FormTextField id="city" name="city" :placeholder="$t('settings.company.form.city')"
                                    v-model="state.formCompany.city" />
                                <FormError :error="v$?.formCompany?.city?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.city?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <FormLabel for="post_code" :label="$t('settings.company.form.postCode')" />
                                <FormTextField id="post_code" name="post_code"
                                    :placeholder="$t('settings.company.form.postCode')"
                                    v-model="state.formCompany.post_code" />
                                <FormError :error="v$?.formCompany?.post_code?.$errors[0]?.$message.toString()" />
                                <FormError :error="state?.error?.errors?.post_code?.[0]" />
                            </div>
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="citizen_display_uuid"
                                :label="$t('settings.company.form.citizensDisplay')" />
                            <FormSelectMultiple id="citizen_display_uuid" :options="state.options.citizen_displays"
                                v-model="state.formCompany.citizen_display_uuid" />
                            <FormError
                                :error="v$?.formCompany?.citizen_display_uuid?.$errors[0]?.$message.toString()" />
                            <FormError :error="state?.error?.errors?.citizen_display_uuid?.[0]" />
                        </div>
                        <!-- Who may see each chosen field. Empty means everyone who can open
                             the citizen; admins always see what is shown. -->
                        <div v-if="isAtLeast('Admin') && state.formCompany.citizen_display_uuid.length && state.options.roles.length"
                            class="space-y-2">
                            <FormLabel :label="$t('settings.company.form.citizensDisplayRoles')" />
                            <p class="text-xs text-gray-500">{{ $t('settings.company.form.citizensDisplayRolesHelp') }}</p>
                            <div class="divide-y divide-surface-100 rounded-lg border border-surface-200">
                                <div v-for="uuid in state.formCompany.citizen_display_uuid" :key="uuid"
                                    class="grid grid-cols-1 items-center gap-2 px-3 py-2 md:grid-cols-[minmax(0,14rem)_1fr]">
                                    <span class="text-sm text-gray-700">{{ displayLabel(uuid) }}</span>
                                    <FormSelectMultiple :id="`display-roles-${uuid}`" :options="state.options.roles"
                                        :modelValue="state.displayRoles[uuid] ?? []"
                                        @update:modelValue="(value: any) => { state.displayRoles[uuid] = value; isDirty = true }" />
                                </div>
                            </div>
                            <FormError :error="state?.error?.errors?.['fields.0.role_ids.0']?.[0]" />
                        </div>
                        <div class="space-y-1">
                            <FormLabel for="intervention_notification_hours"
                                :label="$t('settings.company.form.interventionNotificationHours')" />
                            <FormTextField id="intervention_notification_hours" name="intervention_notification_hours"
                                :placeholder="$t('settings.company.form.interventionNotificationHours')"
                                v-model="state.formCompany.intervention_notification_hours" />
                            <FormError
                                :error="v$?.formCompany?.intervention_notification_hours?.$errors[0]?.$message.toString()" />
                            <FormError :error="state?.error?.errors?.intervention_notification_hours?.[0]" />
                        </div>
                        <div class="space-y-1" v-if="userStore.getUser?.company?.industry?.system_name === 'employment_services'">
                            <FormLabel for="employment_weekly_hours"
                                :label="$t('settings.company.form.employmentWeeklyHours')" />
                            <FormNumberField id="employment_weekly_hours" :min="1" :max="255"
                                :placeholder="$t('settings.company.form.employmentWeeklyHours')"
                                v-model="state.formCompany.employment_weekly_hours" />
                            <p class="text-xs text-[#8891A4]">
                                {{ $t('settings.company.form.employmentWeeklyHoursHint') }}
                            </p>
                            <FormError :error="state?.error?.errors?.employment_weekly_hours?.[0]" />
                        </div>
                        <div class="space-y-3 mt-6">
                        <div class="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                        <button type="button" @click="openSections.access = !openSections.access"
                            class="flex items-center gap-3 w-full px-5 py-3.5 text-left hover:bg-gray-50 transition-colors">
                            <span class="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 text-primary flex-shrink-0">
                                <Icon name="ph:shield-check" class="w-5 h-5" />
                            </span>
                            <span class="font-semibold text-gray-800 text-sm">{{ $t('settings.company.form.groupAccess') }}</span>
                            <span class="ml-auto flex items-center gap-3">
                                <span class="text-xs font-medium text-gray-400 tabular-nums">{{ accessCount }} / 2</span>
                                <Icon name="ph:caret-down" class="w-4 h-4 text-gray-400 transition-transform" :class="{ '-rotate-90': !openSections.access }" />
                            </span>
                        </button>
                        <div v-show="openSections.access" class="px-5 pb-5 pt-3 border-t border-gray-100">
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3">
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.is_2fa_enabled"
                                    @toggleSwitch="state.formCompany.is_2fa_enabled = !state.formCompany.is_2fa_enabled" :label="$t('settings.company.form.2fa')" />
                                <p>
                                    {{ $t('settings.company.form.2fa') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.change_password_enabled"
                                    @toggleSwitch="state.formCompany.change_password_enabled = !state.formCompany.change_password_enabled" :label="$t('settings.company.form.allowChangePassword')" />
                                <p>
                                    {{ $t('settings.company.form.allowChangePassword') }}
                                </p>
                            </div>
                        </div>
                        </div>
                        </div>

                        <div class="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                        <button type="button" @click="openSections.communication = !openSections.communication"
                            class="flex items-center gap-3 w-full px-5 py-3.5 text-left hover:bg-gray-50 transition-colors">
                            <span class="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 text-primary flex-shrink-0">
                                <Icon name="ph:chats-circle" class="w-5 h-5" />
                            </span>
                            <span class="font-semibold text-gray-800 text-sm">{{ $t('settings.company.form.groupCommunication') }}</span>
                            <span class="ml-auto flex items-center gap-3">
                                <span class="text-xs font-medium text-gray-400 tabular-nums">{{ communicationCount }} / 5</span>
                                <Icon name="ph:caret-down" class="w-4 h-4 text-gray-400 transition-transform" :class="{ '-rotate-90': !openSections.communication }" />
                            </span>
                        </button>
                        <div v-show="openSections.communication" class="px-5 pb-5 pt-3 border-t border-gray-100">
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3">
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.group_chat_enabled"
                                    @toggleSwitch="state.formCompany.group_chat_enabled = !state.formCompany.group_chat_enabled" :label="$t('settings.company.form.groupChat')" />
                                <p>
                                    {{ $t('settings.company.form.groupChat') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.checkin_enabled"
                                    @toggleSwitch="state.formCompany.checkin_enabled = !state.formCompany.checkin_enabled" :label="$t('settings.company.form.checkinOut')" />
                                <p>
                                    {{ $t('settings.company.form.checkinOut') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.intervention_checkin_enabled"
                                    @toggleSwitch="state.formCompany.intervention_checkin_enabled = !state.formCompany.intervention_checkin_enabled" :label="$t('settings.company.form.interventionCheckinOut')" />
                                <p>
                                    {{ $t('settings.company.form.interventionCheckinOut') }}
                                </p>
                            </div>
                            <div v-if="hasInquiryPipelineApp" class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.inquiry_pipeline_enabled"
                                    @toggleSwitch="state.formCompany.inquiry_pipeline_enabled = !state.formCompany.inquiry_pipeline_enabled" :label="$t('inquiryPipeline.enableLabel')" />
                                <p>
                                    {{ $t('inquiryPipeline.enableLabel') }}
                                </p>
                            </div>
                            <div v-if="hasInquiryPipelineApp" class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.inquiry_won_requires_cpr_enabled"
                                    @toggleSwitch="state.formCompany.inquiry_won_requires_cpr_enabled = !state.formCompany.inquiry_won_requires_cpr_enabled" :label="$t('settings.company.form.inquiryWonRequiresCpr')" />
                                <p>
                                    {{ $t('settings.company.form.inquiryWonRequiresCpr') }}
                                </p>
                            </div>
                            <!-- Portal users sign in with a code by email instead of a password. The backend only sends it to portal users of a company with this on; staff are never offered it. -->
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.portal_email_login_enabled"
                                        @toggleSwitch="state.formCompany.portal_email_login_enabled = !state.formCompany.portal_email_login_enabled" :label="$t('settings.company.form.portalEmailLogin')" />
                                    <p>
                                        {{ $t('settings.company.form.portalEmailLogin') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500 ml-12">
                                    {{ $t('settings.company.form.portalEmailLoginHint') }}.
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.relative_chat_enabled"
                                    @toggleSwitch="state.formCompany.relative_chat_enabled = !state.formCompany.relative_chat_enabled" :label="$t('settings.company.form.relativeChat')" />
                                <p>
                                    {{ $t('settings.company.form.relativeChat') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.chat_cpr_warning_enabled"
                                    @toggleSwitch="state.formCompany.chat_cpr_warning_enabled = !state.formCompany.chat_cpr_warning_enabled" :label="$t('settings.company.form.chatCprWarning')" />
                                <p>
                                    {{ $t('settings.company.form.chatCprWarning') }}
                                </p>
                            </div>
                            <!-- Who the daily birthday notification is about, or off. Every user
                                 got one for every citizen and colleague with no way to stop it. -->
                            <div class="space-y-1 md:col-span-2">
                                <FormLabel for="birthday_notifications" :label="$t('settings.company.form.birthdayNotifications')" />
                                <FormSelect id="birthday_notifications" :options="birthdayNotificationOptions"
                                    v-model="state.formCompany.birthday_notifications" />
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.birthdayNotificationsHint') }}.</p>
                            </div>
                            <!-- Roadmap #307: birthdays in the calendar, like the holidays. Off by default. -->
                            <div class="space-y-1 md:col-span-2" data-testid="calendar-birthdays-setting">
                                <FormLabel for="calendar_birthdays" :label="$t('settings.company.form.calendarBirthdays')" />
                                <FormSelect id="calendar_birthdays" :options="calendarBirthdayOptions"
                                    v-model="state.formCompany.calendar_birthdays" />
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.calendarBirthdaysHint') }}.</p>
                                <div v-if="state.formCompany.calendar_birthdays !== 'off'" class="flex items-center gap-x-3 pt-2" data-testid="calendar-birthdays-show-age">
                                    <FormSwitch :value="state.formCompany.calendar_birthdays_show_age"
                                        @toggleSwitch="state.formCompany.calendar_birthdays_show_age = !state.formCompany.calendar_birthdays_show_age" :label="$t('settings.company.form.calendarBirthdaysShowAge')" />
                                    <p>{{ $t('settings.company.form.calendarBirthdaysShowAge') }}</p>
                                </div>
                            </div>
                            <!-- Roadmap #410: was a fixed 30 days after the discharge date. -->
                            <div class="space-y-1 md:col-span-2">
                                <FormLabel for="discharge_notification_days" :label="$t('settings.company.form.dischargeNotificationDays')" />
                                <FormSelect id="discharge_notification_days" :options="dischargeNotificationOptions"
                                    v-model="state.formCompany.discharge_notification_days" />
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.dischargeNotificationDaysHint') }}</p>
                            </div>
                        </div>
                        <div v-if="state.formCompany.relative_chat_enabled"
                            class="mt-3 ml-6 pl-4 border-l-2 border-primary/20 space-y-3">
                            <p class="text-xs text-gray-500">
                                {{ $t('settings.company.form.relativeChatRecipientsHint') }}.
                            </p>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.relative_chat_management_enabled"
                                    @toggleSwitch="state.formCompany.relative_chat_management_enabled = !state.formCompany.relative_chat_management_enabled" :label="$t('settings.company.form.relativeChatManagement')" />
                                <p>
                                    {{ $t('settings.company.form.relativeChatManagement') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.relative_chat_contact_persons_enabled"
                                    @toggleSwitch="state.formCompany.relative_chat_contact_persons_enabled = !state.formCompany.relative_chat_contact_persons_enabled" :label="$t('settings.company.form.relativeChatContactPersons')" />
                                <p>
                                    {{ $t('settings.company.form.relativeChatContactPersons') }}
                                </p>
                            </div>
                        </div>
                        </div>
                        </div>

                        <div class="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                        <button type="button" @click="openSections.portals = !openSections.portals"
                            class="flex items-center gap-3 w-full px-5 py-3.5 text-left hover:bg-gray-50 transition-colors">
                            <span class="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 text-primary flex-shrink-0">
                                <Icon name="ph:eye" class="w-5 h-5" />
                            </span>
                            <span class="font-semibold text-gray-800 text-sm">{{ $t('settings.company.form.groupPortalAccess') }}</span>
                            <span class="ml-auto flex items-center gap-3">
                                <span class="text-xs font-medium text-gray-400 tabular-nums">{{ visibleSectionCount }} / {{ totalSectionCount }}</span>
                                <Icon name="ph:caret-down" class="w-4 h-4 text-gray-400 transition-transform" :class="{ '-rotate-90': !openSections.portals }" />
                            </span>
                        </button>
                        <div v-show="openSections.portals" class="px-5 pb-5 pt-3 border-t border-gray-100 space-y-5">
                            <div class="flex flex-wrap items-center justify-between gap-3">
                                <p class="text-sm text-gray-500">
                                    {{ $t('settings.company.form.portalAccessHint') }}.
                                </p>
                                <button type="button"
                                    class="flex items-center gap-x-1 text-xs font-medium text-primary hover:underline"
                                    @click="navigateTo('/settings/portal-access')">
                                    <Icon name="ph:users-three" class="w-4 h-4" aria-hidden="true" />
                                    {{ $t('settings.company.form.portalAccessSeeWhoHasAccess') }}
                                </button>
                            </div>
                            <div :class="[
                                visibleSectionCount > 0
                                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                                    : 'border-gray-200 bg-gray-50 text-gray-600',
                                'rounded-md border px-4 py-3 text-sm'
                            ]">
                                <p v-if="visibleSectionCount === 0">
                                    {{ $t('settings.company.form.portalAccessNothingOpen') }}.
                                </p>
                                <template v-else>
                                    <p class="font-semibold">
                                        {{ $t('settings.company.form.portalAccessOpenNow') }}:
                                    </p>
                                    <ul class="mt-1 list-disc pl-5">
                                        <li v-for="line in openSummary" :key="line">{{ line }}</li>
                                    </ul>
                                </template>
                            </div>
                            <div v-for="audience in portalAudiences" :key="audience.key" class="space-y-2">
                                <div class="flex items-center justify-between gap-x-3">
                                    <p class="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                        {{ $t(audience.label) }}
                                    </p>
                                    <button type="button"
                                        class="flex items-center gap-x-1 text-xs font-medium text-primary hover:underline"
                                        @click="openPortalPreview(audience.key)">
                                        <Icon name="ph:eye" class="w-4 h-4" aria-hidden="true" />
                                        {{ $t('settings.company.form.portalPreviewOpen') }}
                                    </button>
                                </div>
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3">
                                    <div v-for="section in audience.sections" :key="section.key"
                                        class="space-y-1 flex items-center gap-x-2">
                                        <FormSwitch :value="isSectionVisible(audience.key, section.key)"
                                            :label="$t(section.label)"
                                            :disabled="isSectionDisabled(audience.key, section.key)"
                                            @toggleSwitch="toggleSection(audience.key, section.key)" />
                                        <div>
                                            <p :class="{ 'text-gray-400': isSectionDisabled(audience.key, section.key) }">{{ $t(section.label) }}</p>
                                            <p v-if="isSectionDisabled(audience.key, section.key)" class="text-xs text-gray-500">
                                                {{ $t('settings.company.form.portalBookingHomeShortcutNeedsBooking') }}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <!-- Patients write to the whole clinic instead of one employee (AW-2026-6183). -->
                                <div v-if="audience.key === 'patient' && isSectionVisible('patient', 'messages')"
                                    class="mt-3 ml-6 pl-4 border-l-2 border-primary/20 space-y-1">
                                    <div class="flex items-center gap-x-2">
                                        <FormSwitch :value="state.formCompany.patient_chat_inbox_enabled"
                                            @toggleSwitch="state.formCompany.patient_chat_inbox_enabled = !state.formCompany.patient_chat_inbox_enabled"
                                            :label="$t('settings.company.form.patientChatInbox')" />
                                        <p>{{ $t('settings.company.form.patientChatInbox') }}</p>
                                    </div>
                                    <p class="text-xs text-gray-500">
                                        {{ $t('settings.company.form.patientChatInboxHint') }}.
                                    </p>
                                </div>
                                <!-- "Request a new prescription" in the portal sends this questionnaire; none hides the button. -->
                                <div v-if="audience.key === 'patient' && isSectionVisible('patient', 'prescriptions') && userStore.getUser?.is_surveys_active !== false"
                                    class="mt-3 ml-6 pl-4 border-l-2 border-primary/20 space-y-1" data-testid="new-prescription-survey">
                                    <FormLabel for="new_prescription_survey_uuid"
                                        :label="$t('settings.company.form.newPrescriptionSurvey')" />
                                    <div class="max-w-md">
                                        <FormSelect id="new_prescription_survey_uuid" :options="newPrescriptionSurveyOptions"
                                            :searchable="true" :canClear="true" :canDeselect="true"
                                            :placeholder="$t('settings.company.form.newPrescriptionSurveyNone')"
                                            v-model="state.formCompany.new_prescription_survey_uuid" />
                                    </div>
                                    <p class="text-xs text-gray-500">{{ $t('settings.company.form.newPrescriptionSurveyHint') }}</p>
                                </div>
                                <!-- A clinic with no phone to call keeps its contact details out of the portal (AW-2026-6183). -->
                                <div v-if="audience.key === 'patient'"
                                    class="mt-3 ml-6 pl-4 border-l-2 border-primary/20 space-y-1">
                                    <div class="flex items-center gap-x-2">
                                        <FormSwitch :value="state.formCompany.patient_portal_hide_clinic_contact"
                                            @toggleSwitch="state.formCompany.patient_portal_hide_clinic_contact = !state.formCompany.patient_portal_hide_clinic_contact"
                                            :label="$t('settings.company.form.patientHideClinicContact')" />
                                        <p>{{ $t('settings.company.form.patientHideClinicContact') }}</p>
                                    </div>
                                    <p class="text-xs text-gray-500">
                                        {{ $t('settings.company.form.patientHideClinicContactHint') }}.
                                    </p>
                                </div>
                            </div>
                            <ModulesUserSettingsModalPortalPreview :isModalOpen="portalPreview.isOpen"
                                :audience="portalPreview.audience"
                                :audienceLabel="portalPreview.label"
                                :visibility="portalPreview.visibility"
                                @close="portalPreview.isOpen = false" />
                            <DialogConfirmation :isModalOpen="portalConfirm.isOpen"
                                :title="$t('settings.company.form.portalAccessConfirmTitle')"
                                :message="portalConfirmMessage" @close="portalConfirm.isOpen = false"
                                @confirm="confirmOpenSection" />
                            <DialogConfirmation :isModalOpen="careHoursConfirm.isOpen"
                                :title="$t('settings.company.form.scheduleRegistersCareHoursConfirmTitle')"
                                :message="$t('settings.company.form.scheduleRegistersCareHoursConfirmMessage')"
                                @close="careHoursConfirm.isOpen = false" @confirm="confirmCareHoursRemoval" />
                        </div>
                        </div>

                        <div class="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                        <button type="button" @click="openSections.plans = !openSections.plans"
                            class="flex items-center gap-3 w-full px-5 py-3.5 text-left hover:bg-gray-50 transition-colors">
                            <span class="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 text-primary flex-shrink-0">
                                <Icon name="ph:target" class="w-5 h-5" />
                            </span>
                            <span class="font-semibold text-gray-800 text-sm">{{ $t('settings.company.form.groupPlans') }}</span>
                            <span class="ml-auto flex items-center gap-3">
                                <span class="text-xs font-medium text-gray-400 tabular-nums">{{ plansCount }} / 6</span>
                                <Icon name="ph:caret-down" class="w-4 h-4 text-gray-400 transition-transform" :class="{ '-rotate-90': !openSections.plans }" />
                            </span>
                        </button>
                        <div v-show="openSections.plans" class="px-5 pb-5 pt-3 border-t border-gray-100">
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3">
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.plans_enabled"
                                    @toggleSwitch="state.formCompany.plans_enabled = !state.formCompany.plans_enabled" :label="$t('settings.company.form.allowPlans')" />
                                <p>
                                    {{ $t('settings.company.form.allowPlans') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.goals_enabled"
                                    @toggleSwitch="state.formCompany.goals_enabled = !state.formCompany.goals_enabled" :label="$t('settings.company.form.allowGoals')" />
                                <p>
                                    {{ $t('settings.company.form.allowGoals') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.subgoals_enabled"
                                    @toggleSwitch="state.formCompany.subgoals_enabled = !state.formCompany.subgoals_enabled" :label="$t('settings.company.form.allowSubGoals')" />
                                <p>
                                    {{ $t('settings.company.form.allowSubGoals') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.edit_plans_enabled"
                                    @toggleSwitch="state.formCompany.edit_plans_enabled = !state.formCompany.edit_plans_enabled" :label="$t('settings.company.form.allowEditPlans')" />
                                <p>
                                    {{ $t('settings.company.form.allowEditPlans') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.edit_goals_enabled"
                                    @toggleSwitch="state.formCompany.edit_goals_enabled = !state.formCompany.edit_goals_enabled" :label="$t('settings.company.form.allowEditGoals')" />
                                <p>
                                    {{ $t('settings.company.form.allowEditGoals') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.edit_subgoals_enabled"
                                    @toggleSwitch="state.formCompany.edit_subgoals_enabled = !state.formCompany.edit_subgoals_enabled" :label="$t('settings.company.form.allowEditSubGoals')" />
                                <p>
                                    {{ $t('settings.company.form.allowEditSubGoals') }}
                                </p>
                            </div>
                        </div>
                        </div>
                        </div>

                        <div class="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                        <button type="button" @click="openSections.medicine = !openSections.medicine"
                            class="flex items-center gap-3 w-full px-5 py-3.5 text-left hover:bg-gray-50 transition-colors">
                            <span class="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 text-primary flex-shrink-0">
                                <Icon name="ph:pill" class="w-5 h-5" />
                            </span>
                            <span class="font-semibold text-gray-800 text-sm">{{ $t('settings.company.form.groupMedicine') }}</span>
                            <span class="ml-auto flex items-center gap-3">
                                <span class="text-xs font-medium text-gray-400 tabular-nums">{{ medicineCount }} / {{ medicineSwitches.length }}</span>
                                <Icon name="ph:caret-down" class="w-4 h-4 text-gray-400 transition-transform" :class="{ '-rotate-90': !openSections.medicine }" />
                            </span>
                        </button>
                        <div v-show="openSections.medicine" class="px-5 pb-5 pt-3 border-t border-gray-100">
                        <!-- All off by default: the medicine card and form stay as they are until a company switches one on. -->
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3">
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.medicine_stats_hidden"
                                        @toggleSwitch="state.formCompany.medicine_stats_hidden = !state.formCompany.medicine_stats_hidden" :label="$t('settings.company.form.hideMedicineStats')" />
                                    <p>
                                        {{ $t('settings.company.form.hideMedicineStats') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.hideMedicineStatsHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.medicine_alarm_banners_hidden"
                                        @toggleSwitch="state.formCompany.medicine_alarm_banners_hidden = !state.formCompany.medicine_alarm_banners_hidden" :label="$t('settings.company.form.hideMedicineAlarmBanners')" />
                                    <p>
                                        {{ $t('settings.company.form.hideMedicineAlarmBanners') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.hideMedicineAlarmBannersHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.medicine_qr_code_hidden"
                                        @toggleSwitch="state.formCompany.medicine_qr_code_hidden = !state.formCompany.medicine_qr_code_hidden" :label="$t('settings.company.form.hideMedicineQrCode')" />
                                    <p>
                                        {{ $t('settings.company.form.hideMedicineQrCode') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.hideMedicineQrCodeHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.medicine_fields_optional"
                                        @toggleSwitch="state.formCompany.medicine_fields_optional = !state.formCompany.medicine_fields_optional" :label="$t('settings.company.form.medicineFieldsOptional')" />
                                    <p>
                                        {{ $t('settings.company.form.medicineFieldsOptional') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.medicineFieldsOptionalHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.medicine_reminders_citizen_shifts_only"
                                        @toggleSwitch="state.formCompany.medicine_reminders_citizen_shifts_only = !state.formCompany.medicine_reminders_citizen_shifts_only" :label="$t('settings.company.form.medicineRemindersCitizenShiftsOnly')" />
                                    <p>
                                        {{ $t('settings.company.form.medicineRemindersCitizenShiftsOnly') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.medicineRemindersCitizenShiftsOnlyHint') }}.</p>
                            </div>
                        </div>
                        </div>
                        </div>

                        <div class="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                        <button type="button" @click="openSections.schedule = !openSections.schedule"
                            class="flex items-center gap-3 w-full px-5 py-3.5 text-left hover:bg-gray-50 transition-colors">
                            <span class="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 text-primary flex-shrink-0">
                                <Icon name="ph:calendar-check" class="w-5 h-5" />
                            </span>
                            <span class="font-semibold text-gray-800 text-sm">{{ $t('settings.company.form.groupSchedule') }}</span>
                            <span class="ml-auto flex items-center gap-3">
                                <span class="text-xs font-medium text-gray-400 tabular-nums">{{ scheduleCount }} / 11</span>
                                <Icon name="ph:caret-down" class="w-4 h-4 text-gray-400 transition-transform" :class="{ '-rotate-90': !openSections.schedule }" />
                            </span>
                        </button>
                        <div v-show="openSections.schedule" class="px-5 pb-5 pt-3 border-t border-gray-100">
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3">
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.is_lock_past_schedules"
                                    @toggleSwitch="state.formCompany.is_lock_past_schedules = !state.formCompany.is_lock_past_schedules" :label="$t('settings.company.form.lockPastSchedules')" />
                                <p>
                                    {{ $t('settings.company.form.lockPastSchedules') }}
                                </p>
                            </div>
                            <div v-if="state.formCompany.is_lock_past_schedules" class="space-y-1">
                                <FormLabel for="lock_shifts_before_date" :label="$t('settings.company.form.lockShiftsBeforeDate')" />
                                <div class="relative">
                                    <FormDateField id="lock_shifts_before_date" name="lock_shifts_before_date"
                                        :placeholder="$t('settings.company.form.lockShiftsBeforeDate')"
                                        v-model="state.formCompany.lock_shifts_before_date" />
                                    <button v-if="state.formCompany.lock_shifts_before_date" type="button"
                                        :title="$t('settings.company.form.clearLockShiftsBeforeDate')"
                                        class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                        @click="state.formCompany.lock_shifts_before_date = ''">
                                        <Icon name="ph:x" class="w-4 h-4" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.warning_13_hour_shift_enabled"
                                    @toggleSwitch="state.formCompany.warning_13_hour_shift_enabled = !state.formCompany.warning_13_hour_shift_enabled" :label="$t('settings.company.form.warning13HourShift')" />
                                <p>
                                    {{ $t('settings.company.form.warning13HourShift') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.warning_11_hour_rest_enabled"
                                    @toggleSwitch="state.formCompany.warning_11_hour_rest_enabled = !state.formCompany.warning_11_hour_rest_enabled" :label="$t('settings.company.form.warning11HourRest')" />
                                <p>
                                    {{ $t('settings.company.form.warning11HourRest') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.warning_48_hour_rule_enabled"
                                    @toggleSwitch="state.formCompany.warning_48_hour_rule_enabled = !state.formCompany.warning_48_hour_rule_enabled" :label="$t('settings.company.form.warning48HourRule')" />
                                <p>
                                    {{ $t('settings.company.form.warning48HourRule') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.transfer_norm_hours_enabled"
                                    @toggleSwitch="state.formCompany.transfer_norm_hours_enabled = !state.formCompany.transfer_norm_hours_enabled" :label="$t('settings.company.form.transferNormHours')" />
                                <p>
                                    {{ $t('settings.company.form.transferNormHours') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.is_sort_by_status"
                                    @toggleSwitch="state.formCompany.is_sort_by_status = !state.formCompany.is_sort_by_status" :label="$t('settings.company.form.isSortByStatus')" />
                                <p>
                                    {{ $t('settings.company.form.isSortByStatus') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.duty_schedule_default_sort === 'first_shift'"
                                    @toggleSwitch="state.formCompany.duty_schedule_default_sort = state.formCompany.duty_schedule_default_sort === 'first_shift' ? 'alphabetical' : 'first_shift'" :label="$t('settings.company.form.dutyScheduleSortFirstShift')" />
                                <p>
                                    {{ $t('settings.company.form.dutyScheduleSortFirstShift') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.compensatory_time_enabled"
                                    @toggleSwitch="state.formCompany.compensatory_time_enabled = !state.formCompany.compensatory_time_enabled" />
                                <p>
                                    {{ $t('settings.company.form.compensatoryTimeEnabled') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-start gap-x-2">
                                <FormSwitch :value="state.formCompany.payout_beyond_balance_enabled"
                                    @toggleSwitch="state.formCompany.payout_beyond_balance_enabled = !state.formCompany.payout_beyond_balance_enabled" :label="$t('settings.company.form.payoutBeyondBalance')" />
                                <div>
                                    <p>{{ $t('settings.company.form.payoutBeyondBalance') }}</p>
                                    <p class="text-xs text-gray-500">{{ $t('settings.company.form.payoutBeyondBalanceHint') }}</p>
                                </div>
                            </div>
                        </div>
                        <div v-if="isPro" class="space-y-1 flex items-center gap-x-2 mt-3">
                            <FormSwitch :value="state.formCompany.absence_counts_in_norm_hours_enabled"
                                @toggleSwitch="state.formCompany.absence_counts_in_norm_hours_enabled = !state.formCompany.absence_counts_in_norm_hours_enabled" :label="$t('settings.company.form.absenceCountsInNormHours')" />
                            <p>
                                {{ $t('settings.company.form.absenceCountsInNormHours') }}
                            </p>
                        </div>
                        <div v-else class="mt-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
                            <div class="flex items-center gap-x-2 text-gray-500">
                                <Icon name="ph:lock-simple" class="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                                <p class="font-medium">{{ $t('settings.company.form.absenceCountsInNormHours') }}</p>
                            </div>
                            <p class="text-xs text-gray-500 mt-1.5">{{ $t('settings.company.form.proFeatureHint') }}</p>
                            <button v-if="!isDesktopApp" type="button" @click="navigateTo('/settings/subscription')"
                                class="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                                <Icon name="ph:sparkle" class="w-3.5 h-3.5" aria-hidden="true" />
                                {{ $t('settings.company.form.upgradeToPro') }}
                            </button>
                        </div>
                        <div class="space-y-1 flex items-center gap-x-2 mt-3">
                            <FormSwitch :value="state.formCompany.holiday_non_sunday_hours_enabled"
                                @toggleSwitch="state.formCompany.holiday_non_sunday_hours_enabled = !state.formCompany.holiday_non_sunday_hours_enabled" :label="$t('settings.company.form.holidayNonSundayHours')" />
                            <p>
                                {{ $t('settings.company.form.holidayNonSundayHours') }}
                            </p>
                        </div>
                        <div v-if="state.formCompany.holiday_non_sunday_hours_enabled && state.options.holidayNames.length > 0"
                            class="ml-12 mt-1 space-y-2">
                            <p class="text-xs text-gray-500">{{ $t('settings.company.form.whichHolidaysCount') }}</p>
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-2 max-w-3xl">
                                <div v-for="name in state.options.holidayNames" :key="name"
                                    class="flex items-center justify-between gap-3">
                                    <span class="text-xs text-gray-700 capitalize truncate">{{ name }}</span>
                                    <div class="inline-flex rounded-lg border border-gray-200 overflow-hidden flex-shrink-0">
                                        <button type="button" v-for="opt in (['full', 'half', 'off'] as const)" :key="opt"
                                            @click="setHolidayState(name, opt)"
                                            :class="[
                                                'px-2.5 py-1 text-xxs font-medium transition-colors',
                                                holidayState(name) === opt
                                                    ? (opt === 'off' ? 'bg-red-50 text-red-600' : opt === 'half' ? 'bg-amber-50 text-amber-700' : 'bg-primary/10 text-primary')
                                                    : 'text-gray-400 hover:bg-gray-50'
                                            ]">
                                            {{ $t('settings.company.form.holidayState.' + opt) }}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div v-if="state.formCompany.holiday_non_sunday_hours_enabled" class="ml-12 mt-3 space-y-3">
                            <div class="space-y-1 max-w-xs">
                                <FormLabel for="holiday_deduction_hours"
                                    :label="$t('settings.company.form.holidayDeductionHours')" />
                                <FormNumberField id="holiday_deduction_hours" :min="0" :max="24" :step="0.1"
                                    :placeholder="$t('settings.company.form.holidayDeductionHours')"
                                    v-model="state.formCompany.holiday_deduction_hours" />
                                <p class="text-xs text-gray-500">
                                    {{ $t('settings.company.form.holidayDeductionHoursHint') }}
                                </p>
                                <FormError :error="state?.error?.errors?.holiday_deduction_hours?.[0]" />
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.holiday_worked_rule_enabled"
                                    @toggleSwitch="state.formCompany.holiday_worked_rule_enabled = !state.formCompany.holiday_worked_rule_enabled" :label="$t('settings.company.form.applySpecialWorkedHolidayRule')" />
                                <p>
                                    {{ $t('settings.company.form.applySpecialWorkedHolidayRule') }}
                                </p>
                            </div>
                            <div v-if="state.formCompany.holiday_worked_rule_enabled" class="ml-12 space-y-1 max-w-xs">
                                <FormSelect
                                    :options="[
                                        { value: 'no_deduction', label: $t('settings.company.form.workedHolidayRule.no_deduction') },
                                        { value: 'deduction_applies', label: $t('settings.company.form.workedHolidayRule.deduction_applies') },
                                        { value: 'custom', label: $t('settings.company.form.workedHolidayRule.custom') },
                                    ]"
                                    :appendToBody="true" :canDeselect="false" :canClear="false"
                                    v-model="state.formCompany.holiday_worked_rule" />
                            </div>
                        </div>
                        </div>
                        </div>

                        <div class="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                        <button type="button" @click="openSections.app = !openSections.app"
                            class="flex items-center gap-3 w-full px-5 py-3.5 text-left hover:bg-gray-50 transition-colors">
                            <span class="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 text-primary flex-shrink-0">
                                <Icon name="ph:device-mobile" class="w-5 h-5" />
                            </span>
                            <span class="font-semibold text-gray-800 text-sm">{{ $t('settings.company.form.groupApp') }}</span>
                            <span class="ml-auto flex items-center gap-3">
                                <span class="text-xs font-medium text-gray-400 tabular-nums">{{ appHiddenCount }} / {{ APP_HIDDEN_SWITCHES.length }}</span>
                                <Icon name="ph:caret-down" class="w-4 h-4 text-gray-400 transition-transform" :class="{ '-rotate-90': !openSections.app }" />
                            </span>
                        </button>
                        <div v-show="openSections.app" class="px-5 pb-5 pt-3 border-t border-gray-100">
                        <p class="text-xs text-gray-500 mb-3">{{ $t('settings.company.form.groupAppHint') }}.</p>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3">
                            <div v-for="item in APP_HIDDEN_SWITCHES" :key="item.key" class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany[item.key]"
                                        @toggleSwitch="state.formCompany[item.key] = !state.formCompany[item.key]" :label="$t(`settings.company.form.${item.label}`)" />
                                    <p>
                                        {{ $t(`settings.company.form.${item.label}`) }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t(`settings.company.form.${item.label}Hint`) }}.</p>
                            </div>
                        </div>
                        </div>
                        </div>

                        <div class="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                        <button type="button" @click="openSections.other = !openSections.other"
                            class="flex items-center gap-3 w-full px-5 py-3.5 text-left hover:bg-gray-50 transition-colors">
                            <span class="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10 text-primary flex-shrink-0">
                                <Icon name="ph:sliders-horizontal" class="w-5 h-5" />
                            </span>
                            <span class="font-semibold text-gray-800 text-sm">{{ $t('settings.company.form.groupOther') }}</span>
                            <span class="ml-auto flex items-center gap-3">
                                <span class="text-xs font-medium text-gray-400 tabular-nums">{{ otherCount + calendarNoteSwitchCount }} / {{ otherTotal }}</span>
                                <Icon name="ph:caret-down" class="w-4 h-4 text-gray-400 transition-transform" :class="{ '-rotate-90': !openSections.other }" />
                            </span>
                        </button>
                        <div v-show="openSections.other" class="px-5 pb-5 pt-3 border-t border-gray-100">
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3">
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.epikrise_enabled"
                                        @toggleSwitch="state.formCompany.epikrise_enabled = !state.formCompany.epikrise_enabled" :label="$t('epikrise.settings.enableLabel')" />
                                    <p>
                                        {{ $t('epikrise.settings.enableLabel') }}
                                    </p>
                                    <NuxtLink to="/settings/epikrise-templates"
                                        class="text-xs text-tertiary hover:text-tertiary-800"
                                        v-if="state.formCompany.epikrise_enabled && (isAtLeast('Admin') || can('manage_report_templates'))">
                                        ({{ $t('epikrise.settings.templatesLink') }})
                                    </NuxtLink>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('epikrise.settings.enableHint') }}</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.treatment_photos_enabled"
                                        @toggleSwitch="state.formCompany.treatment_photos_enabled = !state.formCompany.treatment_photos_enabled" :label="$t('treatmentPhotosSettings.enableLabel')" />
                                    <p>
                                        {{ $t('treatmentPhotosSettings.enableLabel') }}
                                    </p>
                                    <NuxtLink to="/settings/treatment-photo-milestones"
                                        class="text-xs text-tertiary hover:text-tertiary-800"
                                        v-if="state.formCompany.treatment_photos_enabled && isAtLeast('Admin')">
                                        ({{ $t('treatmentPhotosSettings.milestonesLink') }})
                                    </NuxtLink>
                                </div>
                                <p class="text-xs text-gray-500">{{ tt('treatmentPhotosSettings.enableHint') }}</p>
                            </div>
                            <!-- Roadmap #252: the forecast beside each day in the calendar and duty schedule. -->
                            <div class="space-y-1" data-testid="weather-settings">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.weather_enabled"
                                        @toggleSwitch="state.formCompany.weather_enabled = !state.formCompany.weather_enabled" :label="$t('weatherForecast.settingsEnable')" />
                                    <p>{{ $t('weatherForecast.settingsEnable') }}</p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('weatherForecast.settingsHint') }}</p>
                                <div v-if="state.formCompany.weather_enabled" class="mt-2 max-w-xl space-y-1">
                                    <p class="text-sm font-medium text-gray-900">{{ $t('weatherForecast.place') }}</p>
                                    <p class="text-xs text-gray-500">{{ $t('weatherForecast.placeHint') }}</p>
                                    <FormAddressAutocomplete id="company-weather-place" name="company-weather-place"
                                        :modelValue="state.formCompany.weather_place ?? ''"
                                        :coords="state.formCompany.weather_latitude !== null ? { lat: state.formCompany.weather_latitude, lng: state.formCompany.weather_longitude } : null"
                                        :showConfirmation="true"
                                        @update:modelValue="(value: string) => state.formCompany.weather_place = value"
                                        @select="(place: any) => { state.formCompany.weather_latitude = place.lat; state.formCompany.weather_longitude = place.lng }"
                                        @clear="state.formCompany.weather_latitude = null; state.formCompany.weather_longitude = null" />
                                    <p v-if="state.formCompany.weather_latitude === null" class="text-xs text-amber-700">
                                        {{ $t('weatherForecast.placeMissing') }}
                                    </p>
                                </div>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.quick_risk_assessment_enabled"
                                    @toggleSwitch="state.formCompany.quick_risk_assessment_enabled = !state.formCompany.quick_risk_assessment_enabled" :label="$t('settings.company.form.quickRiskAssessment')" />
                                <p>
                                    {{ $t('settings.company.form.quickRiskAssessment') }}
                                </p>
                                <NuxtLink to="/citizens/journal-form-config"
                                    class="text-xs text-tertiary hover:text-tertiary-800"
                                    v-if="isAtLeast('Admin') || can('update_form_field_config')">
                                    ({{ $t('journalFormConfig.navLabel') }})
                                </NuxtLink>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.one_journal_note_per_day_enabled"
                                    @toggleSwitch="state.formCompany.one_journal_note_per_day_enabled = !state.formCompany.one_journal_note_per_day_enabled" :label="$t('settings.company.form.oneJournalNotePerDay')" />
                                <p>
                                    {{ $t('settings.company.form.oneJournalNotePerDay') }}
                                </p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.show_citizenone_attribution"
                                        @toggleSwitch="state.formCompany.show_citizenone_attribution = !state.formCompany.show_citizenone_attribution"
                                        :label="$t('citizenoneAttribution.setting')" />
                                    <p>{{ $t('citizenoneAttribution.setting') }}</p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('citizenoneAttribution.settingHint') }}</p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.register_transport_enabled"
                                    @toggleSwitch="state.formCompany.register_transport_enabled = !state.formCompany.register_transport_enabled" :label="$t('settings.company.form.registerTransport')" />
                                <p>
                                    {{ $t('settings.company.form.registerTransport') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.social_og_boligstyrelsen"
                                    label="Social- og Boligstyrelsen"
                                    @toggleSwitch="state.formCompany.social_og_boligstyrelsen = !state.formCompany.social_og_boligstyrelsen" />
                                <p>
                                    Social- og Boligstyrelsen
                                </p>
                            </div>
                            <!-- The red "Report use of force" block on the journal page. Off for a company that never
                                 uses force, e.g. a clinic; the dental industry never sees it at all. -->
                            <div class="space-y-1 flex items-start gap-x-2" data-testid="use-of-force-switch"
                                v-if="userStore.getUser?.industry !== 'Dentists and dental hygienists'">
                                <FormSwitch :value="state.formCompany.use_of_force_enabled"
                                    :label="$t('settings.company.form.useOfForceInJournal')"
                                    @toggleSwitch="state.formCompany.use_of_force_enabled = !state.formCompany.use_of_force_enabled" />
                                <div>
                                    <p>{{ $t('settings.company.form.useOfForceInJournal') }}</p>
                                    <p class="text-xs text-gray-500">{{ $t('settings.company.form.useOfForceInJournalHelp') }}</p>
                                </div>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.missing_note_reminder_enabled"
                                    @toggleSwitch="state.formCompany.missing_note_reminder_enabled = !state.formCompany.missing_note_reminder_enabled" :label="$t('settings.company.form.missingNoteReminder')" />
                                <p>
                                    {{ $t('settings.company.form.missingNoteReminder') }}
                                </p>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.booking_note_notifications_enabled"
                                    @toggleSwitch="state.formCompany.booking_note_notifications_enabled = !state.formCompany.booking_note_notifications_enabled" :label="$t('settings.company.form.bookingNoteNotifications')" />
                                <p>
                                    {{ $t('settings.company.form.bookingNoteNotifications') }}
                                </p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.calendar_note_required_enabled"
                                        @toggleSwitch="state.formCompany.calendar_note_required_enabled = !state.formCompany.calendar_note_required_enabled" :label="$t('settings.company.form.calendarNoteRequired')" />
                                    <p>
                                        {{ $t('settings.company.form.calendarNoteRequired') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.calendarNoteRequiredHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.missing_note_coordinator_reminder_enabled"
                                        @toggleSwitch="state.formCompany.missing_note_coordinator_reminder_enabled = !state.formCompany.missing_note_coordinator_reminder_enabled" :label="$t('settings.company.form.missingNoteCoordinatorReminder')" />
                                    <p>
                                        {{ $t('settings.company.form.missingNoteCoordinatorReminder') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.missingNoteCoordinatorReminderHint') }}.</p>
                                <!-- When the note is due: 24 or 48 hours after the visit. -->
                                <div v-if="state.formCompany.missing_note_coordinator_reminder_enabled" class="max-w-xs pt-1">
                                    <FormLabel for="missing_note_deadline_hours" :label="$t('settings.company.form.missingNoteDeadline')" />
                                    <FormSelect id="missing_note_deadline_hours" v-model="state.formCompany.missing_note_deadline_hours"
                                        :options="[{ value: 24, label: $t('settings.company.form.missingNoteDeadlineHours', { hours: 24 }) }, { value: 48, label: $t('settings.company.form.missingNoteDeadlineHours', { hours: 48 }) }]"
                                        :searchable="false" :canClear="false" />
                                </div>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.certificate_reminder_all_recipients_enabled"
                                    @toggleSwitch="state.formCompany.certificate_reminder_all_recipients_enabled = !state.formCompany.certificate_reminder_all_recipients_enabled" :label="$t('settings.company.form.certificateReminderAllRecipients')" />
                                <p>
                                    {{ $t('settings.company.form.certificateReminderAllRecipients') }}
                                </p>
                            </div>
                            <!-- Certificate and CV reminders: a copy of every reminder mail to a shared
                                 mailbox, and CV reminders after a number of months (empty: off).
                                 An Admin's call; the backend ignores them from anyone else. -->
                            <!-- Employment statuses nobody is reminded about (AW-2026-12103). -->
                            <div v-if="isAtLeast('Admin')" class="space-y-1 max-w-2xl">
                                <FormLabel for="certificate_reminder_skip_statuses"
                                    :label="$t('settings.company.form.certificateReminderSkip')" />
                                <div id="certificate_reminder_skip_statuses" class="flex flex-wrap gap-x-5 gap-y-2 pt-1">
                                    <label v-for="status in CERTIFICATE_SKIP_STATUSES" :key="status"
                                        class="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                                        <input type="checkbox" class="rounded border-gray-300 text-primary focus:ring-primary"
                                            :value="status" v-model="state.formCompany.certificate_reminder_skip_statuses" />
                                        {{ $t(`settings.company.form.certificateReminderSkipStatuses.${status}`) }}
                                    </label>
                                </div>
                                <p class="text-xs text-[#8891A4]">{{ $t('settings.company.form.certificateReminderSkipHelp') }}</p>
                                <FormError :error="state?.error?.errors?.certificate_reminder_skip_statuses?.[0]" />
                            </div>
                            <div v-if="isAtLeast('Admin')" class="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl">
                                <div class="space-y-1">
                                    <FormLabel for="certificate_reminder_email"
                                        :label="$t('settings.company.form.certificateReminderEmail')" />
                                    <FormTextField id="certificate_reminder_email" name="certificate_reminder_email"
                                        :placeholder="$t('settings.company.form.certificateReminderEmail')"
                                        v-model="state.formCompany.certificate_reminder_email" />
                                    <p class="text-xs text-[#8891A4]">
                                        {{ $t('settings.company.form.certificateReminderEmailHelp') }}
                                    </p>
                                    <FormError :error="state?.error?.errors?.certificate_reminder_email?.[0]" />
                                </div>
                                <div class="space-y-1">
                                    <FormLabel for="cv_reminder_months"
                                        :label="$t('settings.company.form.cvReminderMonths')" />
                                    <!-- No :min here: FormNumberField turns an empty value into the
                                         minimum, and empty means no CV reminders. The backend refuses 0. -->
                                    <FormNumberField id="cv_reminder_months" name="cv_reminder_months"
                                        :placeholder="$t('settings.company.form.cvReminderMonths')"
                                        v-model="state.formCompany.cv_reminder_months" />
                                    <p class="text-xs text-[#8891A4]">
                                        {{ $t('settings.company.form.cvReminderMonthsHelp') }}
                                    </p>
                                    <FormError :error="state?.error?.errors?.cv_reminder_months?.[0]" />
                                </div>
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.calendar_done_creates_care_hours_enabled"
                                    @toggleSwitch="state.formCompany.calendar_done_creates_care_hours_enabled = !state.formCompany.calendar_done_creates_care_hours_enabled" :label="$t('settings.company.form.calendarDoneCreatesCareHours')" />
                                <p>
                                    {{ $t('settings.company.form.calendarDoneCreatesCareHours') }}
                                </p>
                            </div>
                            <!-- AW-2026-11013: staff meetings and supervision paid as salary. Only where the company has hour types. -->
                            <div v-if="workTimeHourTypeOptions.length > 0" class="space-y-1" data-testid="work-time-hour-type">
                                <FormLabel for="work_time_hour_type_uuid"
                                    :label="$t('settings.company.form.workTimeHourType')" />
                                <div class="max-w-md">
                                    <FormSelect id="work_time_hour_type_uuid" :options="workTimeHourTypeOptions"
                                        :searchable="false" :canClear="true" :canDeselect="true"
                                        :placeholder="$t('settings.company.form.workTimeHourTypeNone')"
                                        v-model="state.formCompany.work_time_hour_type_uuid" />
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.workTimeHourTypeHint') }}</p>
                                <FormError :error="state?.error?.errors?.work_time_hour_type_uuid?.[0]" />
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.care_hour_payroll_lock_enabled"
                                        @toggleSwitch="state.formCompany.care_hour_payroll_lock_enabled = !state.formCompany.care_hour_payroll_lock_enabled" :label="$t('settings.company.form.careHourPayrollLock')" />
                                    <p>
                                        {{ $t('settings.company.form.careHourPayrollLock') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.careHourPayrollLockHint') }}.</p>
                                <!-- Also under Time Logs -> Intervention Hours. Shown once the switch is saved on. -->
                                <FormButton type="button" buttonStyle="action" buttonSize="xs" class="w-fit"
                                    v-if="userStore.getUser?.company?.care_hour_payroll_lock_enabled === true"
                                    @click="isPayrollMonthsOpen = true">
                                    <Icon name="ph:lock" class="size-4" aria-hidden="true" />
                                    {{ $t('timeLogs.payrollMonths.button') }}
                                </FormButton>
                                <ModulesUserSettingsTimeLogsPayrollMonthsModal
                                    v-if="userStore.getUser?.company?.care_hour_payroll_lock_enabled === true"
                                    :isModalOpen="isPayrollMonthsOpen" @close="isPayrollMonthsOpen = false" />
                            </div>
                            <div class="space-y-1 flex items-center gap-x-2">
                                <FormSwitch :value="state.formCompany.citizen_calendar_shift_enabled"
                                    @toggleSwitch="state.formCompany.citizen_calendar_shift_enabled = !state.formCompany.citizen_calendar_shift_enabled" :label="$t('settings.company.form.citizenCalendarShift')" />
                                <p>
                                    {{ $t('settings.company.form.citizenCalendarShift') }}
                                </p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.hide_citizen_rates_from_staff_enabled"
                                        @toggleSwitch="state.formCompany.hide_citizen_rates_from_staff_enabled = !state.formCompany.hide_citizen_rates_from_staff_enabled" :label="$t('settings.company.form.hideCitizenRatesFromStaff')" />
                                    <p>
                                        {{ $t('settings.company.form.hideCitizenRatesFromStaff') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.hideCitizenRatesFromStaffHint') }}.</p>
                            </div>
                            <!-- Leave, extra hours and compensatory time requests to the employee's
                                 nærmeste leder (HR details), Memox 18/11 (App\Support\RequestApprovers). -->
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.requests_to_manager_enabled"
                                        @toggleSwitch="state.formCompany.requests_to_manager_enabled = !state.formCompany.requests_to_manager_enabled" :label="$t('settings.company.form.requestsToManager')" />
                                    <p>
                                        {{ $t('settings.company.form.requestsToManager') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.requestsToManagerHint') }}</p>
                            </div>
                            <!-- Automatic, consecutive intervention numbers (Memox 18/11, App\Support\CaseNumberSequence). -->
                            <div class="space-y-2">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.case_number_auto_enabled"
                                        @toggleSwitch="state.formCompany.case_number_auto_enabled = !state.formCompany.case_number_auto_enabled" :label="$t('settings.company.form.caseNumberAuto')" />
                                    <p>
                                        {{ $t('settings.company.form.caseNumberAuto') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.caseNumberAutoHint') }}</p>
                                <div v-if="state.formCompany.case_number_auto_enabled" class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
                                    <div class="space-y-1">
                                        <FormLabel for="case_number_next" :label="$t('settings.company.form.caseNumberNext')" />
                                        <input id="case_number_next" type="number" min="1" step="1"
                                            v-model.number="state.formCompany.case_number_next"
                                            class="block w-full rounded-md border-0 py-1.5 text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 focus:ring-2 focus:ring-inset focus:ring-primary text-sm" />
                                        <FormError :error="state.error?.errors?.case_number_next?.[0]" />
                                    </div>
                                    <div class="space-y-1">
                                        <FormLabel for="case_number_auto_from" :label="$t('settings.company.form.caseNumberFrom')" />
                                        <FormDateField id="case_number_auto_from" name="case_number_auto_from"
                                            :placeholder="$t('settings.company.form.caseNumberFrom')"
                                            v-model="state.formCompany.case_number_auto_from" />
                                        <FormError :error="state.error?.errors?.case_number_auto_from?.[0]" />
                                    </div>
                                </div>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.auto_ai_for_new_employees"
                                        @toggleSwitch="state.formCompany.auto_ai_for_new_employees = !state.formCompany.auto_ai_for_new_employees" :label="$t('settings.company.form.autoAiForNewEmployees')" />
                                    <p>
                                        {{ $t('settings.company.form.autoAiForNewEmployees') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.autoAiForNewEmployeesHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.calendar_subscriptions_enabled"
                                        @toggleSwitch="state.formCompany.calendar_subscriptions_enabled = !state.formCompany.calendar_subscriptions_enabled" :label="$t('settings.company.form.calendarSubscriptions')" />
                                    <p>
                                        {{ $t('settings.company.form.calendarSubscriptions') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.calendarSubscriptionsHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.schedule_registers_care_hours_enabled"
                                        @toggleSwitch="state.formCompany.schedule_registers_care_hours_enabled = !state.formCompany.schedule_registers_care_hours_enabled" :label="$t('settings.company.form.scheduleRegistersCareHours')" />
                                    <p>
                                        {{ $t('settings.company.form.scheduleRegistersCareHours') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.scheduleRegistersCareHoursHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.calendar_events_owner_only"
                                        @toggleSwitch="state.formCompany.calendar_events_owner_only = !state.formCompany.calendar_events_owner_only" :label="$t('settings.company.form.calendarEventsOwnerOnly')" />
                                    <p>
                                        {{ $t('settings.company.form.calendarEventsOwnerOnly') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.calendarEventsOwnerOnlyHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.match_includes_do_not_contact"
                                        @toggleSwitch="state.formCompany.match_includes_do_not_contact = !state.formCompany.match_includes_do_not_contact" :label="$t('settings.company.form.matchIncludesDoNotContact')" />
                                    <p>
                                        {{ $t('settings.company.form.matchIncludesDoNotContact') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.matchIncludesDoNotContactHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.assign_citizens_include_archived"
                                        @toggleSwitch="state.formCompany.assign_citizens_include_archived = !state.formCompany.assign_citizens_include_archived" :label="$t('settings.company.form.assignCitizensIncludeArchived')" />
                                    <p>
                                        {{ $t('settings.company.form.assignCitizensIncludeArchived') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.assignCitizensIncludeArchivedHint') }}.</p>
                            </div>
                            <!-- The documents that hold a consultant's match up. One left out still shows as missing. -->
                            <div class="space-y-1">
                                <p>{{ $t('settings.company.form.matchRequiredDocuments') }}</p>
                                <div class="flex flex-wrap gap-x-4 gap-y-1">
                                    <div v-for="type in matchDocumentTypes" :key="type" class="flex cursor-pointer items-center gap-2"
                                        @click="toggleMatchDocument(type)">
                                        <FormCheckbox :value="state.formCompany.match_required_documents.includes(type)" />
                                        <span class="text-sm">{{ $t(`consultantProfile.documentTypes.${type}`) }}</span>
                                    </div>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.matchRequiredDocumentsHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.patient_forms_tab_hidden"
                                        @toggleSwitch="state.formCompany.patient_forms_tab_hidden = !state.formCompany.patient_forms_tab_hidden" :label="$t('settings.company.form.hidePatientFormsTab')" />
                                    <p>
                                        {{ $t('settings.company.form.hidePatientFormsTab') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.hidePatientFormsTabHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.care_hour_types_enabled"
                                        @toggleSwitch="state.formCompany.care_hour_types_enabled = !state.formCompany.care_hour_types_enabled" :label="$t('settings.company.form.careHourTypes')" />
                                    <p>
                                        {{ $t('settings.company.form.careHourTypes') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.careHourTypesHint') }}.</p>
                            </div>
                            <!-- Hours are only rejected, never deleted: Slet is gone everywhere (AW-2026-10319). -->
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.care_hours_delete_disabled"
                                        @toggleSwitch="state.formCompany.care_hours_delete_disabled = !state.formCompany.care_hours_delete_disabled" :label="$t('settings.company.form.careHoursDeleteDisabled')" />
                                    <p>
                                        {{ $t('settings.company.form.careHoursDeleteDisabled') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.careHoursDeleteDisabledHint') }}</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.contact_weekly_hours_enabled"
                                        @toggleSwitch="state.formCompany.contact_weekly_hours_enabled = !state.formCompany.contact_weekly_hours_enabled" :label="$t('settings.company.form.contactWeeklyHours')" />
                                    <p>
                                        {{ $t('settings.company.form.contactWeeklyHours') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.contactWeeklyHoursHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.registration_mileage_requires_transport_enabled"
                                        @toggleSwitch="state.formCompany.registration_mileage_requires_transport_enabled = !state.formCompany.registration_mileage_requires_transport_enabled" :label="$t('settings.company.form.mileageRequiresTransport')" />
                                    <p>
                                        {{ $t('settings.company.form.mileageRequiresTransport') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.mileageRequiresTransportHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.registration_mileage_per_indsats_enabled"
                                        @toggleSwitch="state.formCompany.registration_mileage_per_indsats_enabled = !state.formCompany.registration_mileage_per_indsats_enabled" :label="$t('settings.company.form.mileagePerIndsats')" />
                                    <p>
                                        {{ $t('settings.company.form.mileagePerIndsats') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.mileagePerIndsatsHint') }}.</p>
                            </div>
                            <div class="space-y-1">
                                <div class="flex items-center gap-x-2">
                                    <FormSwitch :value="state.formCompany.expense_citizen_required_enabled"
                                        @toggleSwitch="state.formCompany.expense_citizen_required_enabled = !state.formCompany.expense_citizen_required_enabled" :label="$t('settings.company.form.expenseCitizenRequired')" />
                                    <p>
                                        {{ $t('settings.company.form.expenseCitizenRequired') }}
                                    </p>
                                </div>
                                <p class="text-xs text-gray-500">{{ $t('settings.company.form.expenseCitizenRequiredHint') }}.</p>
                            </div>
                        </div>
                        </div>
                        </div>
                        </div>

                    </div>

                    <div v-if="isAtLeast('Admin')" class="mt-6 border-t border-gray-200 pt-6 space-y-4">
                        <h3 class="text-sm font-semibold text-gray-700">{{ $t('trustedMailDomains.title') }}</h3>
                        <p class="text-xs text-gray-500">{{ $t('trustedMailDomains.settingsHint') }}</p>
                        <div>
                            <FormButton type="button" buttonStyle="action" @click="navigateTo('/settings/trusted-mail-domains')">
                                {{ $t('trustedMailDomains.manage') }}
                            </FormButton>
                        </div>
                    </div>

                    <div class="mt-6 border-t border-gray-200 pt-6 space-y-4">
                        <h3 class="text-sm font-semibold text-gray-700">{{ $t('settings.company.form.ipRestriction') }}</h3>
                        <div class="space-y-1 flex items-center gap-x-2">
                            <FormSwitch :value="state.formCompany.is_ip_restriction_enabled"
                                @toggleSwitch="state.formCompany.is_ip_restriction_enabled = !state.formCompany.is_ip_restriction_enabled" :label="$t('settings.company.form.enableIpRestriction')" />
                            <p>{{ $t('settings.company.form.enableIpRestriction') }}</p>
                        </div>
                        <p class="text-xs text-gray-500">{{ $t('settings.company.form.restrictionAdminsExempt') }}</p>
                        <template v-if="state.formCompany.is_ip_restriction_enabled">
                            <div class="space-y-1 max-w-xs">
                                <FormLabel :label="$t('settings.company.form.ipRestrictionAction')" />
                                <FormSelect
                                    :options="[{ value: 'block', label: $t('settings.company.form.actionBlock') }, { value: 'otp', label: $t('settings.company.form.actionOtp') }]"
                                    v-model="state.formCompany.ip_restriction_action" />
                            </div>
                            <div>
                                <FormButton type="button" buttonStyle="action" @click="navigateTo('/settings/ip-restrictions')">
                                    {{ $t('settings.company.form.manageIpWhitelist') }}
                                </FormButton>
                            </div>
                        </template>
                    </div>

                    <div class="mt-6 border-t border-gray-200 pt-6 space-y-4">
                        <h3 class="text-sm font-semibold text-gray-700">{{ $t('settings.company.form.deviceRestriction') }}</h3>
                        <div class="space-y-1 flex items-center gap-x-2">
                            <FormSwitch :value="state.formCompany.is_device_restriction_enabled"
                                @toggleSwitch="state.formCompany.is_device_restriction_enabled = !state.formCompany.is_device_restriction_enabled" :label="$t('settings.company.form.enableDeviceRestriction')" />
                            <p>{{ $t('settings.company.form.enableDeviceRestriction') }}</p>
                        </div>
                        <p class="text-xs text-gray-500">{{ $t('settings.company.form.restrictionAdminsExempt') }}</p>
                        <template v-if="state.formCompany.is_device_restriction_enabled">
                            <div class="space-y-1 max-w-xs">
                                <FormLabel :label="$t('settings.company.form.deviceRestrictionAction')" />
                                <FormSelect
                                    :options="[{ value: 'block', label: $t('settings.company.form.actionBlock') }, { value: 'otp', label: $t('settings.company.form.actionOtp') }]"
                                    v-model="state.formCompany.device_restriction_action" />
                                <p class="text-xs text-gray-500">
                                    {{ state.formCompany.device_restriction_action === 'otp'
                                        ? $t('settings.company.form.deviceActionOtpHelp')
                                        : $t('settings.company.form.deviceActionBlockHelp') }}
                                </p>
                            </div>
                            <div>
                                <FormButton type="button" buttonStyle="action" @click="navigateTo('/settings/approved-devices')">
                                    {{ $t('settings.company.form.manageApprovedDevices') }}
                                </FormButton>
                            </div>
                        </template>
                    </div>

                    <div class="mt-6">
                        <FormButton type="submit" buttonStyle="primary" class="w-full">
                            {{ $t('save') }}
                        </FormButton>
                    </div>
                </form>

                <ModulesUserSettingsCompanyModules v-if="isAtLeast('Admin')" />

                <ModulesUserSettingsCompanySso v-if="isAtLeast('Admin')" />
            </LoadingSpinner>
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { useVuelidate } from "@vuelidate/core"
import { required, helpers } from '@vuelidate/validators'
import { userService } from "@/components/api/user/UserService";
import { regionService } from '@/components/api/user/RegionService'
import { municipalityService } from '@/components/api/user/MunicipalityService'
import { citizenDisplayService } from '@/components/api/user/CitizenDisplayService'
import { roleService } from '@/components/api/user/RoleService'
import { surveyService } from '@/components/api/user/SurveyService'
import { socialWelfareService } from '@/components/api/user/SocialWelfareService'
import { usePermissions } from '@/composables/usePermissions'
import { useTerminology } from '@/composables/useTerminology'
import { useUserStore } from '@/store/user'
import { useCompanyStore } from '@/store/company'
import { useAlert } from '@/composables/alert'
import { useI18n } from "vue-i18n"
import type { Error } from '@/types'
import { clearWeatherCache } from '@/composables/useWeather'
import { weatherPlaceParams } from '@/utils/weather'

const isDesktopApp = useIsDesktopApp()

// Saving the company is for its Admins; the API refuses everyone else too.
definePageMeta({ middleware: 'require-admin' })

const runtimeConfig = useRuntimeConfig()
const userStore = useUserStore()
// Payroll months, opened under the "Close months for payroll" switch.
const isPayrollMonthsOpen = ref(false)
// Counting absence toward norm hours is a Pro-plan feature.
const isPro = computed(() => !!(userStore.getUser as any)?.is_pro)
// Inquiry pipeline (kanban) is a licensed app - the toggle only makes sense,
// and only persists, for a company that already has it (see CompanyResource's
// inquiry_pipeline_activated vs inquiry_pipeline_enabled split on the backend).
const hasInquiryPipelineApp = computed(() => !!(userStore.getUser as any)?.company?.inquiry_pipeline_activated)
// Collapsible (accordion) open-state for the grouped toggle sections (default all open).
const openSections = reactive({ access: true, communication: true, portals: true, plans: true, medicine: true, schedule: true, app: true, other: true })

// Parts of the staff app the company can hide (Company::APP_HIDDEN_SWITCHES in
// the backend). All off, so the app looks the same until an Admin turns one on.
const APP_HIDDEN_SWITCHES = [
    { key: 'app_risk_badge_hidden', label: 'hideAppRiskBadge' },
    { key: 'app_children_hidden', label: 'hideAppChildren' },
    { key: 'app_check_in_card_hidden', label: 'hideAppCheckInCard' },
    { key: 'app_report_card_hidden', label: 'hideAppReportCard' },
    { key: 'app_driving_hidden', label: 'hideAppDriving' },
    { key: 'app_procedures_hidden', label: 'hideAppProcedures' },
    { key: 'app_statistics_hidden', label: 'hideAppStatistics' },
] as const
const appHiddenCount = computed(() => APP_HIDDEN_SWITCHES.filter((item) => state.formCompany[item.key]).length)
// Count of enabled toggles per group, for the header count chips (default-safe via filter(Boolean)).
// Sections each external audience can open in its portal. Mirrors
// PortalVisibilityService::SECTIONS on the backend.
// The patient portal is the patient-access app, so its switches are offered to
// every company that has it - not only dental clinics, which left a clinic of
// any other industry unable to switch a patient section off.
const portalAudiences = computed(() => {
    const audiences = [
        {
            key: 'relative',
            label: 'settings.company.form.portalAudienceRelative',
            sections: [
                { key: 'journals', label: 'settings.company.form.portalSectionJournals' },
                { key: 'documents', label: 'settings.company.form.portalSectionDocuments' },
                { key: 'messages', label: 'settings.company.form.portalSectionMessages' },
            ],
        },
        {
            key: 'third_party',
            label: 'settings.company.form.portalAudienceThirdParty',
            sections: [
                { key: 'messages', label: 'settings.company.form.portalSectionMessages' },
            ],
        },
        {
            key: 'citizen',
            label: 'settings.company.form.portalAudienceCitizen',
            sections: [
                { key: 'overview', label: 'settings.company.form.portalSectionOverview' },
                { key: 'duty_schedules', label: 'settings.company.form.portalSectionDutySchedules' },
                { key: 'calendar', label: 'settings.company.form.portalSectionCalendar' },
                { key: 'surveys', label: 'settings.company.form.portalSectionSurveys' },
                { key: 'protocols', label: 'settings.company.form.portalSectionProtocols' },
                { key: 'messages', label: 'settings.company.form.portalSectionMessages' },
            ],
        },
    ] as any[]

    if ((userStore.getUser as any)?.company?.patient_access_activated) {
        audiences.push({
            key: 'patient',
            label: 'settings.company.form.portalAudiencePatient',
            sections: [
                { key: 'overview', label: 'settings.company.form.portalSectionOverview' },
                { key: 'appointments', label: 'settings.company.form.portalSectionAppointments' },
                { key: 'calendar', label: 'settings.company.form.portalSectionCalendar' },
                { key: 'booking', label: 'settings.company.form.portalSectionBooking' },
                { key: 'booking_home_shortcut', label: 'settings.company.form.portalSectionBookingHomeShortcut' },
                { key: 'messages', label: 'settings.company.form.portalSectionMessages' },
                { key: 'journals', label: 'settings.company.form.portalSectionJournals' },
                { key: 'surveys', label: 'settings.company.form.portalSectionSurveys' },
                { key: 'documents', label: 'settings.company.form.portalSectionDocuments' },
                { key: 'forms', label: 'settings.company.form.portalSectionForms' },
                { key: 'price_estimates', label: 'settings.company.form.portalSectionPriceEstimates' },
                { key: 'prescriptions', label: 'settings.company.form.portalSectionPrescriptions' },
                { key: 'support', label: 'settings.company.form.portalSectionSupport' },
            ],
        })
    }

    return audiences
})

// Switches that change what the app shows, not what the portal exposes, matching PortalVisibilityService::LAYOUT_ONLY.
// They stay out of the counter and the "open right now" summary, which are about who can see records.
const LAYOUT_ONLY_SECTIONS: Record<string, string[]> = { patient: ['booking_home_shortcut'] }

function accessSections(audience: any) {
    return audience.sections.filter((section: any) => !(LAYOUT_ONLY_SECTIONS[audience.key] ?? []).includes(section.key))
}

const totalSectionCount = computed(() => portalAudiences.value.reduce((total: number, audience: any) => total + accessSections(audience).length, 0))

// Sections that start hidden until an admin turns them on, matching PortalVisibilityService::HIDDEN_UNTIL_ENABLED.
const HIDDEN_UNTIL_ENABLED: Record<string, string[]> = { citizen: ['calendar'], patient: ['prescriptions'] }

// An unset section means visible, matching the backend default - except the ones above.
function isSectionVisible(audience: string, section: string) {
    const value = state.formCompany.portal_visibility?.[audience]?.[section]
    if (value === undefined || value === null) return !(HIDDEN_UNTIL_ENABLED[audience] ?? []).includes(section)
    return value !== false
}

// The "Book a time" row on the patient app's start page only means something while online booking is open, so
// its switch is greyed out (showing what is stored) while booking is off.
function isSectionDisabled(audience: string, section: string) {
    return audience === 'patient' && section === 'booking_home_shortcut' && !isSectionVisible('patient', 'booking')
}

// Switches that only move a shortcut and expose no records, so opening them needs no confirmation.
const NO_CONFIRMATION_SECTIONS = ['booking_home_shortcut']

// Opening a section exposes records to people outside the organization, so it
// takes an explicit confirmation. Closing one needs none.
const portalConfirm = reactive({ isOpen: false, audience: '', section: '' })

// Turning "Borger på en vagt giver indsatstimer" off also deletes the hours the
// duty schedule already made, so the planner confirms before it is saved.
const careHoursConfirm = reactive({ isOpen: false, confirmed: false })
const careHoursSwitchWasOn = computed(() => (userStore.getUser as any)?.company?.schedule_registers_care_hours_enabled !== false)

function confirmCareHoursRemoval() {
    careHoursConfirm.isOpen = false
    careHoursConfirm.confirmed = true
    submitForm()
}

const portalPreview = reactive({ isOpen: false, audience: '', label: '', visibility: {} as any })

function openPortalPreview(audienceKey: string) {
    const audience = portalAudiences.value.find((item: any) => item.key === audienceKey)

    portalPreview.audience = audienceKey
    portalPreview.label = audience ? t(audience.label) : ''
    // Snapshot the switches as they look right now, including unsaved edits.
    portalPreview.visibility = Object.fromEntries(
        (audience?.sections ?? []).map((section) => [section.key, isSectionVisible(audienceKey, section.key)])
    )
    portalPreview.isOpen = true
}

const portalConfirmMessage = computed(() => {
    if (!portalConfirm.audience) return ''

    const audience = portalAudiences.value.find((item: any) => item.key === portalConfirm.audience)
    const section = audience?.sections.find((item) => item.key === portalConfirm.section)

    return t('settings.company.form.portalAccessConfirmMessage', {
        audience: audience ? t(audience.label) : '',
        section: section ? t(section.label) : '',
    })
})

function setSection(audience: string, section: string, isVisible: boolean) {
    if (!state.formCompany.portal_visibility[audience]) {
        state.formCompany.portal_visibility[audience] = {}
    }
    state.formCompany.portal_visibility[audience][section] = isVisible
}

function toggleSection(audience: string, section: string) {
    if (isSectionDisabled(audience, section)) return

    if (isSectionVisible(audience, section)) {
        setSection(audience, section, false)

        return
    }

    if (NO_CONFIRMATION_SECTIONS.includes(section)) {
        setSection(audience, section, true)

        return
    }

    portalConfirm.audience = audience
    portalConfirm.section = section
    portalConfirm.isOpen = true
}

function confirmOpenSection() {
    setSection(portalConfirm.audience, portalConfirm.section, true)
    portalConfirm.audience = ''
    portalConfirm.section = ''
}

const openSummary = computed(() => portalAudiences.value.flatMap((audience: any) => {
    const open = accessSections(audience).filter((section: any) => isSectionVisible(audience.key, section.key))

    return open.length ? [`${t(audience.label)}: ${open.map((section: any) => t(section.label)).join(', ')}`] : []
}))

const visibleSectionCount = computed(() => portalAudiences.value.reduce((total: number, audience: any) =>
    total + accessSections(audience).filter((section: any) => isSectionVisible(audience.key, section.key)).length, 0))

const accessCount = computed(() => [state.formCompany.is_2fa_enabled, state.formCompany.change_password_enabled].filter(Boolean).length)
const dischargeNotificationOptions = computed(() => [14, 21, 28, 30].map((value) => ({
    value,
    label: value === 30 ? t('settings.company.form.dischargeNotificationThirtyDays') : t('settings.company.form.dischargeNotificationWeeks', { weeks: value / 7 }),
})))

const birthdayNotificationOptions = computed(() => ['all', 'staff', 'citizens', 'off'].map((value) => ({
    value,
    label: t(`settings.company.form.birthdayNotificationOptions.${value}`),
})))

const calendarBirthdayOptions = computed(() => ['off', 'all', 'staff', 'citizens'].map((value) => ({
    value,
    label: t(`settings.company.form.calendarBirthdayOptions.${value}`),
})))

const communicationCount = computed(() => [state.formCompany.group_chat_enabled, state.formCompany.checkin_enabled, state.formCompany.intervention_checkin_enabled, state.formCompany.relative_chat_enabled, state.formCompany.chat_cpr_warning_enabled].filter(Boolean).length)
const medicineSwitches = computed(() => [state.formCompany.medicine_stats_hidden, state.formCompany.medicine_alarm_banners_hidden, state.formCompany.medicine_qr_code_hidden, state.formCompany.medicine_fields_optional, state.formCompany.medicine_reminders_citizen_shifts_only])
const medicineCount = computed(() => medicineSwitches.value.filter(Boolean).length)
const plansCount = computed(() => [
    state.formCompany.plans_enabled,
    state.formCompany.goals_enabled,
    state.formCompany.subgoals_enabled,
    state.formCompany.edit_plans_enabled,
    state.formCompany.edit_goals_enabled,
    state.formCompany.edit_subgoals_enabled,
].filter(Boolean).length)
const scheduleCount = computed(() => [state.formCompany.is_lock_past_schedules, state.formCompany.warning_13_hour_shift_enabled, state.formCompany.warning_11_hour_rest_enabled, state.formCompany.warning_48_hour_rule_enabled, state.formCompany.transfer_norm_hours_enabled, state.formCompany.is_sort_by_status, state.formCompany.duty_schedule_default_sort === 'first_shift', state.formCompany.absence_counts_in_norm_hours_enabled, state.formCompany.holiday_non_sunday_hours_enabled, state.formCompany.compensatory_time_enabled, state.formCompany.payout_beyond_balance_enabled, state.formCompany.holiday_worked_rule_enabled].filter(Boolean).length)
// The documents that can hold a consultant's match up (ConsultantReadiness::MATCH_DOCUMENTS).
const matchDocumentTypes = ['child_protection_certificate', 'criminal_record', 'cv', 'education', 'employment_contract', 'drivers_license']
// Ticked when the company has not chosen (ConsultantReadiness::DEFAULT_MATCH_DOCUMENTS).
const defaultMatchDocumentTypes = ['child_protection_certificate', 'cv', 'education', 'employment_contract', 'drivers_license']

function toggleMatchDocument(type: string) {
    const chosen = state.formCompany.match_required_documents
    state.formCompany.match_required_documents = chosen.includes(type) ? chosen.filter((t: string) => t !== type) : [...chosen, type]
}

const CERTIFICATE_SKIP_STATUSES = ['permanent', 'temporary', 'substitute', 'consultant', 'hourly']

const otherSwitches = computed(() => [state.formCompany.quick_risk_assessment_enabled, state.formCompany.one_journal_note_per_day_enabled, state.formCompany.register_transport_enabled, state.formCompany.social_og_boligstyrelsen, state.formCompany.missing_note_reminder_enabled, state.formCompany.booking_note_notifications_enabled, state.formCompany.certificate_reminder_all_recipients_enabled, state.formCompany.calendar_done_creates_care_hours_enabled, state.formCompany.care_hour_payroll_lock_enabled, state.formCompany.citizen_calendar_shift_enabled, state.formCompany.hide_citizen_rates_from_staff_enabled, state.formCompany.requests_to_manager_enabled, state.formCompany.match_includes_do_not_contact, state.formCompany.patient_forms_tab_hidden, state.formCompany.care_hour_types_enabled, state.formCompany.care_hours_delete_disabled, state.formCompany.contact_weekly_hours_enabled, state.formCompany.registration_mileage_requires_transport_enabled, state.formCompany.registration_mileage_per_indsats_enabled, state.formCompany.expense_citizen_required_enabled, state.formCompany.epikrise_enabled, state.formCompany.treatment_photos_enabled, state.formCompany.weather_enabled, state.formCompany.auto_ai_for_new_employees, state.formCompany.assign_citizens_include_archived])
const otherCount = computed(() => otherSwitches.value.filter(Boolean).length)
// Out of every switch counted above plus the two note switches (was a fixed 9).
const otherTotal = computed(() => otherSwitches.value.length + 2)
const companyStore = useCompanyStore()
const language = useI18n()
const { successAlert } = useAlert()
const { t } = useI18n()
// The two note switches of the Other section, counted apart from otherCount.
const calendarNoteSwitchCount = computed(() => [state.formCompany.calendar_note_required_enabled, state.formCompany.missing_note_coordinator_reminder_enabled].filter(Boolean).length)
const { isAtLeast, can } = usePermissions()
const { tt } = useTerminology()

// Company logo for PDF branding
const logoInput = ref<HTMLInputElement | null>(null)
const logoPreviewUrl = ref('')
const breadcrumbLinks = [
    {
        name: 'settings.tabs.company',
        translate: true,
        href: '/settings/company',
    },
]

const state = reactive({
    displayRoles: {} as Record<string, number[]>,
    error: {} as Error,
    formCompany: {
        name: '',
        cvr: '',
        website: '',
        accountant_email: '',
        certificate_reminder_email: '',
        certificate_reminder_skip_statuses: [] as string[],
        cv_reminder_months: '',
        phone: '',
        street: '',
        region: '',
        municipality: '',
        city: '',
        post_code: '',
        citizen_display_uuid: [] as any,
        intervention_notification_hours: '',
        employment_weekly_hours: '',
        is_2fa_enabled: false,
        group_chat_enabled: false,
        relative_chat_enabled: false,
        relative_chat_management_enabled: true,
        relative_chat_contact_persons_enabled: true,
        patient_chat_inbox_enabled: false,
        chat_cpr_warning_enabled: false,
        birthday_notifications: 'all',
        calendar_birthdays: 'off',
        calendar_birthdays_show_age: true,
        discharge_notification_days: 30,
        epikrise_enabled: false,
        treatment_photos_enabled: false,
        weather_enabled: false,
        weather_place: '' as string,
        weather_latitude: null as number | null,
        weather_longitude: null as number | null,
        missing_note_reminder_enabled: false,
        booking_note_notifications_enabled: false,
        calendar_note_required_enabled: false,
        missing_note_coordinator_reminder_enabled: false,
        missing_note_deadline_hours: 24,
        certificate_reminder_all_recipients_enabled: false,
        calendar_done_creates_care_hours_enabled: false,
        hide_citizen_rates_from_staff_enabled: false,
        requests_to_manager_enabled: false,
        case_number_auto_enabled: false,
        case_number_next: null as number | null,
        case_number_auto_from: '' as string,
        auto_ai_for_new_employees: false,
        calendar_subscriptions_enabled: true,
        schedule_registers_care_hours_enabled: true,
        calendar_events_owner_only: false,
        match_includes_do_not_contact: false,
        assign_citizens_include_archived: false,
        match_required_documents: [...defaultMatchDocumentTypes] as string[],
        patient_forms_tab_hidden: false,
        ...Object.fromEntries(APP_HIDDEN_SWITCHES.map((item) => [item.key, false])) as Record<(typeof APP_HIDDEN_SWITCHES)[number]['key'], boolean>,
        medicine_stats_hidden: false,
        medicine_alarm_banners_hidden: false,
        medicine_qr_code_hidden: false,
        medicine_fields_optional: false,
        medicine_reminders_citizen_shifts_only: false,
        care_hour_types_enabled: false,
        care_hours_delete_disabled: false,
        contact_weekly_hours_enabled: false,
        registration_mileage_requires_transport_enabled: false,
        registration_mileage_per_indsats_enabled: false,
        expense_citizen_required_enabled: false,
        citizen_calendar_shift_enabled: false,
        inquiry_won_requires_cpr_enabled: false,
        patient_portal_hide_clinic_contact: false,
        care_hour_payroll_lock_enabled: false,
        portal_email_login_enabled: false,
        portal_visibility: {} as any,
        new_prescription_survey_uuid: null as string | null,
        work_time_hour_type_uuid: null as string | null,
        checkin_enabled: false,
        inquiry_pipeline_enabled: false,
        intervention_checkin_enabled: false,
        change_password_enabled: false,
        plans_enabled: false,
        goals_enabled: false,
        subgoals_enabled: false,
        is_lock_past_schedules: false,
        lock_shifts_before_date: '' as string,
        transfer_norm_hours_enabled: false,
        is_sort_by_status: false,
        duty_schedule_default_sort: 'alphabetical',
        compensatory_time_enabled: false,
        payout_beyond_balance_enabled: false,
        social_og_boligstyrelsen: false,
        use_of_force_enabled: true,
        quick_risk_assessment_enabled: false,
        one_journal_note_per_day_enabled: false,
        // Shown as "show"; stored as hide_citizenone_attribution, which is off by default.
        show_citizenone_attribution: true,
        logo: null as File | null,
        should_delete_logo: false,
        register_transport_enabled: false,
        warning_13_hour_shift_enabled: true,
        warning_11_hour_rest_enabled: true,
        warning_48_hour_rule_enabled: true,
        is_ip_restriction_enabled: false,
        ip_restriction_action: 'block' as string,
        is_device_restriction_enabled: false,
        device_restriction_action: 'block' as string,
        holiday_non_sunday_hours_enabled: false,
        absence_counts_in_norm_hours_enabled: false,
        excluded_holiday_names: [] as string[],
        half_holiday_names: [] as string[],
        holiday_deduction_hours: '' as string,
        holiday_worked_rule_enabled: false,
        holiday_worked_rule: 'deduction_applies' as string,
    },
    isPageLoading: false,
    options: {
        cities: [],
        citizen_displays: [],
        roles: [] as Array<{ value: number, label: string }>,
        municipalities: [],
        regions: [],
        holidayNames: [] as string[],
    }
})

// Unsaved-changes guard: warn before navigating away or reloading with edits.
/**
 * Use of force is a module choice (onboarding_preferences.modules.useOfForce), not a company column, and the
 * endpoint stores the whole preferences blob - so the other choices are sent back unchanged.
 */
async function saveUseOfForceChoice() {
    const company: any = userStore.getUser?.company
    const preferences = company?.onboarding_preferences ?? {}
    if ((preferences?.modules?.useOfForce !== false) === state.formCompany.use_of_force_enabled) return

    const updated = { ...preferences, modules: { ...(preferences?.modules ?? {}), useOfForce: state.formCompany.use_of_force_enabled } }
    await companyService.updateOnboardingPreferences({ onboarding_preferences: updated })
    const currentUser: any = { ...userStore.getUser }
    currentUser.company = { ...currentUser.company, onboarding_preferences: updated }
    userStore.setUser(currentUser)
}

const isDirty = ref(false)
const formReady = ref(false)

const rules = computed(() => {
    return {
        formCompany: {
            name: {
                required: helpers.withMessage(() => `${t('validation.thisFieldIsRequired')}.`, required),
            },
        },
    }
})

onMounted(() => {
    fetchAllCitizenDisplays()
    fetchDisplayRoles()
    fetchRegions()
    fetchPublicHolidays()
})

// The questionnaires a clinic can link to "Request a new prescription" in the patient portal.
const newPrescriptionSurveyOptions = ref<{ value: string, label: string }[]>([])

// Loaded once the signed-in user (and so the company's apps) is known.
let newPrescriptionSurveysLoaded = false
watch(() => userStore.getUser, () => fetchNewPrescriptionSurveyOptions(), { immediate: true })

async function fetchNewPrescriptionSurveyOptions() {
    if (import.meta.server || newPrescriptionSurveysLoaded) return
    if (!(userStore.getUser as any)?.company?.patient_access_activated || userStore.getUser?.is_surveys_active === false) return
    newPrescriptionSurveysLoaded = true
    try {
        const response = await surveyService.getAllSurveys()
        newPrescriptionSurveyOptions.value = (response?.data ?? []).map((survey: any) => ({ value: survey.uuid, label: survey.title }))
    } catch {
        newPrescriptionSurveyOptions.value = []
    }
}

// The hour types a done staff meeting or supervision can be registered as (AW-2026-11013).
// Active ones, plus the one picked today if it has since been turned off, so it isn't lost on save.
const workTimeHourTypes = ref<{ uuid: string, name: string, is_active?: boolean }[]>([])
const workTimeHourTypeOptions = computed(() => workTimeHourTypes.value
    .filter(type => type.is_active !== false || type.uuid === state.formCompany.work_time_hour_type_uuid)
    .map(type => ({ value: type.uuid, label: type.name })))

let workTimeHourTypesLoaded = false
watch(() => userStore.getUser, () => fetchWorkTimeHourTypes(), { immediate: true })

async function fetchWorkTimeHourTypes() {
    if (import.meta.server || workTimeHourTypesLoaded || !userStore.getUser) return
    // Hour types are a social welfare catalogue; elsewhere the endpoint refuses.
    if ((userStore.getUser as any)?.company?.industry?.system_name !== 'social_welfare') return
    workTimeHourTypesLoaded = true
    try {
        const response = await socialWelfareService.getContractHourTypes()
        workTimeHourTypes.value = response?.data ?? []
    } catch {
        workTimeHourTypes.value = []
    }
}

async function fetchPublicHolidays() {
    try {
        const response = await userService.getPublicHolidays()
        state.options.holidayNames = response?.data ?? []
    } catch (error: any) {
        state.options.holidayNames = []
    }
}

function holidayState(name: string): 'full' | 'half' | 'off' {
    if (state.formCompany.excluded_holiday_names.includes(name)) return 'off'
    if (state.formCompany.half_holiday_names.includes(name)) return 'half'
    return 'full'
}

function setHolidayState(name: string, target: 'full' | 'half' | 'off') {
    const remove = (list: string[]) => {
        const i = list.indexOf(name)
        if (i >= 0) list.splice(i, 1)
    }
    remove(state.formCompany.excluded_holiday_names)
    remove(state.formCompany.half_holiday_names)
    if (target === 'off') state.formCompany.excluded_holiday_names.push(name)
    else if (target === 'half') state.formCompany.half_holiday_names.push(name)
}

watch(() => language.locale.value, (newValue: any) => {
    if (newValue != null) {
        fetchAllCitizenDisplays()
        fetchDisplayRoles()
    }
})

watch(() => userStore.getUser, (newValue: any) => {
    if (newValue != null) {
        const address = newValue?.company?.company_address ?? companyStore.getCompanyAddress
        state.formCompany = {
            name: newValue?.company?.name,
            cvr: newValue?.company?.cvr,
            website: newValue?.company?.website,
            accountant_email: newValue?.company?.accountant_email,
            certificate_reminder_email: newValue?.company?.certificate_reminder_email ?? '',
            certificate_reminder_skip_statuses: [...(newValue?.company?.certificate_reminder_skip_statuses ?? [])],
            cv_reminder_months: newValue?.company?.cv_reminder_months?.toString() ?? '',
            phone: newValue?.company?.phone,
            street: address?.street ?? '',
            region: address?.region?.uuid ?? '',
            municipality: address?.municipality?.uuid ?? '',
            city: address?.city ?? '',
            post_code: address?.post_code ?? '',
            citizen_display_uuid: [],
            intervention_notification_hours: newValue?.company?.intervention_notification_hours?.toString(),
            employment_weekly_hours: newValue?.company?.employment_weekly_hours?.toString() ?? '',
            is_2fa_enabled: newValue?.company?.is_2fa_enabled ? true : false,
            group_chat_enabled: newValue?.company?.group_chat_enabled ? true : false,
            relative_chat_enabled: newValue?.company?.relative_chat_enabled ? true : false,
            relative_chat_management_enabled: newValue?.company?.relative_chat_management_enabled ? true : false,
            relative_chat_contact_persons_enabled: newValue?.company?.relative_chat_contact_persons_enabled ? true : false,
            patient_chat_inbox_enabled: newValue?.company?.patient_chat_inbox_enabled ? true : false,
            chat_cpr_warning_enabled: newValue?.company?.chat_cpr_warning_enabled === true,
            birthday_notifications: newValue?.company?.birthday_notifications ?? 'all',
            calendar_birthdays: newValue?.company?.calendar_birthdays ?? 'off',
            calendar_birthdays_show_age: newValue?.company?.calendar_birthdays_show_age !== false,
            discharge_notification_days: newValue?.company?.discharge_notification_days ?? 30,
            epikrise_enabled: newValue?.company?.epikrise_enabled === true,
            treatment_photos_enabled: newValue?.company?.treatment_photos_enabled === true,
            weather_enabled: newValue?.company?.weather_enabled === true,
            weather_place: newValue?.company?.weather_place ?? '',
            weather_latitude: newValue?.company?.weather_latitude ?? null,
            weather_longitude: newValue?.company?.weather_longitude ?? null,
            missing_note_reminder_enabled: newValue?.company?.missing_note_reminder_enabled === true,
            booking_note_notifications_enabled: newValue?.company?.booking_note_notifications_enabled === true,
            calendar_note_required_enabled: newValue?.company?.calendar_note_required_enabled === true,
            missing_note_coordinator_reminder_enabled: newValue?.company?.missing_note_coordinator_reminder_enabled === true,
            missing_note_deadline_hours: Number(newValue?.company?.missing_note_deadline_hours ?? 24),
            certificate_reminder_all_recipients_enabled: newValue?.company?.certificate_reminder_all_recipients_enabled === true,
            calendar_done_creates_care_hours_enabled: newValue?.company?.calendar_done_creates_care_hours_enabled === true,
            hide_citizen_rates_from_staff_enabled: newValue?.company?.hide_citizen_rates_from_staff_enabled === true,
            requests_to_manager_enabled: newValue?.company?.requests_to_manager_enabled === true,
            case_number_auto_enabled: newValue?.company?.case_number_auto_enabled === true,
            case_number_next: newValue?.company?.case_number_next ?? null,
            case_number_auto_from: newValue?.company?.case_number_auto_from ?? '',
            auto_ai_for_new_employees: newValue?.company?.auto_ai_for_new_employees === true,
            calendar_subscriptions_enabled: newValue?.company?.calendar_subscriptions_enabled !== false,
            schedule_registers_care_hours_enabled: newValue?.company?.schedule_registers_care_hours_enabled !== false,
            calendar_events_owner_only: newValue?.company?.calendar_events_owner_only === true,
            match_includes_do_not_contact: newValue?.company?.match_includes_do_not_contact === true,
            assign_citizens_include_archived: newValue?.company?.assign_citizens_include_archived === true,
            match_required_documents: Array.isArray(newValue?.company?.match_required_documents) ? [...newValue.company.match_required_documents] : [...defaultMatchDocumentTypes],
            patient_forms_tab_hidden: newValue?.company?.patient_forms_tab_hidden === true,
            ...Object.fromEntries(APP_HIDDEN_SWITCHES.map((item) => [item.key, newValue?.company?.[item.key] === true])),
            medicine_stats_hidden: newValue?.company?.medicine_stats_hidden === true,
            medicine_alarm_banners_hidden: newValue?.company?.medicine_alarm_banners_hidden === true,
            medicine_qr_code_hidden: newValue?.company?.medicine_qr_code_hidden === true,
            medicine_fields_optional: newValue?.company?.medicine_fields_optional === true,
            medicine_reminders_citizen_shifts_only: newValue?.company?.medicine_reminders_citizen_shifts_only === true,
            care_hour_types_enabled: newValue?.company?.care_hour_types_enabled === true,
            care_hours_delete_disabled: newValue?.company?.care_hours_delete_disabled === true,
            contact_weekly_hours_enabled: newValue?.company?.contact_weekly_hours_enabled === true,
            registration_mileage_requires_transport_enabled: newValue?.company?.registration_mileage_requires_transport_enabled === true,
            registration_mileage_per_indsats_enabled: newValue?.company?.registration_mileage_per_indsats_enabled === true,
            expense_citizen_required_enabled: newValue?.company?.expense_citizen_required_enabled === true,
            citizen_calendar_shift_enabled: newValue?.company?.citizen_calendar_shift_enabled === true,
            inquiry_won_requires_cpr_enabled: newValue?.company?.inquiry_won_requires_cpr_enabled === true,
            patient_portal_hide_clinic_contact: newValue?.company?.patient_portal_hide_clinic_contact ? true : false,
            care_hour_payroll_lock_enabled: newValue?.company?.care_hour_payroll_lock_enabled === true,
            portal_email_login_enabled: newValue?.company?.portal_email_login_enabled === true,
            portal_visibility: newValue?.company?.portal_visibility ?? {},
            new_prescription_survey_uuid: newValue?.company?.new_prescription_survey_uuid ?? null,
            work_time_hour_type_uuid: newValue?.company?.work_time_hour_type_uuid ?? null,
            checkin_enabled: newValue?.company?.checkin_enabled ? true : false,
            inquiry_pipeline_enabled: newValue?.company?.inquiry_pipeline_enabled ? true : false,
            intervention_checkin_enabled: newValue?.company?.intervention_checkin_enabled ? true : false,
            change_password_enabled: newValue?.company?.change_password_enabled ? true : false,
            plans_enabled: newValue?.company?.employee_create_plans_enabled ? true : false,
            goals_enabled: newValue?.company?.employee_create_goals_enabled ? true : false,
            subgoals_enabled: newValue?.company?.employee_create_subgoals_enabled ? true : false,
            edit_plans_enabled: newValue?.company?.employee_edit_plans_enabled ? true : false,
            edit_goals_enabled: newValue?.company?.employee_edit_goals_enabled ? true : false,
            edit_subgoals_enabled: newValue?.company?.employee_edit_subgoals_enabled ? true : false,
            is_lock_past_schedules: newValue?.company?.is_lock_past_schedules ? true : false,
            lock_shifts_before_date: newValue?.company?.lock_shifts_before_date ?? '',
            transfer_norm_hours_enabled: newValue?.company?.transfer_norm_hours_enabled ? true : false,
            is_sort_by_status: newValue?.company?.is_sort_by_status ? true : false,
            duty_schedule_default_sort: newValue?.company?.duty_schedule_default_sort ?? 'alphabetical',
            compensatory_time_enabled: newValue?.company?.compensatory_time_enabled ? true : false,
            payout_beyond_balance_enabled: newValue?.company?.payout_beyond_balance_enabled ? true : false,
            social_og_boligstyrelsen: newValue?.company?.social_og_boligstyrelsen ? true : false,
            // Stored with the company's module choices; on unless a company turned it off.
            use_of_force_enabled: newValue?.company?.onboarding_preferences?.modules?.useOfForce !== false,
            quick_risk_assessment_enabled: newValue?.company?.quick_risk_assessment_enabled ? true : false,
            one_journal_note_per_day_enabled: newValue?.company?.one_journal_note_per_day_enabled ? true : false,
            show_citizenone_attribution: newValue?.company?.hide_citizenone_attribution !== true,
            register_transport_enabled: newValue?.company?.register_transport_enabled ? true : false,
            warning_13_hour_shift_enabled: newValue?.company?.warning_13_hour_shift_enabled !== false,
            warning_11_hour_rest_enabled: newValue?.company?.warning_11_hour_rest_enabled !== false,
            warning_48_hour_rule_enabled: newValue?.company?.warning_48_hour_rule_enabled !== false,
            is_ip_restriction_enabled: newValue?.company?.is_ip_restriction_enabled ? true : false,
            ip_restriction_action: newValue?.company?.ip_restriction_action ?? 'block',
            is_device_restriction_enabled: newValue?.company?.is_device_restriction_enabled ? true : false,
            device_restriction_action: newValue?.company?.device_restriction_action ?? 'block',
            holiday_non_sunday_hours_enabled: newValue?.company?.holiday_non_sunday_hours_enabled ? true : false,
            absence_counts_in_norm_hours_enabled: newValue?.company?.absence_counts_in_norm_hours_enabled ? true : false,
            excluded_holiday_names: Array.isArray(newValue?.company?.excluded_holiday_names) ? [...newValue.company.excluded_holiday_names] : [],
            half_holiday_names: Array.isArray(newValue?.company?.half_holiday_names) ? [...newValue.company.half_holiday_names] : [],
            holiday_deduction_hours: newValue?.company?.holiday_deduction_hours != null ? String(parseFloat(newValue.company.holiday_deduction_hours)) : '',
            holiday_worked_rule_enabled: newValue?.company?.holiday_worked_rule_enabled ? true : false,
            holiday_worked_rule: newValue?.company?.holiday_worked_rule ?? 'deduction_applies',
            logo: null,
            should_delete_logo: false,
        }
        // Load existing company logo if available
        if (newValue?.company?.logo_url) {
            logoPreviewUrl.value = newValue.company.logo_url
        }
        fetchMunicipalitiesPerRegion(address?.region?.uuid)
        const displays = newValue?.company?.citizen_displays ?? companyStore.getCitizenDisplays
        displays?.forEach((item: any) => {
            state.formCompany.citizen_display_uuid.push(item.uuid)
        })
        // Treat the freshly-loaded values as the clean baseline.
        formReady.value = false
        nextTick(() => { formReady.value = true; isDirty.value = false })
    }
})

// Mark the form dirty once the user changes anything after it loaded.
watch(() => state.formCompany, () => {
    if (formReady.value) isDirty.value = true
}, { deep: true })

function beforeUnloadHandler(e: BeforeUnloadEvent) {
    if (isDirty.value) { e.preventDefault(); e.returnValue = '' }
}
onMounted(() => window.addEventListener('beforeunload', beforeUnloadHandler))
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnloadHandler))

onBeforeRouteLeave(() => {
    if (isDirty.value) {
        return window.confirm(t('alert.unsavedChangesLeave'))
    }
    return true
})

function displayLabel(uuid: string): string {
    return state.options.citizen_displays.find((option: any) => option.value === uuid)?.label ?? ''
}

async function fetchDisplayRoles() {
    if (!isAtLeast('Admin')) return
    try {
        const [roles, limits] = await Promise.all([roleService.getAllRoles(), citizenDisplayService.getRoles()])
        const list = Array.isArray(roles) ? roles : (roles?.data ?? [])
        state.options.roles = list.map((role: any) => ({ value: role.id, label: role.name }))
        const byUuid: Record<string, number[]> = {}
        for (const field of limits?.data ?? []) {
            byUuid[field.uuid] = field.role_ids ?? []
        }
        state.displayRoles = byUuid
    } catch (error: any) {
        // Without them the section stays hidden and nothing is changed.
        state.options.roles = []
    }
}

// Saved with the company. Fields no longer shown keep their roles, so showing
// one again brings back who could see it.
async function saveDisplayRoles() {
    if (!isAtLeast('Admin') || !state.options.roles.length) return
    const fields = state.formCompany.citizen_display_uuid.map((uuid: string) => ({
        uuid,
        role_ids: state.displayRoles[uuid] ?? [],
    }))
    // The API refuses an empty list ("The fields field is required"); with no fields shown there is nothing to save.
    if (!fields.length) return
    const response = await citizenDisplayService.updateRoles(fields)
    const byName: Record<string, number[]> = {}
    for (const field of response?.data ?? []) {
        if (field.role_ids?.length) byName[field.en_name] = field.role_ids
    }
    const currentUser: any = { ...userStore.getUser }
    if (currentUser?.company) {
        currentUser.company = { ...currentUser.company, citizen_display_roles: byName }
        userStore.setUser(currentUser)
    }
}

async function fetchAllCitizenDisplays() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await citizenDisplayService.getAllCitizenDisplay()
        if (response.data) {
            let options: any = []
            response.data.forEach(
                (item: any) => options.push({
                    value: item.uuid,
                    label: language.locale.value === 'en' ? item.en_name : item.dk_name,
                })
            )
            state.options.citizen_displays = options
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function fetchRegions() {
    state.error = {}
    state.isPageLoading = true
    try {
        const response = await regionService.getAllRegions()
        if (response.data) {
            let options: any = []
            response.data.forEach(
                (item: any) => options.push({
                    value: item.uuid,
                    label: item.name,
                })
            )
            state.options.regions = options
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

async function fetchMunicipalitiesPerRegion(regionUuid: string) {
    state.error = {}
    state.isPageLoading = true
    try {
        const params = {
            region_uuid: regionUuid
        }
        const response = await municipalityService.getAllMunicipalitiesPerRegion(params)
        if (response.data) {
            let options: any = []
            response.data.forEach(
                (item: any) => options.push({
                    value: item.uuid,
                    label: item.name,
                })
            )
            state.options.municipalities = options
        }
    } catch (error: any) {
        state.error = error
    }
    state.isPageLoading = false
}

function changeSelectedRegion(regionUuid: string) {
    if (regionUuid) {
        fetchMunicipalitiesPerRegion(regionUuid)
    }
}

const v$ = useVuelidate(rules, state)

function validateCVR(event: Event) {
    const input = event.target as HTMLInputElement
    input.value = input.value.replace(/[^0-9]/g, '').slice(0, 8)
    state.formCompany.cvr = input.value
}

// Logo upload functions
function triggerLogoInput() {
    logoInput.value?.click()
}

async function onLogoChange(event: Event) {
    const target = event.target as HTMLInputElement
    const file = target.files?.[0]
    if (file) {
        state.formCompany.logo = file
        // Show preview immediately
        const reader = new FileReader()
        reader.onload = (e) => {
            logoPreviewUrl.value = e.target?.result as string
        }
        reader.readAsDataURL(file)
    }
}

function removeLogo() {
    state.formCompany.logo = null
    logoPreviewUrl.value = ''
    state.formCompany.should_delete_logo = true
}

async function submitForm() {
    v$.value.$validate()
    if (!v$.value.$error) {
        if (careHoursSwitchWasOn.value && !state.formCompany.schedule_registers_care_hours_enabled && !careHoursConfirm.confirmed) {
            careHoursConfirm.isOpen = true
            return
        }
        careHoursConfirm.confirmed = false
        state.error = {}
        state.isPageLoading = true
        try {
            if (state.formCompany.should_delete_logo) {
                await userService.deleteCompanyLogo()
                state.formCompany.should_delete_logo = false
            } else if (state.formCompany.logo) {
                const formData = new FormData()
                formData.append('logo', state.formCompany.logo)
                const logoResponse = await userService.uploadCompanyLogo(formData)
                if (logoResponse.data?.logo_url) {
                    logoPreviewUrl.value = logoResponse.data.logo_url
                }
                state.formCompany.logo = null
            }
            const params = {
                name: state.formCompany.name,
                cvr: state.formCompany.cvr,
                website: state.formCompany.website,
                accountant_email: state.formCompany.accountant_email,
                // Only an Admin's are saved; empty means none / off.
                certificate_reminder_email: state.formCompany.certificate_reminder_email || null,
                certificate_reminder_skip_statuses: state.formCompany.certificate_reminder_skip_statuses,
                cv_reminder_months: state.formCompany.cv_reminder_months ? Number(state.formCompany.cv_reminder_months) : null,
                phone: state.formCompany.phone,
                street: state.formCompany.street,
                region_uuid: state.formCompany.region,
                municipality_uuid: state.formCompany.municipality,
                city: state.formCompany.city,
                post_code: state.formCompany.post_code,
                citizen_display_uuid: state.formCompany.citizen_display_uuid,
                intervention_notification_hours: state.formCompany.intervention_notification_hours,
                employment_weekly_hours: state.formCompany.employment_weekly_hours || null,
                is_2fa_enabled: state.formCompany.is_2fa_enabled,
                group_chat_enabled: state.formCompany.group_chat_enabled,
                relative_chat_enabled: state.formCompany.relative_chat_enabled,
                relative_chat_management_enabled: state.formCompany.relative_chat_management_enabled,
                relative_chat_contact_persons_enabled: state.formCompany.relative_chat_contact_persons_enabled,
                patient_chat_inbox_enabled: state.formCompany.patient_chat_inbox_enabled,
                chat_cpr_warning_enabled: state.formCompany.chat_cpr_warning_enabled,
                birthday_notifications: state.formCompany.birthday_notifications,
                calendar_birthdays: state.formCompany.calendar_birthdays,
                calendar_birthdays_show_age: state.formCompany.calendar_birthdays_show_age,
                discharge_notification_days: Number(state.formCompany.discharge_notification_days) || 30,
                epikrise_enabled: state.formCompany.epikrise_enabled,
                treatment_photos_enabled: state.formCompany.treatment_photos_enabled,
                // Roadmap #252: a place only counts with a point picked from the list.
                weather_enabled: state.formCompany.weather_enabled,
                ...weatherPlaceParams(state.formCompany),
                missing_note_reminder_enabled: state.formCompany.missing_note_reminder_enabled,
                booking_note_notifications_enabled: state.formCompany.booking_note_notifications_enabled,
                calendar_note_required_enabled: state.formCompany.calendar_note_required_enabled,
                missing_note_coordinator_reminder_enabled: state.formCompany.missing_note_coordinator_reminder_enabled,
                missing_note_deadline_hours: state.formCompany.missing_note_deadline_hours,
                certificate_reminder_all_recipients_enabled: state.formCompany.certificate_reminder_all_recipients_enabled,
                calendar_done_creates_care_hours_enabled: state.formCompany.calendar_done_creates_care_hours_enabled,
                hide_citizen_rates_from_staff_enabled: state.formCompany.hide_citizen_rates_from_staff_enabled,
                requests_to_manager_enabled: state.formCompany.requests_to_manager_enabled,
                case_number_auto_enabled: state.formCompany.case_number_auto_enabled,
                case_number_next: state.formCompany.case_number_next || null,
                case_number_auto_from: state.formCompany.case_number_auto_from || null,
                auto_ai_for_new_employees: state.formCompany.auto_ai_for_new_employees,
                calendar_subscriptions_enabled: state.formCompany.calendar_subscriptions_enabled,
                schedule_registers_care_hours_enabled: state.formCompany.schedule_registers_care_hours_enabled,
                calendar_events_owner_only: state.formCompany.calendar_events_owner_only,
                match_includes_do_not_contact: state.formCompany.match_includes_do_not_contact,
                assign_citizens_include_archived: state.formCompany.assign_citizens_include_archived,
                match_required_documents: state.formCompany.match_required_documents,
                patient_forms_tab_hidden: state.formCompany.patient_forms_tab_hidden,
                ...Object.fromEntries(APP_HIDDEN_SWITCHES.map((item) => [item.key, state.formCompany[item.key]])),
                medicine_stats_hidden: state.formCompany.medicine_stats_hidden,
                medicine_alarm_banners_hidden: state.formCompany.medicine_alarm_banners_hidden,
                medicine_qr_code_hidden: state.formCompany.medicine_qr_code_hidden,
                medicine_fields_optional: state.formCompany.medicine_fields_optional,
                medicine_reminders_citizen_shifts_only: state.formCompany.medicine_reminders_citizen_shifts_only,
                care_hour_types_enabled: state.formCompany.care_hour_types_enabled,
                care_hours_delete_disabled: state.formCompany.care_hours_delete_disabled,
                contact_weekly_hours_enabled: state.formCompany.contact_weekly_hours_enabled,
                registration_mileage_requires_transport_enabled: state.formCompany.registration_mileage_requires_transport_enabled,
                registration_mileage_per_indsats_enabled: state.formCompany.registration_mileage_per_indsats_enabled,
                expense_citizen_required_enabled: state.formCompany.expense_citizen_required_enabled,
                citizen_calendar_shift_enabled: state.formCompany.citizen_calendar_shift_enabled,
                inquiry_won_requires_cpr_enabled: state.formCompany.inquiry_won_requires_cpr_enabled,
                patient_portal_hide_clinic_contact: state.formCompany.patient_portal_hide_clinic_contact,
                care_hour_payroll_lock_enabled: state.formCompany.care_hour_payroll_lock_enabled,
                portal_email_login_enabled: state.formCompany.portal_email_login_enabled,
                portal_visibility: state.formCompany.portal_visibility,
                new_prescription_survey_uuid: state.formCompany.new_prescription_survey_uuid || null,
                work_time_hour_type_uuid: state.formCompany.work_time_hour_type_uuid || null,
                checkin_enabled: state.formCompany.checkin_enabled,
                inquiry_pipeline_enabled: state.formCompany.inquiry_pipeline_enabled,
                intervention_checkin_enabled: state.formCompany.intervention_checkin_enabled,
                change_password_enabled: state.formCompany.change_password_enabled,
                employee_create_plans_enabled: state.formCompany.plans_enabled,
                employee_create_goals_enabled: state.formCompany.goals_enabled,
                employee_create_subgoals_enabled: state.formCompany.subgoals_enabled,
                employee_edit_plans_enabled: state.formCompany.edit_plans_enabled,
                employee_edit_goals_enabled: state.formCompany.edit_goals_enabled,
                employee_edit_subgoals_enabled: state.formCompany.edit_subgoals_enabled,
                is_lock_past_schedules: state.formCompany.is_lock_past_schedules,
                lock_shifts_before_date: state.formCompany.is_lock_past_schedules ? (state.formCompany.lock_shifts_before_date || null) : null,
                transfer_norm_hours_enabled: state.formCompany.transfer_norm_hours_enabled,
                is_sort_by_status: state.formCompany.is_sort_by_status,
                duty_schedule_default_sort: state.formCompany.duty_schedule_default_sort,
                compensatory_time_enabled: state.formCompany.compensatory_time_enabled,
                payout_beyond_balance_enabled: state.formCompany.payout_beyond_balance_enabled,
                social_og_boligstyrelsen: state.formCompany.social_og_boligstyrelsen,
                quick_risk_assessment_enabled: state.formCompany.quick_risk_assessment_enabled,
                one_journal_note_per_day_enabled: state.formCompany.one_journal_note_per_day_enabled,
                hide_citizenone_attribution: !state.formCompany.show_citizenone_attribution,
                register_transport_enabled: state.formCompany.register_transport_enabled,
                warning_13_hour_shift_enabled: state.formCompany.warning_13_hour_shift_enabled,
                warning_11_hour_rest_enabled: state.formCompany.warning_11_hour_rest_enabled,
                warning_48_hour_rule_enabled: state.formCompany.warning_48_hour_rule_enabled,
                is_ip_restriction_enabled: state.formCompany.is_ip_restriction_enabled,
                ip_restriction_action: state.formCompany.ip_restriction_action,
                is_device_restriction_enabled: state.formCompany.is_device_restriction_enabled,
                device_restriction_action: state.formCompany.device_restriction_action,
                holiday_non_sunday_hours_enabled: state.formCompany.holiday_non_sunday_hours_enabled,
                absence_counts_in_norm_hours_enabled: state.formCompany.absence_counts_in_norm_hours_enabled,
                excluded_holiday_names: state.formCompany.excluded_holiday_names,
                half_holiday_names: state.formCompany.half_holiday_names,
                holiday_deduction_hours: state.formCompany.holiday_deduction_hours || null,
                holiday_worked_rule_enabled: state.formCompany.holiday_worked_rule_enabled,
                holiday_worked_rule: state.formCompany.holiday_worked_rule,
            }

            const response = await userService.updateCompany(params)
            if (response.data) {
                userStore.setUserCheckinStatus(state.formCompany.checkin_enabled)
                if (response.data.company_address) {
                    companyStore.setCompanyAddress(response.data.company_address)
                }
                if (response.data.citizen_displays) {
                    companyStore.setCitizenDisplays(response.data.citizen_displays)
                }
                const currentUser: any = { ...userStore.getUser }
                if (currentUser?.company) {
                    currentUser.company = { ...currentUser.company, ...response.data }
                    userStore.setUser(currentUser)
                }
                clearWeatherCache()
                await saveUseOfForceChoice()
                // After the company is stored, so its fresh roles are the ones kept.
                await saveDisplayRoles()
                successAlert(`${t('alert.success')}!`, `${t('settings.company.form.alert.successfullyUpdated')}.`)
                if (response.care_hours_removal) {
                    successAlert(`${t('alert.success')}!`, t('settings.company.form.scheduleRegistersCareHoursRemoved', {
                        removed: response.care_hours_removal.removed,
                        kept: response.care_hours_removal.kept,
                    }))
                }
                isDirty.value = false
            }
        } catch (error: any) {
            state.error = error
        }
        state.isPageLoading = false
    }
}
</script>