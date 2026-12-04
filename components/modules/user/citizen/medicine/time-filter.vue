<template>
    <!-- Roadmap #610: show only the doses at one time of day, or one exact time. -->
    <div class="flex flex-col lg:flex-row lg:items-center gap-2" data-testid="medicine-time-filter">
        <div class="flex items-center gap-1 overflow-x-auto bg-gray-100 rounded-lg p-1" role="group"
            :aria-label="$t('citizens.medicineJournals.timeFilter.label')">
            <button type="button" data-testid="time-slot-all" @click="chooseSlot(null)"
                :aria-pressed="!isActive"
                :class="['shrink-0 px-3 py-1.5 rounded-md text-sm font-medium transition-all', !isActive ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700']">
                {{ $t('citizens.medicineJournals.timeFilter.all') }}
            </button>
            <button v-for="slot in TIME_SLOTS" :key="slot.key" type="button" :data-testid="`time-slot-${slot.key}`"
                @click="chooseSlot(slot.key)" :aria-pressed="props.modelValue.slot === slot.key"
                :title="`${$t(`citizens.medicineJournals.timeFilter.slots.${slot.key}`)} ${slot.range}`"
                :class="['shrink-0 relative px-3 py-1.5 rounded-md text-sm font-medium transition-all',
                    props.modelValue.slot === slot.key ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700']">
                {{ $t(`citizens.medicineJournals.timeFilter.slots.${slot.key}`) }}
                <!-- The slot it is now: highlighted, not chosen (open on "Alle"). -->
                <span v-if="slot.key === nowSlot" class="absolute top-1 right-1 size-1.5 rounded-full bg-primary"
                    :title="$t('citizens.medicineJournals.timeFilter.now')" data-testid="time-slot-now"></span>
            </button>
        </div>
        <div class="flex items-center gap-2">
            <div class="w-56">
                <FormSelect id="medicine_time_exact" :options="exactOptions" :modelValue="props.modelValue.exact"
                    :placeholder="$t('citizens.medicineJournals.timeFilter.exactPlaceholder')" :canClear="true"
                    :canDeselect="true" @update:modelValue="chooseExact" />
            </div>
            <label v-if="isActive" class="flex items-center gap-1.5 text-sm text-gray-600 cursor-pointer select-none"
                data-testid="time-filter-show-pn">
                <input type="checkbox" class="rounded border-gray-300 text-primary focus:ring-primary"
                    :checked="props.modelValue.showPn" @change="update({ showPn: ($event.target as HTMLInputElement).checked })" />
                {{ $t('citizens.medicineJournals.timeFilter.showPn') }}
            </label>
        </div>
    </div>
</template>

<script setup lang="ts">
import { TIME_SLOTS, currentSlot, isTimeFilterActive, type MedicineTimeFilter, type TimeSlotKey } from '@/composables/medicineTimeSlots'

const props = defineProps({
    modelValue: {
        type: Object as () => MedicineTimeFilter,
        required: true,
    },
    // The citizen's own dose times ("08:00", "06:00 - 10:00"), for the exact-time list.
    times: {
        type: Array as () => string[],
        default: () => [],
    },
})

const emit = defineEmits<{ (e: 'update:modelValue', value: MedicineTimeFilter): void }>()

const isActive = computed(() => isTimeFilterActive(props.modelValue))
const nowSlot = ref<TimeSlotKey>(currentSlot())
let timer: ReturnType<typeof setInterval> | null = null
onMounted(() => { timer = setInterval(() => { nowSlot.value = currentSlot() }, 60_000) })
onBeforeUnmount(() => { if (timer) clearInterval(timer) })

const exactOptions = computed(() => props.times.map((time) => ({ value: time, label: time })))

function update(change: Partial<MedicineTimeFilter>) {
    emit('update:modelValue', { ...props.modelValue, ...change })
}

// A slot and an exact time are one choice: picking one clears the other.
function chooseSlot(slot: TimeSlotKey | null) {
    update({ slot, exact: null, ...(slot ? {} : { showPn: false }) })
}

function chooseExact(exact: string | null) {
    update({ exact: exact || null, slot: null, ...(exact ? {} : { showPn: false }) })
}
</script>
