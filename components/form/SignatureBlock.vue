<template>
    <div class="space-y-4 rounded-lg border border-gray-200 bg-gray-50 p-5" data-testid="form-signature-block">
        <div class="flex items-center gap-x-2">
            <Icon name="ph:signature" class="size-5 text-primary" />
            <h3 class="font-semibold text-gray-900">{{ $t('forms.signature.title') }}</h3>
        </div>

        <div v-if="props.existing && !state.signingAgain" class="space-y-3" data-testid="form-signature-existing">
            <img v-if="props.existing.image" :src="props.existing.image" alt=""
                class="h-20 max-w-xs rounded border border-gray-200 bg-white object-contain p-1">
            <p class="text-sm text-gray-700">
                {{ $t('forms.signature.signedBy', { name: props.existing.name, date: signedAt }) }}
            </p>
            <button type="button" class="text-sm font-medium text-primary hover:underline" @click="signAgain">
                {{ $t('forms.signature.signAgain') }}
            </button>
        </div>

        <template v-else>
            <p class="text-sm text-gray-600">{{ $t('forms.signature.hint') }}</p>
            <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div class="space-y-1">
                    <FormLabel for="signature_name" :label="$t('forms.signature.name') + ' *'" />
                    <FormTextField id="signature_name" name="signature_name" :maxLength="255"
                        :placeholder="$t('forms.signature.name')" :modelValue="props.modelValue.name"
                        @update:modelValue="(value: string) => update({ name: value })" />
                </div>
                <div class="space-y-1">
                    <FormLabel for="signature_phone" :label="$t('forms.signature.phone')" />
                    <FormTextField id="signature_phone" name="signature_phone" :maxLength="50"
                        :placeholder="$t('forms.signature.phone')" :modelValue="props.modelValue.phone"
                        @update:modelValue="(value: string) => update({ phone: value })" />
                </div>
                <div class="space-y-1">
                    <FormLabel for="signature_email" :label="$t('forms.signature.email')" />
                    <FormTextField id="signature_email" name="signature_email" :maxLength="255"
                        :placeholder="$t('forms.signature.email')" :modelValue="props.modelValue.email"
                        @update:modelValue="(value: string) => update({ email: value })" />
                </div>
            </div>
            <FormSignaturePad :modelValue="props.modelValue.image"
                @update:modelValue="(value: string) => update({ image: value })" />
            <button v-if="props.existing" type="button" class="text-sm font-medium text-gray-600 hover:underline"
                @click="keepExisting">
                {{ $t('forms.signature.keepSignature') }}
            </button>
        </template>

        <p v-if="errorVisible" class="text-sm text-red-600" data-testid="form-signature-error">
            {{ $t('forms.signature.required') }}
        </p>
    </div>
</template>

<script setup lang="ts">
/**
 * Roadmap #408: the signature block under a form that asks for one. Staff get
 * their own name, phone and email filled in; a patient types theirs. On a
 * report that is already signed it shows that signature, with the choice to
 * sign again.
 */
import { emptySignature, signatureIsComplete, type FormSignature } from '~/utils/formSignature'

const props = defineProps({
    modelValue: {
        type: Object as PropType<FormSignature>,
        required: true,
    },
    existing: {
        type: Object as PropType<{ name: string, image?: string, signed_at?: string } | null>,
        default: null,
    },
    showError: {
        type: Boolean,
        default: false,
    },
    /** Filled in when signing starts: the staff member's own details. */
    prefill: {
        type: Object as PropType<FormSignature | null>,
        default: null,
    },
})

const emit = defineEmits(['update:modelValue'])

const state = reactive({
    signingAgain: false,
})

const signedAt = computed(() => {
    const value = props.existing?.signed_at
    if (!value) {
        return ''
    }
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })
})

// The warning goes away as soon as the signature is complete.
const errorVisible = computed(() => props.showError && !signatureIsComplete(props.modelValue))

function update(patch: Partial<FormSignature>) {
    emit('update:modelValue', { ...props.modelValue, ...patch })
}

function signAgain() {
    state.signingAgain = true
    emit('update:modelValue', { ...emptySignature(), ...(props.prefill ?? {}), image: '' })
}

/** Back to the signature the report has: nothing new is sent. */
function keepExisting() {
    state.signingAgain = false
    emit('update:modelValue', emptySignature())
}

// The report's signature can arrive after the block is shown: then the
// details filled in for a new signature are dropped again.
watch(() => props.existing, (existing) => {
    if (existing && !state.signingAgain) {
        emit('update:modelValue', emptySignature())
    }
})

// A form not yet signed starts with the signer's details filled in. A signed
// report sends nothing until someone chooses to sign again.
onMounted(() => {
    if (!props.existing && props.prefill && !props.modelValue.name && !props.modelValue.image) {
        emit('update:modelValue', { ...emptySignature(), ...props.prefill, image: '' })
    }
})
</script>
