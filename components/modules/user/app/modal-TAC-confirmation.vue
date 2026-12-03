<template>
    <div>
        <Modal size="xs" :title="props.title ? props.title : $t('confirmation')" :show="props.isModalOpen"
            @close="closeModal">
            <template #modal-body>
                <div>
                    <div class="mx-auto max-w-sm md:max-w-md mt-16 relative"
                        v-if="!props.selectedApp?.is_one_time_fee && props.selectedApp?.generic_name === null && !isYearlySubscription">
                        <div class="flex justify-center">
                            <fieldset aria-label="Payment frequency">
                                <RadioGroup v-model="state.formApp.frequency"
                                    class="grid grid-cols-2 gap-x-1 rounded-full p-2 text-center text-xs font-semibold leading-5 ring-1 ring-inset ring-gray-200">
                                    <RadioGroupOption as="template" v-for="option in frequencies" :key="option.value"
                                        :value="option" v-slot="{ checked }">
                                        <div
                                            :class="[checked ? 'bg-tertiary text-white' : 'text-gray-500', 'cursor-pointer rounded-full px-2.5 py-1']">
                                            <span v-if="option.label === 'Monthly'">
                                                {{ $t('apps.form.monthly') }}
                                            </span>
                                            <span v-else-if="option.label === 'Annually'">
                                                {{ $t('apps.form.annually') }}
                                            </span>
                                            <span v-else>
                                                {{ option.label }}
                                            </span>
                                        </div>
                                    </RadioGroupOption>
                                </RadioGroup>
                            </fieldset>
                        </div>
                        <div class="absolute right-11 -top-10 sm:right-16 sm:-top-10 md:right-24 md:-top-11">
                            <div class="relative">
                                <img src="/img/icons/discount-badge.svg" alt="Discount" width="73px">
                                <div class="text-xxs text-center font-semibold text-white absolute top-8 right-5 w-10">
                                    <p class="text-center" :class="language.locale.value === 'dk' && 'ml-1.5'">
                                        {{ $t('subscription.discount.discount') }}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="text-muted-400" :class="!props.selectedApp?.is_one_time_fee && 'mt-5'"
                        v-if="props.selectedApp?.generic_name === null">
                        <div class="font-san" v-if="props.selectedApp?.is_one_time_fee">
                            {{ formatPrice(props.selectedApp?.price) }}
                            {{ $t('excludeVat') }}
                        </div>
                        <div class="font-sans" v-else>
                            <span v-if="state.formApp.frequency.value === 'monthly'">
                                {{ formatPrice(props.selectedApp?.monthly_price) }}
                                <span class="lowercase">/{{ $t('apps.month') }}</span>
                            </span>
                            <span v-else>
                                <span>
                                    {{ formatPrice(props.selectedApp?.yearly_price, { perYear: true }) }}
                                    <span class="lowercase">/{{ $t('apps.year') }}</span>
                                </span>
                            </span>
                            {{ $t('excludeVat') }}
                        </div>
                    </div>
                    <!-- Catalogue apps showed neither name nor price here, which
                         was tolerable while the only way in was tapping the tile
                         you had just read. A deep link (the AI usage screen's
                         "Buy more") lands straight on this dialog, so what is
                         being bought and what it costs has to be on it. -->
                    <div v-if="props.selectedApp?.generic_name && props.selectedApp?.is_one_time_fee"
                        class="rounded-lg bg-gray-50 px-4 py-3">
                        <p class="text-sm font-semibold text-gray-900">{{ props.selectedApp?.name }}</p>
                        <p class="mt-0.5 text-sm tabular-nums text-gray-600">
                            {{ formatPrice(props.selectedApp?.price) }} {{ $t('excludeVat') }}
                            <span v-if="Number(state.formApp.quantity) > 1">
                                &middot; {{ formatPrice(props.selectedApp?.price, { quantity: Number(state.formApp.quantity) }) }}
                                {{ $t('apps.form.inTotal') }}
                            </span>
                        </p>
                    </div>

                    <!-- The setup fee is charged on the same checkout as the first
                         period (NexiRepository::createAppPayment), so the customer
                         has to see it here, before confirming, not first in Nexi. -->
                    <div v-if="setupFee" class="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 rounded-lg bg-gray-50 px-4 py-3 text-sm">
                        <span>
                            <span class="font-semibold text-gray-900">{{ $t('apps.form.setupFee') }}</span>
                            <span class="block text-xs text-gray-500">{{ $t('apps.form.setupFeeHint') }}</span>
                        </span>
                        <span class="tabular-nums text-gray-900">+ {{ formatPrice(setupFee) }} {{ $t('excludeVat') }}</span>
                    </div>

                    <!-- Apps can be bought on every plan, the free account too. When
                         a free account is about to pay as much per month as Basis
                         costs, say so: Basis lifts the three-citizen limit. -->
                    <div v-if="basisUpgradePrice" class="mt-3 rounded-lg border border-primary/30 bg-primary-50 px-4 py-3 text-sm">
                        <p class="text-gray-700">{{ $t('apps.form.freePlanUpgrade', { price: formatPrice(basisUpgradePrice) }) }}</p>
                        <NuxtLink to="/subscription/subscribe" class="mt-1 inline-block font-semibold text-tertiary hover:text-tertiary/90"
                            @click="closeModal">
                            {{ $t('apps.form.seePlans') }}
                        </NuxtLink>
                    </div>

                    <div class="space-y-3" :class="!props.selectedApp?.is_one_time_fee ? 'mt-5' : 'mt-5'">
                        <div v-if="props.selectedApp?.is_quantifiable" class="flex items-center gap-x-3">
                            <div class="w-28">
                                <FormNumberField name="quantity" placeholder="0" v-model="state.formApp.quantity"
                                    @input="validateAppQuantity" />
                            </div>
                            <!-- A one-time fee is not a seat. Asking "how many
                                 licences" when someone is buying prepaid AI
                                 capacity names the wrong thing and makes a
                                 straightforward purchase read as confusing. -->
                            <p class="text-sm">
                                {{ props.selectedApp?.is_one_time_fee
                                    ? $t('apps.form.howManyDoYouWant')
                                    : $t('apps.form.howManyLicensesDoYouWant') }}?
                            </p>
                        </div>
                        <!-- Optional paid help with setting the app up: a one-time
                             line on the same checkout, only when the store offers it. -->
                        <div v-if="assistedSetupPrice"
                            class="flex cursor-pointer items-start gap-x-3 rounded-lg border px-4 py-3 transition"
                            :class="state.formApp.assistedSetup ? 'border-primary/30 bg-primary-50' : 'border-gray-200 bg-white'"
                            @click="state.formApp.assistedSetup = !state.formApp.assistedSetup">
                            <FormCheckbox :value="state.formApp.assistedSetup" class="mt-0.5" />
                            <div class="flex-1">
                                <p class="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold text-gray-900">
                                    <span>{{ $t('apps.form.assistedSetup') }}</span>
                                    <span class="tabular-nums">+ {{ formatPrice(assistedSetupPrice) }} {{ $t('excludeVat') }}</span>
                                </p>
                                <p class="mt-0.5 text-xs text-gray-500">{{ $t('apps.form.assistedSetupHint') }}</p>
                            </div>
                        </div>
                        <div class="w-fit flex items-center cursor-pointer"
                            @click="state.formTAC.agreeToTerms = !state.formTAC.agreeToTerms">
                            <FormCheckbox :value="state.formTAC.agreeToTerms" />
                            <span class="text-sm">
                                {{ $t('apps.iHaveReadAndAcceptThe') }}
                                <span class="cursor-pointer text-tertiary hover:text-tertiary/90"
                                    @click="navigateToTAC">
                                    {{ $t('apps.termsAndConditions') }}
                                </span>
                            </span>
                        </div>
                        <span v-if="state.agreeToTermsValidation" class="text-sm text-red-500">
                            <span>{{ $t('apps.agreetoTAC') }}</span>
                        </span>
                    </div>
                </div>
                <div class="mt-5 flex gap-x-3">
                    <FormButton @click="closeModal" class="w-full">
                        {{ $t('cancel') }}
                    </FormButton>
                    <FormButton buttonStyle="primary" @click="handleConfirmation" class="w-full">
                        {{ $t('confirm') }}
                    </FormButton>
                </div>
            </template>
        </Modal>
    </div>
</template>


<script setup lang="ts">
import { RadioGroup, RadioGroupOption } from '@headlessui/vue'
import { useAmountFormatter } from '@/composables/amountFormatter'
import { useI18n } from "vue-i18n"
import { useUserStore } from '@/store/user'
import { dealService } from '@/components/api/user/DealService'

const props = defineProps({
    isModalOpen: {
        type: Boolean,
        required: true,
    },
    message: {
        type: String,
        required: false,
    },
    selectedApp: {
        type: Object,
        required: true,
    },
    title: {
        type: String,
        required: false,
    },
})

const emit = defineEmits(['close', 'confirmAppActivation'])
const { formatPrice } = useAmountFormatter()
const language = useI18n()
const userStore = useUserStore() as any
const frequencies = [
    { value: 'monthly', label: 'Monthly', priceSuffix: '/month' },
    { value: 'annually', label: 'Annually', priceSuffix: '/year' },
]

const isYearlySubscription = computed(() =>
    ['yearly', 'custom_yearly'].includes(userStore.getUser?.user_subscription?.type)
)

const state = reactive({
    agreeToTermsValidation: false,
    formTAC: {
        agreeToTerms: false
    },
    formApp: {
        quantity: '1',
        frequency: frequencies[0],
        assistedSetup: false,
    }
})

watch(() => props.isModalOpen, (isModalOpen: any) => {
    if (isModalOpen) {
        state.agreeToTermsValidation = false
        state.formTAC.agreeToTerms = false
        state.formApp.assistedSetup = false
        state.formApp.frequency = isYearlySubscription.value ? frequencies[1] : frequencies[0]
        loadBasisPrice()
    }
})

const assistedSetupPrice = computed(() => Number(props.selectedApp?.assisted_setup_price) || 0)

// Same rule as the checkout: a recurring, paid app carries its setup fee.
const setupFee = computed(() => {
    const app = props.selectedApp

    return !app?.is_free && !app?.is_one_time_fee ? Number(app?.setup_fee) || 0 : 0
})

const basisMonthlyPrice = ref<number>(0)

const basisUpgradePrice = computed(() => {
    const app = props.selectedApp
    if (userStore.getUser?.free_account !== true || app?.is_free || app?.is_one_time_fee || !basisMonthlyPrice.value) {
        return 0
    }

    return Number(app?.monthly_price) >= basisMonthlyPrice.value ? basisMonthlyPrice.value : 0
})

async function loadBasisPrice() {
    if (basisMonthlyPrice.value || userStore.getUser?.free_account !== true) {
        return
    }
    try {
        const response = await dealService.getDeals()
        const basis = (response?.data ?? []).find((deal: any) => deal?.name === 'Basis')
        basisMonthlyPrice.value = Number(basis?.monthly_price) || 0
    } catch {
        // The hint is a nicety; the purchase works without it.
    }
}

function closeModal() {
    emit('close')
}

function handleConfirmation() {
    if (!state.formTAC.agreeToTerms) {
        state.agreeToTermsValidation = true
    } else {
        state.agreeToTermsValidation = false
        emit('confirmAppActivation', state.formApp)
        emit('close')
    }
}

function validateAppQuantity(event: Event) {
    const input = event.target as HTMLInputElement

    // Remove non-digit characters and limit to 10 digits
    let cleanedValue = input.value.replace(/[^0-9]/g, '').slice(0, 10)

    // Convert to number
    let numericValue = parseInt(cleanedValue, 10)

    // If the value is 0 or invalid, default to 1
    if (isNaN(numericValue) || numericValue <= 0) {
        numericValue = 1
    }

    input.value = numericValue.toString()
    state.formApp.quantity = input.value
}

async function navigateToTAC() {
    await navigateTo('https://citizenone.dk/vilkaarogbetingelser/', {
        external: true,
        open: {
            target: '_blank',
        }
    })
}
</script>