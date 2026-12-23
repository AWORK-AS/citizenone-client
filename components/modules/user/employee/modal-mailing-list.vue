<template>
    <div>
        <Modal size="md" :title="$t('employees.mailingList.title')" :show="props.isModalOpen" @close="closeModal">
            <template #modal-body>
                <LoadingSpinner :isActive="state.isLoading">
                    <div class="space-y-4" data-test="mailing-list">
                        <Alert type="danger" :text="state.error?.message"
                            v-if="state.error?.message && state.error.message.length > 0" />

                        <template v-else-if="state.loaded">
                            <p class="text-sm text-slate-600" data-test="mailing-list-count">
                                {{ $t('employees.mailingList.count', { count: state.recipients.length }) }}
                                <span v-if="props.hasFilters">{{ $t('employees.mailingList.followsFilters') }}</span>
                            </p>

                            <ul v-if="leftOut > 0" class="list-disc pl-5 text-xs text-slate-500" data-test="mailing-list-left-out">
                                <li>{{ $t('employees.mailingList.leftOutIntro', { count: leftOut }) }}</li>
                                <li v-if="state.leftOut.terminated">{{ $t('employees.mailingList.leftOut.terminated', { count: state.leftOut.terminated }) }}</li>
                                <li v-if="state.leftOut.do_not_contact">{{ $t('employees.mailingList.leftOut.doNotContact', { count: state.leftOut.do_not_contact }) }}</li>
                                <li v-if="state.leftOut.no_email">{{ $t('employees.mailingList.leftOut.noEmail', { count: state.leftOut.no_email }) }}</li>
                                <li v-if="state.leftOut.duplicate">{{ $t('employees.mailingList.leftOut.duplicate', { count: state.leftOut.duplicate }) }}</li>
                            </ul>

                            <textarea readonly rows="6" :value="addresses" data-test="mailing-list-addresses"
                                :aria-label="$t('employees.mailingList.addresses')"
                                class="block w-full rounded-md border-gray-300 text-xs text-slate-700 shadow-sm focus:border-primary focus:ring-primary"
                                @focus="($event.target as HTMLTextAreaElement).select()" />

                            <p class="text-xs text-slate-500">{{ $t('employees.mailingList.outlookHint') }}</p>

                            <div class="flex flex-wrap justify-end gap-3">
                                <FormButton type="button" buttonStyle="action" :disabled="state.recipients.length === 0"
                                    data-test="mailing-list-copy" @click="copyAddresses">
                                    <Icon :name="state.copied ? 'ph:check' : 'ph:copy'" class="h-4 w-4" aria-hidden="true" />
                                    {{ state.copied ? $t('employees.mailingList.copied') : $t('employees.mailingList.copy') }}
                                </FormButton>
                                <FormButton type="button" buttonStyle="primary" :disabled="state.recipients.length === 0"
                                    data-test="mailing-list-csv" @click="downloadCsv">
                                    <Icon name="ph:file-csv" class="h-4 w-4" aria-hidden="true" />
                                    {{ $t('employees.mailingList.downloadCsv') }}
                                </FormButton>
                            </div>
                        </template>
                    </div>
                </LoadingSpinner>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import { employeeService } from '@/components/api/user/EmployeeService'
import { leftOutTotal, mailingListCsv, outlookAddresses } from '@/utils/mailingList'
import type { MailingListLeftOut, MailingListRecipient } from '@/utils/mailingList'
import { useI18n } from 'vue-i18n'
import { saveAs } from 'file-saver'
import type { Error } from '@/types'

const { t } = useI18n()

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    // The employee list's filters, so the mailing list shows the same people.
    filters: {
        type: Object,
        default: () => ({}),
    },
    hasFilters: {
        type: Boolean,
        default: false,
    },
})
const emit = defineEmits(['close'])

const state = reactive({
    error: {} as Error,
    isLoading: false,
    loaded: false,
    copied: false,
    recipients: [] as MailingListRecipient[],
    leftOut: { terminated: 0, do_not_contact: 0, no_email: 0, duplicate: 0 } as MailingListLeftOut,
})

const addresses = computed(() => outlookAddresses(state.recipients))
const leftOut = computed(() => leftOutTotal(state.leftOut))

watch(() => props.isModalOpen, (open) => {
    if (open) load()
})

async function load() {
    state.error = {}
    state.loaded = false
    state.copied = false
    state.isLoading = true
    try {
        const response = await employeeService.getMailingList(props.filters)
        state.recipients = response?.recipients ?? []
        state.leftOut = { ...state.leftOut, ...(response?.left_out ?? {}) }
        state.loaded = true
    } catch (error: any) {
        state.error = error
    }
    state.isLoading = false
}

async function copyAddresses() {
    try {
        await navigator.clipboard.writeText(addresses.value)
        state.copied = true
        setTimeout(() => { state.copied = false }, 2500)
    } catch {
        // No clipboard access (e.g. an insecure page): the text box is still there to copy from.
        state.error = { message: t('employees.mailingList.copyFailed') } as Error
    }
}

function downloadCsv() {
    const csv = mailingListCsv(state.recipients, {
        name: t('employees.mailingList.csvName'),
        email: t('employees.mailingList.csvEmail'),
    })
    saveAs(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${t('employees.mailingList.fileName')}.csv`)
}

function closeModal() {
    emit('close')
}
</script>
