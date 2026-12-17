<template>
    <div>
        <NuxtLayout name="citizen">

            <Head>
                <Title>{{ $t('sidebar.calendar') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #header>{{ $t('sidebar.calendar') }}</template>

            <ModulesPortalCalendarView :loadEvents="loadEvents" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
/**
 * Roadmap #379: the citizen's own appointments in Citizen Access, read-only.
 * Shown when the company turned on the portal section "calendar"; the server
 * answers 403 otherwise, which the view shows as its error.
 */
import { citizenCalendarService } from '@/components/api/citizen/CalendarService'

const runtimeConfig = useRuntimeConfig()

const loadEvents = (params: object) => citizenCalendarService.getEvents(params)
</script>
