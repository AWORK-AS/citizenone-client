<template>
    <Modal size="2xl" :show="show" :title="$t('superadmin.companyOrders.catalog.title')" @close="$emit('close')">
        <template #modal-body>
            <div class="space-y-6" data-testid="order-catalog">
                <p class="text-[13px] text-ink-muted">{{ $t('superadmin.companyOrders.catalog.intro') }}</p>

                <section v-for="group in groups" :key="group.key" class="space-y-2" :data-testid="`order-catalog-${group.key}`">
                    <h4 class="text-[11px] uppercase tracking-wide font-semibold text-ink-muted">{{ $t(`superadmin.companyOrders.catalog.group.${group.key}`) }}</h4>

                    <!-- The plans: one per order; choosing another replaces it -->
                    <div v-if="group.key === 'plans'" class="grid gap-3 sm:grid-cols-2">
                        <div v-for="product in group.products" :key="product.product_uuid"
                            class="rounded-xl border p-4 flex flex-col gap-2"
                            :class="inOrder(product) ? 'border-accent bg-[#f0faf9]' : 'border-line bg-white'"
                            data-testid="order-catalog-plan">
                            <div class="flex items-start justify-between gap-2">
                                <span class="text-[15px] font-semibold text-ink">{{ product.name }}</span>
                                <span v-if="inOrder(product)" class="rounded-full bg-white border border-accent px-2 py-0.5 text-[11px] font-semibold text-primary">
                                    {{ $t('superadmin.companyOrders.catalog.inOrder') }}
                                </span>
                                <span v-else-if="product.current" class="rounded-full bg-surface-canvas border border-line px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                                    {{ $t('superadmin.companyOrders.catalog.current') }}
                                </span>
                            </div>
                            <p class="text-[12px] text-ink-muted">
                                {{ $t('superadmin.companyOrders.catalog.includes', { users: product.users ?? 0, departments: product.departments ?? 0 }) }}
                            </p>
                            <p class="text-[13px] text-ink">
                                <span class="font-semibold tabular-nums">{{ dkk(price(product).amount) }}</span>
                                {{ $t(price(product).perKey) }}
                            </p>
                            <div class="mt-auto pt-1">
                                <FormButton :buttonStyle="inOrder(product) ? 'secondary' : 'primary'" :disabled="saving || inOrder(product)"
                                    @click="add(product, 1)" data-testid="order-catalog-choose">
                                    {{ $t(inOrder(product) ? 'superadmin.companyOrders.catalog.chosen' : (hasPlan ? 'superadmin.companyOrders.catalog.switch' : 'superadmin.companyOrders.catalog.choose')) }}
                                </FormButton>
                            </div>
                        </div>
                    </div>

                    <!-- Licences and apps: a quantity each -->
                    <ul v-else class="divide-y divide-line border border-line rounded-xl bg-white">
                        <li v-for="product in group.products" :key="product.product_uuid" class="flex flex-wrap items-center gap-3 px-4 py-2.5"
                            data-testid="order-catalog-item">
                            <div class="flex-1 min-w-[10rem]">
                                <p class="text-[13px] font-medium text-ink">{{ product.name }}</p>
                                <p class="text-[12px] text-ink-muted">
                                    <span class="tabular-nums">{{ dkk(price(product).amount) }}</span> {{ $t(price(product).perKey) }}
                                    <template v-if="quantityInOrder(product) > 0"> · {{ $t('superadmin.companyOrders.catalog.already', { count: quantityInOrder(product) }) }}</template>
                                </p>
                            </div>
                            <label class="sr-only" :for="`catalog_qty_${product.product_uuid}`">{{ $t('superadmin.companyOrders.col.quantity') }}</label>
                            <input :id="`catalog_qty_${product.product_uuid}`" v-model.number="quantities[product.product_uuid]" type="number" min="1" max="1000"
                                class="w-20 text-sm border border-line rounded-lg px-2 py-1.5 outline-none focus:border-accent" data-testid="order-catalog-quantity" />
                            <FormButton buttonStyle="action" :disabled="saving || !validQuantity(product)" @click="add(product, quantities[product.product_uuid])"
                                data-testid="order-catalog-add">
                                <Icon name="ph:plus" class="h-4 w-4" aria-hidden="true" />
                                {{ $t('superadmin.companyOrders.addLine') }}
                            </FormButton>
                        </li>
                    </ul>
                </section>

                <p class="text-[12px] text-ink-muted" data-testid="order-catalog-vat">{{ $t('superadmin.companyOrders.catalog.vat') }}</p>
            </div>
        </template>
    </Modal>
</template>

<script setup lang="ts">
/**
 * The product catalogue on a superadmin order: the plans (Basis, Pro), the
 * extra licences and the apps, priced as the order bills them, ex VAT. The
 * page saves what is chosen (the `add` event, a POST .../lines body).
 */
import { catalogGroups, catalogPrice, orderLinePayload, productKey, type OrderProduct } from '@/composables/superadminOrder'
import { useAmountFormatter } from '@/composables/amountFormatter'

const props = defineProps<{
    show: boolean
    products: OrderProduct[]
    lines: { type: string; product_uuid: string | null; quantity: number }[]
    /** Billed by the year (else by the month), as the order is. */
    yearly: boolean
    saving: boolean
}>()

const emit = defineEmits<{
    close: []
    add: [payload: NonNullable<ReturnType<typeof orderLinePayload>>]
}>()

const { formatAmount } = useAmountFormatter()
const quantities = reactive<Record<string, number>>({})

const groups = computed(() => catalogGroups(props.products))
const hasPlan = computed(() => (props.lines ?? []).some(line => line.type === 'plan'))
const dkk = (value: number) => formatAmount(value, 'DKK')
const price = (product: OrderProduct) => catalogPrice(product, props.yearly)

const lineOf = (product: OrderProduct) => (props.lines ?? []).find(line => `${line.type}:${line.product_uuid}` === productKey(product))
const inOrder = (product: OrderProduct) => !!lineOf(product)
const quantityInOrder = (product: OrderProduct) => lineOf(product)?.quantity ?? 0
const validQuantity = (product: OrderProduct) => orderLinePayload(productKey(product), quantities[product.product_uuid] ?? 1) !== null

watch(() => props.show, (open) => {
    if (open) for (const product of props.products ?? []) quantities[product.product_uuid] = 1
}, { immediate: true })

function add(product: OrderProduct, quantity: unknown) {
    const payload = orderLinePayload(productKey(product), quantity ?? 1)
    if (payload) emit('add', payload)
}
</script>
