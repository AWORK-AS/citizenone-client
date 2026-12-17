<template>
    <input type="text" :id="props.id" :name="props.name" :maxlength="props.maxLength" :autocomplete="props.name"
        class="appearance-none block w-full px-4 h-11 border border-gray-200 placeholder-gray-500 text-gray-900 rounded-lg focus:outline-none focus:ring-primary-700 focus:border-primary-700 focus:z-10 sm:text-sm disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
        :placeholder="props.placeholder" :value="props.modelValue" :disabled="props.disabled" @input="updateValue($event)" />
</template>

<script setup lang="ts">
const props = defineProps({
    id: {
        type: String,
        required: false,
    },
    maxLength: {
        type: Number,
        required: false,
    },
    name: {
        type: String,
        required: true,
    },
    modelValue: String,
    disabled: {
        type: Boolean,
        default: false,
    },
    placeholder: {
        type: String,
        required: true,
    },
})

const emit = defineEmits(['update:modelValue'])

function updateValue(event: any) {
    emit('update:modelValue', event.target.value)
}
</script>