<template>
    <div>
        <Menu as="div" class="relative text-left z-20" :class="props.variant === 'footer' ? 'block' : 'inline-block'">
            <!-- Footer variant: the folder column's last row, showing which mailbox is connected. -->
            <MenuButton v-if="props.variant === 'footer'"
                class="group flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-surface-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                :aria-label="$t('mail.settings.settings')">
                <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                    <Icon name="ph:envelope-simple" class="h-4 w-4" aria-hidden="true" />
                </span>
                <span class="min-w-0 grow">
                    <span class="block text-[11px] text-slate-500">{{ props.connectedAddress ? $t('mail.account.connectedAs') : $t('mail.settings.settings') }}</span>
                    <span class="block truncate text-[12.5px] font-medium text-slate-800" v-if="props.connectedAddress">{{ props.connectedAddress }}</span>
                </span>
                <Icon name="ph:gear" class="h-4 w-4 shrink-0 text-slate-400 group-hover:text-primary" aria-hidden="true" />
            </MenuButton>
            <div v-else>
                <MenuButton>
                    <Tooltip :text="$t('mail.settings.settings')">
                        <FormButton :aria-label="$t('mail.settings.settings')" buttonStyle="action">
                            <Icon name="ph:gear" class="h-4 w-4" aria-hidden="true" />
                        </FormButton>
                    </Tooltip>
                </MenuButton>
            </div>

            <transition enter-active-class="transition duration-100 ease-out"
                enter-from-class="transform scale-95 opacity-0" enter-to-class="transform scale-100 opacity-100"
                leave-active-class="transition duration-75 ease-in" leave-from-class="transform scale-100 opacity-100"
                leave-to-class="transform scale-95 opacity-0">
                <MenuItems
                    class="absolute w-64 divide-y divide-gray-100 rounded-md bg-white shadow-lg ring-1 ring-black/5 focus:outline-none"
                    :class="props.variant === 'footer' ? 'left-0 bottom-full mb-2 origin-bottom-left' : 'right-0 mt-2 origin-top-right'">
                    <div v-if="props.connectedAddress && props.variant !== 'footer'" class="px-3 py-2.5 text-xs text-gray-500">
                        {{ $t('mail.account.connectedAs') }}
                        <span class="block truncate text-sm font-medium text-gray-900">{{ props.connectedAddress }}</span>
                    </div>
                    <div class="px-1 py-1">
                        <MenuItem v-slot="{ active }" @click="emit('openSignatures')">
                        <button :class="[active && 'bg-gray-100', 'group flex w-full items-center rounded-md px-2 py-2.5 text-sm']">
                            <Icon name="ph:signature" class="mr-2 h-5 w-5" aria-hidden="true" />
                            {{ $t('mail.settings.signatures.signatures') }}
                        </button>
                        </MenuItem>
                    </div>
                    <div v-if="props.hasAccount" class="px-1 py-1">
                        <MenuItem v-slot="{ active }" @click="emit('changeAccount')">
                        <button :class="[active && 'bg-gray-100', 'group flex w-full items-center rounded-md px-2 py-2.5 text-sm']">
                            <Icon name="ph:arrows-left-right" class="mr-2 h-5 w-5" aria-hidden="true" />
                            {{ $t('mail.account.change') }}
                        </button>
                        </MenuItem>
                        <MenuItem v-slot="{ active }" @click="state.isConfirmOpen = true">
                        <button :class="[active && 'bg-red-50', 'group flex w-full items-center rounded-md px-2 py-2.5 text-sm text-red-700']">
                            <Icon name="ph:plugs" class="mr-2 h-5 w-5" aria-hidden="true" />
                            {{ $t('mail.account.disconnect') }}
                        </button>
                        </MenuItem>
                    </div>
                </MenuItems>
            </transition>
        </Menu>

        <Modal size="xs" :title="$t('mail.account.disconnect')" :show="state.isConfirmOpen" @close="state.isConfirmOpen = false">
            <template #modal-body>
                <p class="text-sm text-gray-700">
                    {{ $t('mail.account.disconnectConfirmation', { address: props.connectedAddress || '' }) }}
                </p>
                <div class="mt-5 flex gap-x-3">
                    <FormButton class="w-full" @click="state.isConfirmOpen = false">
                        {{ $t('cancel') }}
                    </FormButton>
                    <FormButton buttonStyle="danger" class="w-full" :disabled="state.isDisconnecting"
                        @click="disconnect">
                        {{ $t('mail.account.disconnect') }}
                    </FormButton>
                </div>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import { Menu, MenuButton, MenuItems, MenuItem } from '@headlessui/vue'
import { mailSettingService } from '@/components/api/user/MailSettingService'
import { useAlert } from '@/composables/alert'
import { useI18n } from 'vue-i18n'

const props = defineProps({
    hasAccount: { type: Boolean, default: false },
    connectedAddress: { type: String, default: '' },
    variant: { type: String, default: 'button' },
})

const emit = defineEmits(['openSignatures', 'changeAccount', 'disconnected'])

const { t } = useI18n()
const { successAlert, errorAlert } = useAlert()

const state = reactive({
    isConfirmOpen: false,
    isDisconnecting: false,
})

async function disconnect() {
    state.isDisconnecting = true
    try {
        await mailSettingService.disconnectMailSettings()
        state.isConfirmOpen = false
        successAlert(t('mail.account.disconnectedTitle'), t('mail.account.disconnectedMessage'))
        emit('disconnected')
    } catch (error: any) {
        errorAlert(`${t('alert.somethingWentWrong')}!`, error?.message)
    } finally {
        state.isDisconnecting = false
    }
}
</script>
