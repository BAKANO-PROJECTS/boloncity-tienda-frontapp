<script setup lang="ts">
import type { AbandonedCartRow } from '@/services/CartTrackingService'
import { relativeTime } from '@/components/admin/order-detail/orderStory'
import { dinero, etiquetaEstado, filtros } from './carts'

/** Lista de carritos con filtro por estado y el botón para mandar el recordatorio. */
defineProps<{ carts: AbandonedCartRow[]; loading: boolean; filtro: string; enviando: string }>()
defineEmits<{ filter: [value: string]; remind: [row: AbandonedCartRow] }>()
</script>

<template>
  <section class="list cui-panel">
    <div class="list__filters">
      <div class="cui-segments" role="group" aria-label="Filtrar carritos">
        <button v-for="f in filtros" :key="f.value" type="button" :class="{ 'is-active': filtro === f.value }" :aria-pressed="filtro === f.value" @click="$emit('filter', f.value)">{{ f.label }}</button>
      </div>
    </div>

    <div v-if="loading" class="sk" aria-hidden="true"><span v-for="n in 4" :key="n" /></div>
    <div v-else-if="!carts.length" class="cui-empty">
      <i class="fa-solid fa-cart-shopping" aria-hidden="true" />
      <p>No hay carritos {{ filtro ? 'con ese estado' : 'registrados todavía' }}.</p>
    </div>
    <ul v-else>
      <li v-for="row in carts" :key="row.id" class="cart">
        <div class="cart__who">
          <strong>{{ row.customerName || 'Sin nombre' }}</strong>
          <small>
            <template v-if="row.customerPhone">{{ row.customerPhone }}</template>
            <template v-if="row.customerPhone && row.customerEmail"> · </template>
            <template v-if="row.customerEmail">{{ row.customerEmail }}</template>
            <em v-if="!row.customerPhone && !row.customerEmail">sin datos de contacto</em>
          </small>
        </div>
        <div class="cart__what">
          <b>{{ dinero(row.subtotal) }}</b>
          <small>{{ row.items }} {{ row.items === 1 ? 'producto' : 'productos' }}<template v-if="row.branch"> · {{ row.branch }}</template></small>
        </div>
        <div class="cart__state">
          <span class="badge" :data-state="row.status">{{ etiquetaEstado[row.status] || row.status }}</span>
          <small v-if="row.recoveredOrderNumber" class="cart__won"><i class="fa-solid fa-check" aria-hidden="true" /> {{ row.recoveredOrderNumber }} · {{ dinero(row.recoveredTotal) }}</small>
          <small v-else-if="row.clickedAt">Abrió el link</small>
          <small v-else>{{ relativeTime(row.lastActivityAt) }}</small>
          <small v-if="row.notifyError" class="cart__err">{{ row.notifyError }}</small>
        </div>
        <button
          v-if="(row.customerPhone || row.customerEmail) && row.status !== 'recovered'"
          type="button"
          class="cui-btn cui-btn--primary cart__send"
          :disabled="enviando === row.id"
          @click="$emit('remind', row)"
        >
          <i :class="enviando === row.id ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-paper-plane'" aria-hidden="true" /> {{ enviando === row.id ? 'Enviando' : 'Recordar' }}
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
.list {
  display: flex;
  flex-direction: column;
  overflow: hidden;

  ul { display: flex; flex-direction: column; list-style: none; margin: 0; padding: 0; }
}

// Los 6 filtros no caben en un celular: se desliza la barra, no la página.
.list__filters {
  border-bottom: 1px solid var(--admin-line);
  overflow-x: auto;
  padding: 0.65rem;
  scrollbar-width: none;

  &::-webkit-scrollbar { display: none; }

  .cui-segments { width: max-content; min-width: 100%; }
  .cui-segments button { flex: 1 0 auto; min-height: 44px; padding: 0.45rem 0.85rem; white-space: nowrap; }
}

.sk { display: flex; flex-direction: column; gap: 0.5rem; padding: 0.75rem; span { animation: sk 1.2s ease-in-out infinite; background: var(--admin-hover); border-radius: 12px; height: 56px; } }
@keyframes sk { 50% { opacity: 0.45; } }

// Celular: cada carrito es una tarjeta apilada. Desde 720px: una fila.
.cart {
  border-top: 1px solid var(--admin-line);
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
  padding: 0.9rem 1rem;

  &:first-child { border-top: 0; }
  small { color: var(--admin-muted); font-size: 0.74rem; }
}

.cart__who { display: flex; flex-direction: column; min-width: 0; strong { font-size: 0.92rem; } small { overflow-wrap: anywhere; } }
.cart__what { align-items: baseline; display: flex; flex-wrap: wrap; gap: 0.15rem 0.5rem; b { font-variant-numeric: tabular-nums; } }
.cart__state { align-items: flex-start; display: flex; flex-direction: column; gap: 0.2rem; min-width: 0; }
.cart__state small { overflow-wrap: anywhere; }
.cart .cart__won { color: var(--admin-success); font-weight: 700; }
.cart .cart__err { color: var(--admin-danger); }
.cart__send { min-height: 44px; width: 100%; }

.badge {
  background: var(--admin-hover);
  border-radius: 999px;
  color: var(--admin-muted);
  font-size: 0.72rem;
  font-weight: 800;
  padding: 0.2rem 0.6rem;

  &[data-state='pending'] { background: var(--admin-warning-soft); color: var(--admin-warning); }
  &[data-state='notified'] { background: var(--admin-info-soft); color: var(--admin-info); }
  &[data-state='recovered'] { background: var(--admin-success-soft); color: var(--admin-success); }
  &[data-state='unreachable'] { background: var(--admin-danger-soft); color: var(--admin-danger); }
}

@media (min-width: 720px) {
  .cart { align-items: center; flex-flow: row wrap; gap: 0.5rem 1rem; }
  .cart__who { flex: 1 1 220px; }
  .cart__what { flex: 0 0 120px; flex-direction: column; gap: 0; }
  .cart__state { flex: 1 1 170px; }
  .cart__send { margin-left: auto; width: auto; }
}

@media (prefers-reduced-motion: reduce) {
  .sk span { animation: none; }
}
</style>
