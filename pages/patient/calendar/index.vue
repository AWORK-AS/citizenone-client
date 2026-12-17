<template>
    <div>
        <NuxtLayout name="patient">

            <Head>
                <Title>{{ $t('patient.nav.calendar') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #header>{{ $t('patient.nav.calendar') }}</template>

            <ModulesPortalCalendarView :loadEvents="loadEvents" :detailTitle="detailTitle" :showDescription="true" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { patientCalendarService } from '@/components/api/patient/CalendarService'
import { useUserStore } from '@/store/user'

const runtimeConfig = useRuntimeConfig()
const { t } = useI18n()
const userStore = useUserStore() as any

const clinicName = computed(() => userStore.getUser?.clinic?.name ?? userStore.getUser?.company?.name ?? '')
const detailTitle = computed(() => t('patient.appointments.detailTitle', { clinic: clinicName.value }))

const loadEvents = (params: object) => patientCalendarService.getEvents(params)
</script>
