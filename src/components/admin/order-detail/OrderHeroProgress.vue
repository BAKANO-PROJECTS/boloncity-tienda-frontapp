<script setup lang="ts">
import { computed } from 'vue'
import type { OrderDTO } from '@/services/OrderService'
import { absoluteTime } from './orderStory'

/** Avance del pedido (riel de pasos) o, si se canceló, quién, por qué y si el cobro sigue vigente. */
const props = defineProps<{ order: OrderDTO }>()

// El ciclo real del pedido. Un retiro en local no pasa por «En entrega».
const isPickup = computed(() => props.order.deliveryType === 'pickup')
const steps = computed(() => isPickup.value
  ? [
      { key: 'pending', label: 'Recibido' },
      { key: 'paid', label: 'Pagado' },
      { key: 'preparing', label: 'En cocina' },
      { key: 'awaiting_pickup', label: 'Listo' },
      { key: 'delivered', label: 'Retirado' },
    ]
  : [
      { key: 'pending', label: 'Recibido' },
      { key: 'paid', label: 'Pagado' },
      { key: 'preparing', label: 'En cocina' },
      { key: 'awaiting_pickup', label: 'Por recoger' },
      { key: 'ready', label: 'En camino' },
      { key: 'delivered', label: 'Entregado' },
    ])

const isCancelled = computed(() => props.order.status === 'cancelled')
const currentIndex = computed(() => steps.value.findIndex((step) => step.key === props.order.status))

// Quién canceló: primero el registro directo; si es un pedido viejo, se rescata de la auditoría.
const cancelledBy = computed(() => {
  if (props.order.cancellation?.byEmail) return props.order.cancellation
  const entry = [...(props.order.audit || [])].reverse().find((item) => item.toValue === 'cancelled')
  if (!entry) return null
  return { byEmail: entry.performedByEmail || 'system', reason: entry.details || '', at: entry.timestamp }
})
// Cancelar no reversa el cobro: hay que avisarlo aquí, arriba, no solo en el panel de pago.
const cardStillCharged = computed(() => Boolean(
  props.order.paymentMethod === 'card'
  && props.order.payphone?.transactionId
  && props.order.payphone?.refund?.status !== 'refunded'))
</script>

<template>
  <div v-if="isCancelled" class="hero__cancelled" role="note">
    <p>
      <i class="fa-solid fa-ban" aria-hidden="true" />
      <span v-if="cancelledBy">Cancelado por <b>{{ cancelledBy.byEmail }}</b><template v-if="cancelledBy.at"> · {{ absoluteTime(cancelledBy.at) }}</template></span>
      <span v-else>Este pedido fue cancelado. Mira la historia para ver quién y por qué.</span>
    </p>
    <p v-if="cancelledBy?.reason" class="hero__cancelled-reason"><b>Motivo:</b> {{ cancelledBy.reason }}</p>
    <p v-if="cardStillCharged" class="hero__cancelled-refund">
      <i class="fa-solid fa-credit-card" aria-hidden="true" />
      <span>El cobro con tarjeta <b>sigue vigente</b>: cancelar no lo anula. Para devolver el dinero usa <b>Devolver</b> en la tarjeta de Pago.</span>
    </p>
  </div>
  <ol v-else class="hero__steps" aria-label="Avance del pedido">
    <li
      v-for="(step, index) in steps"
      :key="step.key"
      :class="{ done: index < currentIndex, current: index === currentIndex }"
      :aria-current="index === currentIndex ? 'step' : undefined"
    >
      <span class="hero__bar" aria-hidden="true" />
      <small>{{ step.label }}</small>
    </li>
  </ol>
</template>

<style scoped lang="scss">
.hero__cancelled {
  background: var(--admin-danger-soft);
  border-radius: 14px;
  color: var(--admin-danger);
  display: flex;
  flex-direction: column;
  font-size: 0.86rem;
  gap: 0.35rem;
  padding: 0.75rem 0.9rem;

  p { margin: 0; }
  > p:first-child { align-items: center; display: flex; font-weight: 700; gap: 0.5rem; }
}

.hero__cancelled-reason { color: var(--admin-text); line-height: 1.45; }

.hero__cancelled-refund {
  align-items: flex-start;
  background: var(--admin-warning-soft);
  border-radius: 10px;
  color: var(--admin-warning);
  display: flex;
  gap: 0.45rem;
  line-height: 1.45;
  padding: 0.5rem 0.65rem;
}

// Riel de avance: barras que se llenan hasta el paso actual.
.hero__steps {
  display: flex;
  gap: 0.35rem;
  list-style: none;
  margin: 0;
  padding: 0;

  li {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    gap: 0.4rem;
    min-width: 0;
  }

  small {
    color: var(--admin-subtle);
    font-size: 0.68rem;
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .done small { color: var(--admin-muted); }
  .current small { color: var(--admin-text); font-weight: 800; }
}

.hero__bar {
  background: var(--admin-line-strong);
  border-radius: 999px;
  height: 6px;

  .done & { background: var(--admin-accent); }
  .current & { background: var(--admin-yellow); box-shadow: 0 0 0 3px color-mix(in srgb, var(--admin-yellow) 30%, transparent); }
}
</style>
