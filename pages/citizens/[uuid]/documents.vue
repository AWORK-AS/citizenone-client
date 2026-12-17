<template>
    <div>
        <NuxtLayout name="user">

            <Head>
                <Title>{{ $t('citizens.tabs.documents') }} - {{ runtimeConfig?.public?.appName }}</Title>
            </Head>

            <template #breadcrumb>
                <Breadcrumb :links="breadcrumbLinks">
                    <template #custom-link>
                        <ModulesUserCitizenBreadcrumbTrail />
                    </template>
                </Breadcrumb>
            </template>

            <template #new-feature>
                <Tooltip :text="$t('features.seeNewFeatures')" position="left">
                    <Icon name="ph:question" class="h-6 w-6 cursor-pointer" aria-hidden="true"
                        @click="state.modal.isViewNewFeaturesOpen = true" />
                </Tooltip>
            </template>

            <div class="space-y-5 relative"
                @dragenter.prevent="canUploadDocuments && (isDraggingFile = true)"
                @dragover.prevent="canUploadDocuments && (isDraggingFile = true)"
                @dragleave.prevent="isDraggingFile = false"
                @drop.prevent="handleFileDrop">
                <div v-if="isDraggingFile"
                    class="absolute inset-0 z-40 flex items-center justify-center bg-primary/5 border-2 border-dashed border-primary rounded-xl pointer-events-none">
                    <span class="bg-white px-4 py-2 rounded-lg shadow-lg text-primary font-semibold text-sm">
                        {{ $t('citizens.documents.uploadFile') }}
                    </span>
                </div>

                <ModulesUserCitizenDetailsHeader />
                <ModulesUserCitizenJournalTabs />

                <!-- Company documents shown to every patient; read-only, hidden when there are none. -->
                <ModulesUserDocumentStandardDocumentsSection scope="staff" :citizenUuid="citizenUuid" />

                <div class="flex">
                    <div class="ml-auto flex justify-end items-center gap-x-3">
                        <FormButton v-if="showDraftButton" buttonStyle="action"
                            @click="viewDirectory(selectedDocument, true)">
                            <Icon name="ph:file" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('citizens.documents.viewDraftFile') }}
                        </FormButton>
                        <FormButton buttonStyle="action" @click="state.modal.isAddDirectoryOpen = true"
                            v-if="isAtLeast('Admin') || can('create_citizen_document')">
                            <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('citizens.documents.createNewFolder') }}
                        </FormButton>
                        <LoadingSpinner :isActive="state.isPageLoading"
                            v-if="isAtLeast('Admin') || can('create_citizen_document')">
                            <!-- Tells people they can journal Outlook mails (inbox or sent)
                                 as .msg/.eml files without connecting their mailbox. -->
                            <Tooltip :text="$t('citizens.documents.uploadFileHelp')" wrap position="bottom">
                                <FormButton buttonStyle="primary" @click="triggerFileInput">
                                    <Icon name="ph:upload" class="h-4 w-4" aria-hidden="true" />
                                    {{ $t('citizens.documents.uploadFile') }}
                                </FormButton>
                            </Tooltip>
                            <input type="file" ref="documentFile" @change="uploadFile" class="hidden" multiple />
                        </LoadingSpinner>
                        <!-- Four rarely used tools sat at the same weight as Upload. -->
                        <ModulesUserCitizenRowActionMenu buttonSize="" :label="$t('more')"
                            :items="toolbarActions" />
                    </div>
                </div>

                <div class="space-y-5">
                    <Alert type="danger" :text="state?.error?.message"
                        v-if="state.error?.message && state.error.message.length > 0" />
                    <div class="flex items-center gap-x-2">
                        <TableSearch :key="searchResetKey" @search="handleSearch" class="flex-1" />
                        <FormButton buttonStyle="action" :disabled="!state.selectedDocuments.length"
                            @click="openSelectedDocuments">
                            <Icon name="ph:arrow-square-out" class="h-4 w-4" aria-hidden="true" />
                            {{ $t('citizens.documents.table.actions.openSelected') }} ({{ state.selectedDocuments.length }})
                        </FormButton>
                    </div>
                    <div class="table-responsive">
                        <ModulesUserDocumentFolderBreadcrumb :rootLabel="$t('citizens.tabs.documents')"
                            :path="folderPath" @navigate="goToFolder" />
                        <Table :columnHeaders="state.columnHeaders" :data="state.documents"
                            :isLoading="state.isTableLoading" :sortData="state.sortData" :selection="true"
                            rowKey="uuid" @sort="sort" @selection-change="onSelectionChange">
                            <template #body="{ selectedRows, handleRowSelect }"
                                v-if="!(state.isTableLoading || (state.documents?.data?.length === 0))">
                                <tr v-for="(document, index) in state.documents?.data" :key="index" :data-uuid="document.uuid">
                                    <td width="50">
                                        <input v-if="document?.file_url" type="checkbox"
                                            :checked="selectedRows.some((row: any) => row.uuid === document.uuid)"
                                            @change="handleRowSelect(document)"
                                            class="peer w-5 h-5 appearance-none border bg-white border-primary rounded-sm checked:bg-secondary checked:border-secondary focus:ring-0 cursor-pointer" />
                                    </td>
                                    <td width="60" data-testid="document-id">
                                        <span class="text-sm text-slate-600 tabular-nums">{{ document?.id }}</span>
                                    </td>
                                    <td width="32%" class="min-w-[240px]">
                                        <div class="text-tertiary hover:text-tertiary-700 cursor-pointer flex items-center gap-x-1"
                                            v-if="document?.file_url" @click="viewFile(document)">
                                            <Icon name="ph:file" class="size-6" />
                                            <Tooltip :text="$t('citizens.documents.form.forAdministratorsOnly')"
                                                class="flex items-center" v-if="document?.is_admin_access">
                                                <Icon name="ph:lock-key-fill" class="w-5 h-5 text-red-700" />
                                            </Tooltip>
                                            <span class="min-w-0 [overflow-wrap:anywhere]">{{ document?.name }}</span>
                                            <span v-if="document?.uploaded_by_patient"
                                                class="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
                                                data-testid="uploaded-by-patient-badge">{{ tt('treatmentPhotosSettings.documents.uploadedByPatient') }}</span>
                                        </div>
                                        <span v-else class="text-tertiary hover:text-tertiary-700 cursor-pointer flex items-center gap-x-1"
                                            @click="viewDirectory(document)">
                                            <Icon name="ph:folder-notch-open-light" class="size-6" />
                                            <Tooltip :text="$t('citizens.documents.form.forAdministratorsOnly')"
                                                class="flex items-center" v-if="document?.is_admin_access">
                                                <Icon name="ph:lock-key-fill" class="w-5 h-5 text-red-700" />
                                            </Tooltip>
                                            <span class="min-w-0 [overflow-wrap:anywhere]">{{ document?.name }}</span>
                                        </span>
                                        <p v-if="document?.folder_path !== undefined" class="mt-0.5 flex items-center gap-x-1 text-xs text-slate-500"
                                            :title="$t('citizens.documents.table.location')" data-testid="document-location">
                                            <Icon name="ph:folder-simple" class="size-3.5 shrink-0" aria-hidden="true" />
                                            <span class="truncate">{{ document?.folder_path || $t('citizens.tabs.documents') }}</span>
                                        </p>
                                    </td>
                                    <td width="17%">
                                        <p class="truncate">
                                            {{ document?.user?.firstname + ' ' + document?.user?.lastname }}
                                        </p>
                                    </td>
                                    <td width="17%">
                                        <span class="truncate">
                                            {{ formatDateTimeToReadable(document?.created_at) }}
                                        </span>
                                    </td>
                                    <td width="17%">
                                        <span class="truncate">
                                            {{ document?.updated_at && formatDateTimeToReadable(document?.updated_at) }}
                                        </span>
                                    </td>
                                    <td width="15%">
                                        <!-- Up to ten unlabelled dark icons ran off the edge of the row.
                                             Opening stays one labelled click; the rest is in the menu. -->
                                        <div class="flex items-center justify-end gap-2">
                                            <FormButton v-if="document?.type === 'folder'" type="button" buttonStyle="action"
                                                buttonSize="xs" class="!px-3" @click="viewDirectory(document)">
                                                <Icon name="ph:folder-open" class="size-4" aria-hidden="true" />
                                                {{ $t('citizens.documents.table.actions.view') }}
                                            </FormButton>
                                            <FormButton v-else-if="document?.file_url && canDownloadDocuments" type="button"
                                                buttonStyle="action" buttonSize="xs" class="!px-3" @click="downloadFile(document)">
                                                <Icon name="ph:download-simple" class="size-4" aria-hidden="true" />
                                                {{ $t('citizens.documents.table.actions.download') }}
                                            </FormButton>
                                            <ModulesUserCitizenRowActionMenu :items="documentActions(document)" floating />
                                        </div>
                                    </td>
                                </tr>
                            </template>
                        </Table>
                    </div>
                    <Pagination :data="state.documents" @previous="previous" @next="next" />
                </div>
                <!-- Recordings of online meetings about this citizen (CitizenOne Online Meetings). -->
                <ModulesUserMeetingsCitizenRecordings v-if="userStore.getUser?.company?.meetings_enabled" :citizenUuid="citizenUuid" class="mt-5" />
                <ModulesUserCitizenDocumentModalNewFeatures :isModalOpen="state.modal.isViewNewFeaturesOpen"
                    @close="state.modal.isViewNewFeaturesOpen = false" />
                <ModulesUserCitizenDocumentModalNewDirectory :isModalOpen="state.modal.isAddDirectoryOpen"
                    @close="state.modal.isAddDirectoryOpen = false" @refreshDocuments="fetchDocuments" />
                <ModulesUserCitizenDocumentModalEditDocument :isModalOpen="state.modal.isEditDocumentOpen"
                    :selectedDocument="state.selectedDocument" @close="state.modal.isEditDocumentOpen = false"
                    @refreshDocuments="fetchDocuments" />
                <ModulesUserCitizenDocumentStatusTemplateModalEdit :is-modal-open="state.modal.isEditDocumentDraftOpen"
                    :selectedDocument="state.selectedDocument" @close="state.modal.isEditDocumentDraftOpen = false"
                    @refreshDocuments="fetchDocuments" />
                <ModulesUserCitizenDocumentAccessModalView :isModalOpen="state.modal.isViewAccessOpen"
                    :selectedDocument="state.selectedDocument" @close="state.modal.isViewAccessOpen = false" />
                <ModulesUserDocumentTemplateLibraryModal :isModalOpen="state.modal.isTemplateLibraryOpen" area="citizen"
                    @close="state.modal.isTemplateLibraryOpen = false" @pick="openPickedTemplate"
                    @pickPdf="openPickedPdfTemplate" />
                <ModulesUserDocumentTemplateLibraryModalPdfEditor :isModalOpen="state.modal.isPdfEditorOpen" area="citizen"
                    :template="state.pickedPdfTemplate" :citizenUuid="citizenUuid" :presetFolderUuid="currentFolderUuid"
                    @close="closePdfEditor" @saved="fetchDocuments" />
                <ModulesUserCitizenDocumentStatusTemplateModalNew :isModalOpen="state.modal.isCreateTemplateOpen"
                    :presetFormUuid="state.pickedTemplateUuid" :presetFolderUuid="currentFolderUuid"
                    @close="closeCreateTemplate" @refreshDocuments="fetchDocuments" />
                <ModulesUserCitizenDocumentModalMoveFile :isModalOpen="state.modal.isMoveFileOpen"
                    :selectedDocument="state.selectedDocument" @close="state.modal.isMoveFileOpen = false"
                    @refreshDocuments="fetchDocuments" />
                <ModulesUserCitizenDocumentModalMoveFolderToCitizen :isModalOpen="state.modal.isMoveFolderToInterventionOpen"
                    :selectedDocument="state.selectedDocument" :citizenUuid="citizenUuid"
                    @close="state.modal.isMoveFolderToInterventionOpen = false" @refreshDocuments="fetchDocuments" />
                <ModulesUserCitizenDocumentShareLinkModalSend :isModalOpen="state.modal.isSendLinkOpen"
                    :selectedDocument="state.selectedDocument" @close="state.modal.isSendLinkOpen = false" />
                <ModulesUserCitizenDocumentShareLinkModalView :isModalOpen="state.modal.isViewShareLinksOpen"
                    :citizenUuid="citizenUuid" @close="state.modal.isViewShareLinksOpen = false" />
                <ModulesUserCitizenDocumentFolderStructureModalFolderStructures
                    :isModalOpen="state.modal.isViewFolderStructureOpen"
                    @close="state.modal.isViewFolderStructureOpen = false" @refreshDocuments="fetchDocuments" />
                <DialogConfirmation :isModalOpen="state.modal.isShareDocumentOpen"
                    :message="shareConfirmationMessage"
                    @close="state.modal.isShareDocumentOpen = false" @confirm="shareUnshareDocument" />
                <DialogConfirmation :isModalOpen="state.modal.isArchiveDocumentOpen"
                    :message="$t('citizens.documents.confirmation.archiveConfirmation') + '?'"
                    @close="state.modal.isArchiveDocumentOpen = false" @confirm="archiveDocument" />
                <DialogConfirmation :isModalOpen="state.modal.isDeleteDirectoryOpen"
                    :message="$t('citizens.documents.confirmation.deleteFolderConfirmation') + '?'"
                    @close="state.modal.isDeleteDirectoryOpen = false" @confirm="deleteDocument" />
                <DialogConfirmation :isModalOpen="state.modal.isDeleteFileOpen"
                    :message="$t('citizens.documents.confirmation.deleteFileConfirmation') + '?'"
                    @close="state.modal.isDeleteFileOpen = false" @confirm="deleteDocument" />
                <DialogConfirmation :isModalOpen="state.modal.isUpgradeStorageOpen && !isDesktopApp"
                    :title="$t('citizens.documents.upgradeStorage')"
                    :message="state.error?.message + ' ' + $t('citizens.documents.confirmation.upgradeStorageConfirmation') + '?'"
                    @close="closeUpgradeStorageModal" @confirm="navigateTo(`/storage/upgrade`)" />
            </div>
            <ModulesUserDocumentDocsFileModalPreview :isModalOpen="preview.isOpen"
                v-model:selectedDocument="preview.document" :documents="preview.documents"
                :loadFile="loadCitizenFile" :downloadFile="downloadCitizenFile" :canDownload="canDownloadDocuments"
                @close="preview.isOpen = false" />
        </NuxtLayout>
    </div>
</template>

<script setup lang="ts">
import { useDatetimeFormatter } from '@/composables/datetimeFormatter'
import { citizenDocumentService } from '@/components/api/user/CitizenDocumentService'
import { useCustomPagesStore } from '@/store/custom-pages'
import { useI18n } from "vue-i18n"
import { useAlert } from '@/composables/alert'
import { useUserStore } from '@/store/user'
import { usePermissions } from '@/composables/usePermissions'
import { documentFileName, documentExtension } from '@/composables/documentBlobViewer'
import { standardDocumentService } from '@/components/api/user/StandardDocumentService'
import { useTreatmentPhotos } from '@/composables/useTreatmentPhotos'
import { useTerminology } from '@/composables/useTerminology'
import { saveAs } from 'file-saver'
import type { Error } from '@/types'

const isDesktopApp = useIsDesktopApp()

// Documents open in the app's viewer from the stored original, never in a
// browser tab. "Open selected" passes its documents to step through.
const preview = reactive({
    isOpen: false,
    document: {} as any,
    documents: [] as any[],
})

function loadCitizenFile(document: any): Promise<Blob | null> {
    return citizenDocumentService.viewCitizenFile(document?.uuid)
}

function downloadCitizenFile(document: any): Promise<Blob | null> {
    return citizenDocumentService.downloadCitizenFile(document?.uuid)
}

const runtimeConfig = useRuntimeConfig()
const { formatDateTimeToReadable } = useDatetimeFormatter()
const { successAlert, warningAlert } = useAlert()
const { t } = useI18n()
const customPagesStore = useCustomPagesStore() as any
const userStore = useUserStore() as any

// With the patient portal, sharing is how a document reaches the patient's app
// (and the patient is told), so the button and the question say so.
const hasPatientPortal = computed(() => !!userStore.getUser?.has_patient_app)

const toolbarActions = computed(() => {
    const canCreate = isAtLeast('Admin') || can('create_citizen_document')
    return [
        { key: 'structure', icon: 'ph:folder-notch-open', label: t('folderStructure.folderStructure'), run: () => { state.modal.isViewFolderStructureOpen = true } },
        canCreate && { key: 'templates', icon: 'ph:files', label: t('templateLibrary.title'), run: () => { state.modal.isTemplateLibraryOpen = true } },
        canCreate && { key: 'report', icon: 'ph:file-plus', label: t('citizens.documents.createTemplate.createReport'), run: () => { state.modal.isCreateTemplateOpen = true } },
        canDownloadDocuments.value && { key: 'links', icon: 'ph:paper-plane-tilt', label: t('citizens.documents.sendLink.sentLinks'), run: () => { state.modal.isViewShareLinksOpen = true } },
    ]
})

function documentActions(document: any) {
    const canDelete = isAtLeast('Admin') || can('delete_citizen_document')
    return [
        document?.type === 'file' && { key: 'share', icon: 'ph:share', label: shareLabel(document), run: () => confirmDocumentShareUnshare(document) },
        canDownloadDocuments.value && { key: 'send', icon: 'ph:paper-plane-tilt', label: t('citizens.documents.table.actions.sendLink'), run: () => openSendLink(document) },
        document?.type === 'file' && { key: 'move', icon: 'ph:arrows-out', label: t('citizens.documents.table.actions.move'), run: () => moveFileConfirmation(document) },
        // AW-2026-12233: a whole folder to another intervention, Admins only.
        document?.type === 'folder' && isAtLeast('Admin') && { key: 'move-to-intervention', icon: 'ph:arrows-left-right', label: t('citizens.documents.moveToIntervention.action'), run: () => moveFolderToInterventionConfirmation(document) },
        canMoveToTreatmentPhotos(document) && { key: 'treatment-photo', icon: 'ph:camera', label: t('treatmentPhotosSettings.documents.moveToTreatmentPhotos'), run: () => moveToTreatmentPhotos(document) },
        (isAtLeast('Admin') || can('update_citizen_document')) && { key: 'edit', icon: 'ph:pencil-simple', label: t('citizens.documents.table.actions.edit'), run: () => editDocument(document) },
        isAtLeast('Admin') && { key: 'access', icon: 'ph:lock', label: t('citizens.documents.table.actions.access'), run: () => viewDocumentAccess(document) },
        { key: 'archive', icon: 'ph:archive', label: t('citizens.documents.table.actions.archive'), run: () => confirmDocumentArchiving(document) },
        canDelete && {
            key: 'delete', icon: 'ph:trash', label: t('citizens.documents.table.actions.delete'), danger: true,
            run: () => document?.type === 'folder' ? deleteDirectoryConfirmation(document) : deleteFileConfirmation(document),
        },
    ]
}

// Image files can be moved into the patient's Treatment photos (only where the
// company has switched that on and the user may write to the documents).
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp']

function canMoveToTreatmentPhotos(document: any): boolean {
    if (!isTreatmentPhotosEnabled.value || document?.type !== 'file') return false
    if (!(isAtLeast('Admin') || can('update_citizen_document'))) return false
    // Treatment photos are open to the patient and to everyone with the record, so only an image that is already
    // that open can move; the server also refuses one inside a folder limited to named staff.
    if (!(document?.is_shared || document?.uploaded_by_patient) || document?.is_admin_access) return false
    const mime = String(document?.mime_type || '').toLowerCase()
    return IMAGE_EXTENSIONS.includes(documentExtension(document)) || /^image\/(jpe?g|png|heic|heif|webp)$/.test(mime)
}

async function moveToTreatmentPhotos(document: any) {
    state.error = {}
    state.isTableLoading = true
    try {
        await standardDocumentService.moveToTreatmentPhotos(citizenUuid, document?.uuid, { category: 'treatment_photo' })
        successAlert(`${t('alert.success')}!`, `${t('treatmentPhotosSettings.documents.movedToTreatmentPhotos')}.`)
        await fetchDocuments()
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function shareLabel(document: any) {
    if (hasPatientPortal.value) {
        return document?.is_shared ? t('citizens.documents.table.actions.unshareWithPatient') : t('citizens.documents.table.actions.shareWithPatient')
    }
    return document?.is_shared ? t('citizens.documents.table.actions.unshare') : t('citizens.documents.table.actions.share')
}

const shareConfirmationMessage = computed(() => {
    const isShared = !!state.selectedDocument?.is_shared
    if (hasPatientPortal.value) {
        return isShared ? t('citizens.documents.confirmation.unshareWithPatientConfirmation') : t('citizens.documents.confirmation.shareWithPatientConfirmation')
    }
    return isShared ? t('citizens.documents.confirmation.unshareConfirmation') : t('citizens.documents.confirmation.shareConfirmation') + '?'
})
const { isAtLeast, can } = usePermissions()
const { tt } = useTerminology()
const { isEnabled: isTreatmentPhotosEnabled } = useTreatmentPhotos()
// Without download_documents a document can still be viewed, but not saved.
const canDownloadDocuments = computed(() => isAtLeast('Admin') || can('download_documents'))
const router = useRouter()
const route = useRoute()
const citizenUuid = router?.currentRoute?.value?.params?.uuid as any
const documentFile = ref(null) as any
const is_draft = ref(false)
let currentTablePage = 1
const selectedDocument = ref() as any
const breadcrumbLinks = [
    {
        name: 'citizens.tabs.documents',
        translate: true,
        href: `/citizens/${citizenUuid}/documents`,
    },
]

const state = reactive({
    columnHeaders: [
        { name: 'citizens.documents.table.id', isTranslateName: true, sorter: true, key: 'id', width: 60 },
        { name: 'citizens.documents.table.name', isTranslateName: true, sorter: true, key: 'name' },
        { name: 'citizens.documents.table.owner', isTranslateName: true, },
        { name: 'citizens.documents.table.dateCreated', isTranslateName: true, sorter: true, key: 'created_at' },
        { name: 'citizens.documents.table.lastModified', isTranslateName: true, sorter: true, key: 'updated_at' },
        { name: '' },
    ],
    dataFilter: {
        search: ''
    },
    error: {} as Error,
    isPageLoading: false,
    isTableLoading: false,
    documents: [] as any,
    selectedDocuments: [] as any[],
    // The template picked in the templates library, filled in through "Opret rapport".
    pickedTemplateUuid: '',
    pickedPdfTemplate: null as any,
    modal: {
        isAddDirectoryOpen: false,
        isArchiveDocumentOpen: false,
        isCreateTemplateOpen: false,
        isTemplateLibraryOpen: false,
        isPdfEditorOpen: false,
        isDeleteDirectoryOpen: false,
        isDeleteFileOpen: false,
        isEditDocumentOpen: false,
        isEditDocumentDraftOpen: false,
        isMoveFileOpen: false,
        isMoveFolderToInterventionOpen: false,
        isSendLinkOpen: false,
        isShareDocumentOpen: false,
        isUpgradeStorageOpen: false,
        isUploadFileOpen: false,
        isViewAccessOpen: false,
        isViewFolderStructureOpen: false,
        isViewNewFeaturesOpen: false,
        isViewShareLinksOpen: false,
    },
    selectedDocument: [] as any,
    sortData: {
        sortField: 'id',
        sortOrder: 'descend',
    },
})

onMounted(() => {
    fetchDocuments()
})

watch(() => router?.currentRoute?.value?.query, (newParams, oldParams) => {
    handleRouteChange()
}, { deep: true })

const showDraftButton = computed(() => {
    return (
        route?.path.includes('/citizens/') &&
        route?.path.endsWith('/documents') &&
        !!route?.query.folder_uuid &&
        !route?.query.is_draft
    )
})

const handleRouteChange = () => {
    fetchDocuments()
}

const currentFolderUuid = computed(() => typeof route?.query?.folder_uuid === 'string' ? route.query.folder_uuid : '')

function openPickedTemplate(formUuid: string) {
    state.pickedTemplateUuid = formUuid
    state.modal.isTemplateLibraryOpen = false
    state.modal.isCreateTemplateOpen = true
}

// A KRAP worksheet opens in the PDF editor and is saved as a new file, by default in this folder.
function openPickedPdfTemplate(template: any) {
    state.pickedPdfTemplate = template
    state.modal.isTemplateLibraryOpen = false
    state.modal.isPdfEditorOpen = true
}

function closePdfEditor() {
    state.modal.isPdfEditorOpen = false
    state.pickedPdfTemplate = null
}

function closeCreateTemplate() {
    state.modal.isCreateTemplateOpen = false
    state.pickedTemplateUuid = ''
}

function closeUpgradeStorageModal() {
    state.modal.isUpgradeStorageOpen = false
    state.error = {}
}


// Breadcrumb path (root -> open folder), asked of the backend so it is right
// on reload and on deep links.
const folderPath = ref<{ uuid: string; name: string }[]>([])
async function fetchFolderPath(folderUuid: any) {
    if (!folderUuid || typeof folderUuid !== 'string') {
        folderPath.value = []
        return
    }
    // The previous folder's trail must not linger while this one loads: Back
    // would lead to the wrong parent.
    if (folderPath.value[folderPath.value.length - 1]?.uuid !== folderUuid) {
        folderPath.value = []
    }
    try {
        const res: any = await citizenDocumentService.getFolderPath(folderUuid)
        folderPath.value = res?.data ?? []
    } catch (e) {
        folderPath.value = []
    }
}

// A search covers all of the citizen's folders, so each hit says where it lives.
const isSearchActive = computed(() => {
    const search = state.dataFilter.search as any
    return !is_draft.value && Array.isArray(search) && search.length > 0
})

// Remounting the search box is how its text is cleared from here.
const searchResetKey = ref(0)

// Breadcrumb, Back button and folder hits all land here (null = the root). A
// folder opened from a search result must show its own contents, so the search
// is dropped first.
async function goToFolder(folderUuid: string | null) {
    currentTablePage = 1
    if (isSearchActive.value) {
        state.dataFilter.search = ''
        searchResetKey.value++
    }
    let url = `/citizens/${citizenUuid}/documents`
    if (folderUuid) {
        url += `?folder_uuid=${folderUuid}`
        if (is_draft.value) {
            url += '&is_draft=true'
        }
    }
    await navigateTo(url)
}

async function fetchDocuments(folderUuid: any = null) {
    state.error = {}
    state.isTableLoading = true
    try {
        const folderUuid = router?.currentRoute?.value?.query?.folder_uuid
        is_draft.value = is_draft.value = router?.currentRoute?.value?.query?.is_draft === 'true'
        fetchFolderPath(folderUuid)
        const params = {
            citizen_uuid: citizenUuid,
            page: currentTablePage,
            sortField: state.sortData.sortField,
            sortOrder: state.sortData.sortOrder,
            ...state.dataFilter,
            ...(folderUuid && { folder_uuid: folderUuid }),
        }
        const response = (is_draft.value) ? await citizenDocumentService.getCitizenFileFoldersDrafts(params) : await citizenDocumentService.getCitizenFileFolders(params)
        if (response) {
            state.documents = response
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function previous() {
    currentTablePage--
    fetchDocuments()
}

function next() {
    currentTablePage++
    fetchDocuments()
}

function sort(sortingData: any) {
    currentTablePage = 1
    state.sortData = {
        sortField: sortingData.column,
        sortOrder: sortingData.sort,
    }
    fetchDocuments()
}

function handleSearch(value: any) {
    currentTablePage = 1
    state.dataFilter.search = value?.[0] == '' ? [] : value
    fetchDocuments()
}

async function downloadFile(document: any) {
    state.error = {}
    state.isTableLoading = true
    try {
        const documentUuid = document?.uuid
        const response = await citizenDocumentService.downloadCitizenFile(documentUuid)
        if (response) {
            saveAs(response, documentFileName(document))
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

// Opening a document never writes it to disk: it is shown in the app's viewer
// from the view route, and only users with download_documents get a Download
// button there.
function viewFile(document: any) {
    preview.document = document
    preview.documents = []
    preview.isOpen = true
}

function onSelectionChange(rows: any[]) {
    state.selectedDocuments = rows
}

// One viewer that steps through the selection, instead of a tab per document
// that the browser's popup blocker cut short. "Select all" in the table header
// also grabs folder rows, which have no file_url and nothing to view.
function openSelectedDocuments() {
    const documents = state.selectedDocuments.filter((d: any) => d?.file_url)
    state.selectedDocuments = []
    if (!documents.length) {
        return
    }
    preview.documents = documents
    preview.document = documents[0]
    preview.isOpen = true
}

function triggerFileInput() {
    documentFile.value.click()
}

async function uploadFile(event: any) {
    await uploadFiles(event.target.files)
}

// Split out so a Finder drag-and-drop (handleFileDrop below) can feed the
// exact same upload path as the file-picker input, rather than duplicating
// the FormData/error handling around it.
async function uploadFiles(files: FileList | File[] | null) {
    state.error = {}
    state.isPageLoading = true
    try {
        const folderUuid = router?.currentRoute?.value?.query?.folder_uuid as any

        if (!files || files.length === 0) return

        const params = new FormData()

        for (const file of files) {
            params.append('files[]', file)
        }

        params.append('citizen_uuid', citizenUuid)
        params.append('type', 'file')
        params.append('is_admin_access', 'false')
        if (folderUuid) {
            params.append('folder_uuid', folderUuid)
        }
        const response = await citizenDocumentService.saveCitizenFileFolder(params)
        if (response?.data) {
            resetFileInput()
            fetchDocuments()
            successAlert(`${t('alert.success')}!`, `${t('citizens.documents.alert.fileSuccessfullyAdded')}.`)
        }
    } catch (error: any) {
        state.error = error
        resetFileInput()
        if (error?.message === 'You do not have enough storage space to upload new files.') {
            state.modal.isUpgradeStorageOpen = true
        } else if (error?.message === 'Du har ikke nok lagerplads til at uploade nye filer.') {
            state.modal.isUpgradeStorageOpen = true
        }
    }
    state.isPageLoading = false
}

// Same gate as the upload button (line ~54) - a drop zone that accepted
// files from someone without upload permission would just 403 silently.
const canUploadDocuments = computed(() => isAtLeast('Admin') || can('create_citizen_document'))
const isDraggingFile = ref(false)

async function handleFileDrop(event: DragEvent) {
    isDraggingFile.value = false
    if (!canUploadDocuments.value) return
    const files = event.dataTransfer?.files
    if (files && files.length > 0) await uploadFiles(files)
}

const resetFileInput = () => {
    if (documentFile.value) {
        documentFile.value.value = null
    }
}

async function viewDirectory(document: any, is_draft: boolean = false) {
    const folderUuid = document?.uuid || route.query.folder_uuid

    selectedDocument.value = folderUuid
    currentTablePage = 1

    if (isSearchActive.value) {
        state.dataFilter.search = ''
        searchResetKey.value++
    }

    let url = `/citizens/${citizenUuid}/documents?folder_uuid=${folderUuid}`
    if (is_draft) {
        url += `&is_draft=${is_draft}`
    }

    await navigateTo(url)
}

function editDocument(document: any) {
    // A draft report is finished in its form; once that form is deleted the
    // report can still be read, but no longer edited.
    if (is_draft.value && document?.attachment?.form?.is_deleted) {
        warningAlert(`${t('alert.warning')}!`, `${t('citizens.documents.formDeletedReadOnly')}.`)
        return
    }
    state.selectedDocument = document
    if (is_draft.value) {
        state.modal.isEditDocumentDraftOpen = true
    } else {
        state.modal.isEditDocumentOpen = true
    }
}

function viewDocumentAccess(document: any) {
    state.selectedDocument = document
    state.modal.isViewAccessOpen = true
}

function openSendLink(document: any) {
    state.selectedDocument = document
    state.modal.isSendLinkOpen = true
}

function confirmDocumentShareUnshare(document: any) {
    state.selectedDocument = document
    state.modal.isShareDocumentOpen = true
}

async function shareUnshareDocument() {
    state.error = {}
    state.isTableLoading = true
    try {
        const documentUuid = state.selectedDocument?.uuid
        const isDocumentShared = state.selectedDocument?.is_shared
        const response = await citizenDocumentService.shareUnshareDocument(documentUuid)
        if (response.data) {
            if (isDocumentShared) {
                successAlert(`${t('alert.success')}!`, `${t('citizens.documents.alert.fileSuccessfullyUnshared')}.`)
            } else {
                successAlert(`${t('alert.success')}!`, `${t('citizens.documents.alert.fileSuccessfullyShared')}.`)
            }
            fetchDocuments()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function confirmDocumentArchiving(document: any) {
    state.selectedDocument = document
    state.modal.isArchiveDocumentOpen = true
}

async function archiveDocument() {
    state.error = {}
    state.isTableLoading = true
    try {
        const documentUuid = state.selectedDocument?.uuid
        const response = await citizenDocumentService.archiveUnarchiveDocument(documentUuid)
        if (response.data) {
            successAlert(`${t('alert.success')}!`, `${t('citizens.documents.alert.documentSuccessfullyArchived')}.`)
            fetchDocuments()
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}

function moveFolderToInterventionConfirmation(document: any) {
    state.selectedDocument = document
    state.modal.isMoveFolderToInterventionOpen = true
}

function moveFileConfirmation(document: any) {
    state.selectedDocument = document
    state.modal.isMoveFileOpen = true
}

function deleteDirectoryConfirmation(document: any) {
    state.selectedDocument = document
    state.modal.isDeleteDirectoryOpen = true
}

function deleteFileConfirmation(document: any) {
    state.selectedDocument = document
    state.modal.isDeleteFileOpen = true
}

async function deleteDocument() {
    state.error = {}
    state.isTableLoading = true
    try {
        const response = await citizenDocumentService.deleteDocument(state.selectedDocument.uuid)
        if (response?.message === 'Success.' || response?.message === 'Succes.') {
            fetchDocuments()
            if (state.selectedDocument.type === 'folder') {
                successAlert(`${t('alert.success')}!`, `${t('citizens.documents.alert.deletedFolderSuccessfully')}.`)
            } else {
                successAlert(`${t('alert.success')}!`, `${t('citizens.documents.alert.deletedFileSuccessfully')}.`)
            }
        }
    } catch (error: any) {
        state.error = error
    }
    state.isTableLoading = false
}
</script>