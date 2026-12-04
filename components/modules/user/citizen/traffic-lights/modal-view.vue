<template>
    <div>
        <Modal size="sm" :title="$t('citizens.trafficLights.view')" :show="props.isModalOpen" @close="emit('close')">
            <template #modal-body>
                <div class="space-y-3" data-testid="traffic-lights-view">
                    <!-- Read-only. The light matching the latest risk assessment comes first. -->
                    <div v-for="item in lights" :key="item.light" :data-testid="`traffic-light-${item.light}`"
                        :data-active="item.active ? 'true' : 'false'"
                        :class="[
                            'rounded-lg border-l-4 px-4 py-3',
                            STYLES[item.light].card,
                            item.active && `ring-2 ${STYLES[item.light].ring}`,
                        ]">
                        <div class="flex items-center gap-2">
                            <span :class="['inline-block size-3 rounded-full', STYLES[item.light].dot]" aria-hidden="true" />
                            <span :class="['text-sm font-semibold', STYLES[item.light].title]">
                                {{ $t(`citizens.form.trafficLights.${item.light}`) }}
                            </span>
                            <span v-if="item.active"
                                class="ml-auto rounded-full bg-white/80 px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                                {{ $t('citizens.trafficLights.current') }}
                            </span>
                        </div>
                        <p class="mt-1.5 text-sm text-slate-800 whitespace-pre-line break-words">{{ item.text }}</p>
                    </div>
                    <p v-if="lights.length === 0" class="text-sm text-slate-500">{{ $t('citizens.trafficLights.empty') }}</p>

                    <div v-if="props.canEdit && props.citizen?.uuid" class="flex justify-end pt-1">
                        <FormButton type="button" buttonStyle="action" data-testid="traffic-lights-edit"
                            @click="edit">
                            {{ $t('citizens.trafficLights.edit') }}
                        </FormButton>
                    </div>
                </div>
            </template>
        </Modal>
    </div>
</template>

<script setup lang="ts">
import { filledLights, type TrafficLight } from '@/utils/trafficLights'

const props = defineProps({
    isModalOpen: { type: Boolean, required: true },
    citizen: { type: Object, default: () => ({}) },
    canEdit: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

// The colours the risk ring on the avatar uses (green-700 / yellow-500 / red-600).
const STYLES: Record<TrafficLight, { card: string, ring: string, dot: string, title: string }> = {
    green: { card: 'border-green-700 bg-green-50', ring: 'ring-green-700/40', dot: 'bg-green-700', title: 'text-green-800' },
    yellow: { card: 'border-yellow-500 bg-yellow-50', ring: 'ring-yellow-500/50', dot: 'bg-yellow-500', title: 'text-yellow-800' },
    red: { card: 'border-red-600 bg-red-50', ring: 'ring-red-600/40', dot: 'bg-red-600', title: 'text-red-700' },
}

const lights = computed(() => filledLights(props.citizen))

function edit() {
    emit('close')
    navigateTo(`/citizens/${props.citizen?.uuid}/view-edit`)
}
</script>
