<script setup lang="ts">
import { useRouter } from 'vue-router'
import type { OrderDTO } from '@/services/OrderService'
import { absoluteTime, statusLabel } from '@/components/admin/order-detail/orderStory'
import { displayProductName } from '@/utils/productName'
import { money } from './format'

/** Los pedidos del cliente dentro del panel lateral; cada uno abre su detalle. */
defineProps<{ orders: OrderDTO[]; loading: boolean; cancelled: number; unpaid: number }>()
const router = useRouter()
</script>

<template>
  <section class="section">
    <h3>Sus pedidos <small v-if="orders.length">(últimos {{ orders.length }})</small></h3>
    <div v-if="loading" class="sk" aria-hidden="true"><span v-for="n in 3" :key="n" /></div>
    <p v-else-if="!orders.length" class="empty">Todavía no ha hecho pedidos con este correo.</p>
    <ul v-else class="orders">
      <li v-for="order in orders" :key="order._id">
        <button type="button" class="order" @click="router.push(`/admin/ordenes/${order._id}`)">
          <span class="order__top">
            <strong>{{ order.orderNumber }}</strong>
            <span class="status-pill" :data-status="order.status">{{ statusLabel(order.status) }}</span>
          </span>
          <span class="order__items">{{ (order.items || []).map((item) => `${item.quantity}× ${displayProductName(item.name)}`).join(', ') || 'Sin productos' }}</span>
          <span class="order__foot">
            <small>{{ absoluteTime(order.createdAt) }} · {{ order.deliveryType === 'pickup' ? 'Retiro' : 'Delivery' }} · {{ order.paymentMethod === 'cash' ? 'Efectivo' : 'Tarjeta' }}</small>
            <b>{{ money(order.total) }}</b>
          </span>
        </button>
      </li>
    </ul>
    <p v-if="cancelled || unpaid" class="note">
      <i class="fa-solid fa-circle-info" aria-hidden="true" />
      No cuentan en lo gastado:
      <template v-if="unpaid">{{ unpaid }} sin pagar</template><template v-if="unpaid && cancelled"> y </template><template v-if="cancelled">{{ cancelled }} {{ cancelled === 1 ? 'cancelado' : 'cancelados' }}</template>.
    </p>
  </section>
</template>

<style scoped lang="scss">
.section {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;

  h3 { font-size: 0.92rem; font-weight: 800; margin: 0.3rem 0 0; small { color: var(--admin-muted); font-weight: 600; } }
}

.empty { color: var(--admin-muted); font-size: 0.86rem; margin: 0; padding: 0.75rem 0; }
.note { color: var(--admin-muted); font-size: 0.76rem; margin: 0; i { margin-right: 0.3rem; } }

.orders { display: flex; flex-direction: column; gap: 0.5rem; list-style: none; margin: 0; padding: 0; }

.order {
  background: var(--admin-surface);
  border: 1px solid var(--admin-line);
  border-radius: 14px;
  color: var(--admin-text);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.7rem 0.8rem;
  text-align: left;
  transition: border-color 0.2s ease, transform 0.2s var(--admin-ease);
  width: 100%;

  &:hover { border-color: var(--admin-line-strong); transform: translateY(-1px); }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
}

.order__top { align-items: center; display: flex; gap: 0.5rem; justify-content: space-between; strong { font-size: 0.9rem; font-variant-numeric: tabular-nums; } }
.order__items { font-size: 0.82rem; line-height: 1.4; overflow-wrap: break-word; }
.order__foot { align-items: baseline; display: flex; gap: 0.5rem; justify-content: space-between; small { color: var(--admin-muted); font-size: 0.72rem; } b { font-variant-numeric: tabular-nums; white-space: nowrap; } }

.sk {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  span { animation: sk 1.2s ease-in-out infinite; background: var(--admin-hover); border-radius: 12px; height: 64px; }
}

@keyframes sk { 50% { opacity: 0.45; } }

@media (prefers-reduced-motion: reduce) {
  .sk span { animation: none; }
  .order { transition: none; &:hover { transform: none; } }
}
</style>
