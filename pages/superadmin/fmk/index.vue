<script setup lang="ts">
// Superadmin: every customer that ordered FMK, and how far its setup has come.
// "Skal oprettes i SEB" is the list SEB asks us for.
import { computed, onMounted, ref } from 'vue'
import { companyService } from '@/components/api/superadmin/CompanyService'
import { fmkProgressText } from '@/composables/fmkSetup'

const runtimeConfig = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const rows = ref<any[]>([])
const onlySeb = ref(false)

const STATUS: Record<string, string> = {
    awaiting_payment: 'Venter på betaling',
    ordered: 'Købt'
}

const shown = computed(() => onlySeb.value ? rows.value.filter((row) => row.needs_seb_form) : rows.value)
const tiles = computed(() => [
    { label: 'Har købt', value: rows.value.filter((row) => row.status === 'ordered').length },
    { label: 'Skal oprettes i SEB', value: rows.value.filter((row) => row.needs_seb_form === true).length },
    { label: 'Har ikke svaret', value: rows.value.filter((row) => row.needs_seb_form === null && row.status !== 'awaiting_payment').length },
    { label: 'Venter på betaling', value: rows.value.filter((row) => row.status === 'awaiting_payment').length },
])

function formatDate(iso: string | null): string {
    return iso ? new Date(iso).toLocaleDateString('da-DK', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-'
}

onMounted(async () => {
    try {
        rows.value = (await companyService.getFmkSetups())?.data ?? []
    } catch (cause: any) {
        error.value = cause?.message ?? String(cause)
    }
    loading.value = false
})
</script>

<template>
    <div>
        <NuxtLayout name="superadmin">
            <Head>
                <Title>FMK - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>
            <template #header>FMK</template>

            <div class="space-y-5 p-1">
                <ModulesSuperadminDashboardTab />
                <ModulesSuperadminPageHeader title="FMK" subtitle="Kunder, der har købt FMK, og hvor langt de er med guiden." />
                <Alert v-if="error" type="danger" :text="error" />

                <LoadingSpinner :isActive="loading">
                    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <div v-for="tile in tiles" :key="tile.label" class="rounded-xl border border-line bg-white p-4">
                            <p class="text-[12px] font-medium text-ink-muted">{{ tile.label }}</p>
                            <p class="mt-1 text-[24px] font-bold tabular-nums text-ink">{{ tile.value }}</p>
                        </div>
                    </div>

                    <label class="mt-5 flex w-fit cursor-pointer items-center gap-2 text-sm text-ink">
                        <input v-model="onlySeb" type="checkbox" class="size-4 rounded border-line" />
                        Vis kun dem, der skal oprettes i SEB
                    </label>

                    <div class="mt-3 overflow-x-auto rounded-xl border border-line bg-white">
                        <p v-if="!shown.length" class="p-8 text-center text-sm text-ink-muted">Ingen kunder at vise.</p>
                        <table v-else class="w-full text-sm">
                            <thead class="bg-surface-subtle text-left text-[12px] text-ink-body">
                                <tr>
                                    <th class="px-4 py-3 font-medium">Virksomhed</th>
                                    <th class="px-4 py-3 font-medium">CVR</th>
                                    <th class="px-4 py-3 font-medium">Status</th>
                                    <th class="px-4 py-3 font-medium">SEB</th>
                                    <th class="px-4 py-3 font-medium">Købt</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-line">
                                <tr v-for="row in shown" :key="row.company_uuid" class="align-top">
                                    <td class="px-4 py-3">
                                        <NuxtLink :to="`/superadmin/companies/${row.company_uuid}/overview`" class="font-medium text-primary hover:underline">{{ row.company_name }}</NuxtLink>
                                    </td>
                                    <td class="px-4 py-3 tabular-nums text-ink">{{ row.cvr || '-' }}</td>
                                    <td class="px-4 py-3 text-ink">{{ STATUS[row.status] ?? '-' }}</td>
                                    <td class="px-4 py-3 text-ink-body">{{ row.status === 'awaiting_payment' ? '-' : fmkProgressText(row) }}</td>
                                    <td class="whitespace-nowrap px-4 py-3 text-ink-body">{{ formatDate(row.ordered_at) }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </LoadingSpinner>
            </div>
        </NuxtLayout>
    </div>
</template>
