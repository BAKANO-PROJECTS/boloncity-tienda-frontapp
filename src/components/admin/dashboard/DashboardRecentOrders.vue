<script setup lang="ts">
import { useRouter } from 'vue-router'
import type { OrderDTO } from '@/services/OrderService'
import { relativeTime, statusLabel } from '@/components/admin/order-detail/orderStory'
import { money } from './useDashboard'

defineProps<{ orders: OrderDTO[] }>()
const router = useRouter()
</script>

<template>
  <section class="recent cui-panel">
    <header class="recent__head">
      <h2>Últimos pedidos</h2>
      <button type="button" class="recent__link" @click="router.push('/admin/ordenes')">Ver todos <i class="fa-solid fa-arrow-right" aria-hidden="true" /></button>
    </header>
    <div v-if="!orders.length" class="cui-empty">
      <i class="fa-solid fa-mug-hot" aria-hidden="true" />
      <strong>Sin pedidos todavía</strong>
      <p>Todavía no hay pedidos en este período.</p>
    </div>
    <ul v-else class="recent__list">
      <li v-for="order in orders" :key="order._id">
        <button type="button" class="recent__row" @click="router.push(`/admin/ordenes/${order._id}`)">
          <span class="recent__who">
            <strong>{{ order.customerName || order.customerEmail }}</strong>
            <small>{{ order.orderNumber }} · {{ order.branch?.name || 'Sin sucursal' }} · {{ relativeTime(order.createdAt) }}</small>
          </span>
          <span class="status-pill" :data-status="order.status">{{ statusLabel(order.status) }}</span>
          <span class="recent__total">{{ money(order.total) }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
.recent { display: flex; flex: 1 1 auto; flex-direction: column; gap: 0.5rem; min-width: 0; padding: 1rem; }

.recent__head {
  align-items: center;
  display: flex;
  gap: 0.5rem;
  justify-content: space-between;

  h2 { font-size: 1rem; font-weight: 800; letter-spacing: -0.02em; margin: 0; }
}

.recent__link {
  align-items: center;
  background: transparent;
  border-radius: 999px;
  color: var(--admin-accent);
  display: inline-flex;
  font-size: 0.8rem;
  font-weight: 800;
  gap: 0.35rem;
  min-height: 44px;
  padding: 0 0.75rem;

  &:hover { background: var(--admin-accent-soft); }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
  i { font-size: 0.65rem; }
}

.recent__list { display: flex; flex-direction: column; list-style: none; margin: 0 -0.5rem; padding: 0; }

.recent__row {
  align-items: center;
  background: transparent;
  border-radius: 12px;
  color: var(--admin-text);
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.75rem;
  min-height: 44px;
  padding: 0.65rem 0.5rem;
  text-align: left;
  transition: background-color 0.2s ease;
  width: 100%;

  &:hover { background: var(--admin-hover); }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: -2px; }
}

.recent__list li + li .recent__row { border-top: 1px solid var(--admin-line); border-radius: 0; }

.recent__who {
  display: flex;
  flex: 1 1 100%;
  flex-direction: column;
  min-width: 0;

  strong { font-size: 0.88rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  small { color: var(--admin-muted); font-size: 0.74rem; }
}

.recent__total { font-size: 0.9rem; font-variant-numeric: tabular-nums; font-weight: 800; margin-left: auto; min-width: 4.5rem; text-align: right; }

@media (min-width: 640px) {
  .recent__who { flex: 1 1 200px; }
}

@media (prefers-reduced-motion: reduce) {
  .recent__row { transition: none; }
}
</style>
