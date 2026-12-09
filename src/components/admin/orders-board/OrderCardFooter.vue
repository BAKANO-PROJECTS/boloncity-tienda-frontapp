<script setup lang="ts">
import { computed } from 'vue'
import type { OrderDTO } from '@/services/OrderService'
import { getNextOrderStatus, getOrderStatusLabel, orderStatusLabels, type OrderStatus } from '@/composables/useOrdersBoard'

/** Pie de la tarjeta: la acción principal ("Pasar a…") y las herramientas (nota, ticket, historial, cancelar). */
const props = defineProps<{
  order: OrderDTO
  status: OrderStatus
  /** Tarjeta sin pagar: no se ofrece avanzar. */
  unpaid: boolean
  canCancel?: boolean
}>()

const emit = defineEmits<{
  (event: 'advance', order: OrderDTO, status: OrderStatus): void
  (event: 'note', order: OrderDTO): void
  (event: 'print', order: OrderDTO): void
  (event: 'cancel', order: OrderDTO): void
}>()

// Los delivery normalmente avanzan solos con el webhook de Picker, pero el cajero
// puede moverlos manualmente (queda auditado) si Picker no reporta.
// Un retiro en local salta «En reparto»: de «Listas para retiro» pasa directo a entregado.
const nextStatus = computed(() => getNextOrderStatus(props.status, props.order.deliveryType))
const nextStatusLabel = computed(() => (nextStatus.value ? getOrderStatusLabel(nextStatus.value, props.order.deliveryType) : ''))
const finishesPickup = computed(() => props.order.deliveryType === 'pickup' && nextStatus.value === 'delivered')
// El texto del botón que cierra un retiro: «Entregado al cliente», no «mover a Retiradas».
const advanceLabel = computed(() => (finishesPickup.value ? 'Entregado al cliente' : `Pasar a ${nextStatusLabel.value}`))
// Un pedido ya cancelado o ya entregado no se cancela.
const showCancel = computed(() => props.canCancel && !['cancelled', 'delivered'].includes(props.order.status))

const auditEntries = computed(() => [...(props.order.audit || [])].slice(-4).reverse())
const auditLabels: Record<string, string> = { created: 'Pedido recibido', payment_confirmed: 'Pago confirmado', status_change: 'Estado actualizado', note_added: 'Nota agregada', user_assigned: 'Usuario asignado', branch_assigned: 'Sucursal asignada' }
function auditText(entry: NonNullable<OrderDTO['audit']>[number]) { return entry.details || (entry.toValue ? orderStatusLabels[entry.toValue as OrderStatus] || entry.toValue : auditLabels[entry.action] || 'Actualización') }
function auditTime(timestamp: string) { return new Date(timestamp).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' }) }
</script>

<template>
  <div class="footer">
    <button
      v-if="nextStatus && !unpaid"
      type="button"
      class="footer__advance"
      :class="{ 'is-finish': finishesPickup }"
      @click="emit('advance', order, nextStatus)"
    >
      <span>{{ advanceLabel }}</span>
      <i :class="['fa-solid', finishesPickup ? 'fa-hand-holding-heart' : 'fa-arrow-right']" aria-hidden="true" />
    </button>
    <p v-else-if="nextStatus && unpaid" class="footer__blocked">
      <i class="fa-solid fa-lock" aria-hidden="true" /> No preparar: falta el pago
    </p>

    <div class="footer__tools">
      <button type="button" title="Agregar nota" aria-label="Agregar nota" @click="emit('note', order)"><i class="fa-solid fa-note-sticky" aria-hidden="true" /></button>
      <button type="button" title="Imprimir ticket" aria-label="Imprimir ticket" @click="emit('print', order)"><i class="fa-solid fa-print" aria-hidden="true" /></button>
      <details v-if="auditEntries.length" class="footer__history">
        <summary title="Últimos movimientos" aria-label="Últimos movimientos"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true" /></summary>
        <ol>
          <li v-for="entry in auditEntries" :key="`${entry.action}-${entry.timestamp}`">
            <strong>{{ auditLabels[entry.action] || 'Actualización' }}</strong>
            <small>{{ auditText(entry) }} · {{ auditTime(entry.timestamp) }}</small>
          </li>
        </ol>
      </details>
      <!-- Cancelar va aparte y en rojo: la acción que no se deshace no se mezcla con nota o ticket. -->
      <button v-if="showCancel" type="button" class="is-danger" title="Cancelar orden" aria-label="Cancelar orden" @click.stop="emit('cancel', order)"><i class="fa-solid fa-ban" aria-hidden="true" /></button>
    </div>
  </div>
</template>

<style scoped lang="scss">
/* Sin position: el historial se ancla a la tarjeta (.order-card es la que tiene position: relative). */
.footer {
  align-items: center;
  border-top: 1px solid var(--admin-line);
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.6rem 0.65rem 0.65rem 0.85rem;
}

.footer__advance,
.footer__blocked {
  align-items: center;
  border-radius: 12px;
  display: flex;
  flex: 1 1 100%;
  font-weight: 800;
  gap: 0.5rem;
  margin: 0;
  min-height: 48px;
  padding: 0.55rem 0.9rem;
}

.footer__advance {
  background: var(--admin-accent);
  color: var(--admin-on-accent);
  font-size: 0.88rem;
  justify-content: space-between;
  text-align: left;
  transition: filter 0.2s ease, transform 0.12s ease;

  &:hover { filter: brightness(1.08); }
  &:active { transform: scale(0.98); }
  &:focus-visible { outline: 2px solid var(--admin-yellow); outline-offset: 2px; }
  &.is-finish { background: var(--admin-yellow); color: var(--admin-on-yellow); }
}

.footer__blocked { background: var(--admin-danger-soft); color: var(--admin-danger); font-size: 0.82rem; gap: 0.45rem; }

.footer__tools {
  align-items: center;
  display: flex;
  flex: 1 1 100%;
  gap: 0.4rem;

  > button, summary {
    align-items: center;
    background: transparent;
    border: 1px solid var(--admin-line);
    border-radius: 12px;
    color: var(--admin-muted);
    cursor: pointer;
    display: flex;
    height: 44px;
    justify-content: center;
    list-style: none;
    width: 44px;

    &:hover { background: var(--admin-hover); color: var(--admin-text); }
    &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
  }

  summary::-webkit-details-marker { display: none; }

  > .is-danger { margin-left: auto; }
  > .is-danger:hover { background: var(--admin-danger-soft); border-color: transparent; color: var(--admin-danger); }
}

.footer__history {
  position: static;

  &[open] summary { background: var(--admin-accent-soft); color: var(--admin-accent); }

  ol {
    background: var(--admin-surface-2);
    border: 1px solid var(--admin-line);
    border-radius: 12px;
    bottom: 3.9rem;
    box-shadow: var(--admin-shadow-lg);
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    left: 0.85rem;
    list-style: none;
    margin: 0.5rem 0 0;
    padding: 0.65rem 0.75rem;
    position: absolute;
    right: 0.65rem;
    z-index: 3;
  }

  li { display: flex; flex-direction: column; }
  strong { font-size: 0.76rem; }
  small { color: var(--admin-muted); font-size: 0.72rem; }
}

@media (prefers-reduced-motion: reduce) {
  .footer__advance { transition: none; }
}
</style>
