<script setup lang="ts">
import { computed } from 'vue'
import type { OrderDTO } from '@/services/OrderService'
import { formatOrderCurrency, getOrderItemCount, type OrderStatus } from '@/composables/useOrdersBoard'
import OrderCardDelivery from '@/components/admin/orders-board/OrderCardDelivery.vue'
import OrderCardFooter from '@/components/admin/orders-board/OrderCardFooter.vue'
import { useOrderTimer } from '@/components/admin/orders-board/useOrderTimer'

const props = defineProps<{
  order: OrderDTO
  status: OrderStatus
  driverLoading?: boolean
  /** Solo administración general cancela; el backend lo vuelve a validar. */
  canCancel?: boolean
}>()

const emit = defineEmits<{
  (event: 'open', orderId: string): void
  (event: 'advance', order: OrderDTO, status: OrderStatus): void
  (event: 'note', order: OrderDTO): void
  (event: 'driver', order: OrderDTO): void
  (event: 'print', order: OrderDTO): void
  (event: 'cancel', order: OrderDTO): void
}>()

const isDelivery = computed(() => props.order.deliveryType === 'delivery')
// El bloque de delivery solo se muestra cuando ya existe una reserva de Picker real.
// Los programados no la tienen hasta pasar a "Listas para recolección".
const hasPickerBooking = computed(() => Boolean(props.order.picker?.bookingId))

// Estado de pago, claro para el cajero:
//  - Efectivo: se cobra al entregar (normal que esté "pendiente").
//  - Tarjeta pagada: PayPhone confirmó (hay transactionId).
//  - Tarjeta SIN pagar: no completó el pago — NO preparar hasta validar.
const payment = computed(() => {
  if (props.order.paymentMethod === 'cash') return { tone: 'cash', icon: 'fa-money-bill-wave', label: 'Efectivo · cobrar al entregar' }
  if (props.order.payphone?.transactionId) return { tone: 'ok', icon: 'fa-circle-check', label: 'Pagado con tarjeta' }
  return { tone: 'danger', icon: 'fa-triangle-exclamation', label: 'Tarjeta sin pagar' }
})
const payChip = computed(() => ({ ok: 'cui-chip--good', danger: 'cui-chip--bad' }[payment.value.tone] || ''))

const { elapsedLabel, elapsedTone, isFresh } = useOrderTimer(() => props.order, () => props.status)
const timerChip = computed(() => ({ ok: '', warn: 'cui-chip--warn', late: 'cui-chip--bad' })[elapsedTone.value])

const scheduledLabel = computed(() =>
  props.order.scheduledFor
    ? new Date(props.order.scheduledFor).toLocaleString('es-EC', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '')
</script>

<template>
  <article
    class="order-card"
    :class="[`is-${status}`, { 'is-fresh': isFresh, 'is-unpaid': payment.tone === 'danger' }]"
    :data-order-id="order._id"
  >
    <button class="order-card__main" type="button" :aria-label="`Abrir ${order.orderNumber}`" @click="emit('open', order._id)">
      <span class="order-card__top">
        <span class="order-card__drag-handle" title="Arrastra a otra columna" aria-label="Arrastrar orden" @click.stop><i class="fa-solid fa-grip-vertical" aria-hidden="true" /></span>
        <strong class="order-card__number">{{ order.orderNumber }}</strong>
        <span v-if="elapsedLabel" class="cui-chip order-card__timer" :class="timerChip" :title="`Hace ${elapsedLabel}`">
          <i class="fa-regular fa-clock" aria-hidden="true" /> {{ elapsedLabel }}
        </span>
      </span>

      <span class="order-card__customer">{{ order.customerName || order.customerEmail || 'Cliente' }}</span>

      <span class="order-card__facts">
        <span class="cui-chip order-card__mode" :class="isDelivery ? 'is-delivery' : 'cui-chip--accent'">
          <i :class="['fa-solid', isDelivery ? 'fa-motorcycle' : 'fa-store']" aria-hidden="true" /> {{ isDelivery ? 'Delivery' : 'Retiro' }}
        </span>
        <span>{{ getOrderItemCount(order) }} {{ getOrderItemCount(order) === 1 ? 'producto' : 'productos' }}</span>
        <strong>{{ formatOrderCurrency(order.total) }}</strong>
      </span>

      <span class="cui-chip order-card__pay" :class="payChip">
        <i :class="['fa-solid', payment.icon]" aria-hidden="true" /> {{ payment.label }}
        <i v-if="order.billing?.docNumber" class="fa-solid fa-file-invoice order-card__invoice" title="Pide factura" role="img" aria-label="Pide factura" />
      </span>

      <span v-if="order.branch?.name" class="order-card__branch"><i class="fa-solid fa-location-dot" aria-hidden="true" /> {{ order.branch.name }}</span>
    </button>

    <div v-if="order.scheduledFor" class="order-card__scheduled">
      <i class="fa-solid fa-calendar-day" aria-hidden="true" />
      <span><strong>Programado</strong> · {{ scheduledLabel }}</span>
    </div>

    <OrderCardDelivery v-if="isDelivery && hasPickerBooking && order.picker" :picker="order.picker" />

    <OrderCardFooter
      :order="order"
      :status="status"
      :unpaid="payment.tone === 'danger'"
      :can-cancel="canCancel"
      @advance="(o, next) => emit('advance', o, next)"
      @note="emit('note', $event)"
      @print="emit('print', $event)"
      @cancel="emit('cancel', $event)"
    />
  </article>
</template>

<style scoped lang="scss">
.order-card {
  background: var(--admin-surface);
  border: 1px solid var(--admin-line);
  border-radius: 16px;
  box-shadow: var(--admin-shadow);
  color: var(--admin-text);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  transition: box-shadow 0.22s var(--admin-ease), transform 0.22s var(--admin-ease), border-color 0.22s ease;

  // Filo de color del estado: se lee de reojo, sin leer el texto.
  &::before {
    background: var(--st-pending);
    content: '';
    inset: 0 auto 0 0;
    position: absolute;
    width: 4px;
  }

  &:hover { border-color: var(--admin-line-strong); box-shadow: var(--admin-shadow-lg); }

  @each $status in pending, paid, preparing, awaiting_pickup, ready, delivered, cancelled {
    &.is-#{$status}::before { background: var(--st-#{$status}); }
  }

  &.is-delivered, &.is-cancelled { opacity: 0.82; }
  &.is-unpaid { border-color: color-mix(in srgb, var(--admin-danger) 45%, transparent); }

  // Pedido recién llegado: un pulso suave alrededor durante los primeros minutos.
  &.is-fresh { animation: fresh-ring 1.8s var(--admin-ease) 3; }
}

@keyframes fresh-ring {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--admin-yellow) 80%, transparent), var(--admin-shadow); }
  100% { box-shadow: 0 0 0 10px transparent, var(--admin-shadow); }
}

.order-card__main {
  background: transparent;
  color: inherit;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 0.75rem 0.75rem 0.65rem 1rem;
  text-align: left;
  width: 100%;

  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: -2px; border-radius: 16px; }
}

.order-card__top { align-items: center; display: flex; gap: 0.45rem; min-width: 0; }

.order-card__drag-handle {
  align-items: center;
  border-radius: 8px;
  color: var(--admin-subtle);
  cursor: grab;
  display: flex;
  height: 28px;
  justify-content: center;
  margin-left: -0.35rem;
  touch-action: none;
  width: 22px;

  &:hover { background: var(--admin-hover); color: var(--admin-text); }
}

.order-card__number {
  font-size: 1.12rem;
  font-variant-numeric: tabular-nums;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.order-card__timer { font-variant-numeric: tabular-nums; font-weight: 800; margin-left: auto; }

.order-card__customer {
  font-size: 0.95rem;
  font-weight: 700;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-card__facts {
  align-items: center;
  color: var(--admin-muted);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.8rem;
  gap: 0.35rem 0.6rem;

  strong { color: var(--admin-text); font-size: 0.95rem; font-variant-numeric: tabular-nums; margin-left: auto; }
}

.order-card__mode { font-weight: 800; }
.order-card__mode.is-delivery { background: var(--admin-info-soft); color: var(--admin-info); }

.order-card__pay { align-self: flex-start; font-size: 0.74rem; white-space: normal; }
.order-card__pay.cui-chip--bad { font-weight: 800; }
.order-card__invoice { margin-left: 0.2rem; opacity: 0.75; }

.order-card__branch { color: var(--admin-subtle); font-size: 0.72rem; }

.order-card__scheduled {
  align-items: center;
  background: var(--admin-warning-soft);
  border-top: 1px solid var(--admin-line);
  color: var(--admin-text);
  display: flex;
  font-size: 0.78rem;
  gap: 0.5rem;
  padding: 0.55rem 0.75rem 0.55rem 1rem;

  i, strong { color: var(--admin-warning); }
}

:global(.order-card--ghost) { opacity: 0.4; }
:global(.order-card--chosen) { box-shadow: var(--admin-shadow-lg); transform: rotate(1.5deg); }

@media (prefers-reduced-motion: reduce) {
  .order-card { transition: none; }
  .order-card.is-fresh { animation: none; box-shadow: 0 0 0 2px var(--admin-yellow), var(--admin-shadow); }
}
</style>
