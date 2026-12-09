<script setup lang="ts">
import { computed } from 'vue'
import type { OrderDTO } from '@/services/OrderService'
import { absoluteTime, relativeTime, statusIcon, statusLabel } from './orderStory'
import OrderHeroCustomer from './OrderHeroCustomer.vue'
import OrderHeroProgress from './OrderHeroProgress.vue'

const props = defineProps<{
  order: OrderDTO
  canRetry: boolean
  retrying: boolean
}>()

const emit = defineEmits<{
  (e: 'retry'): void
  (e: 'print'): void
}>()

// El backend sí manda `source` (web | whatsapp); el tipo compartido todavía no lo declara.
const source = computed(() => props.order.source || 'web')
</script>

<template>
  <header class="hero">
    <div class="hero__main">
      <div class="hero__id">
        <p class="hero__eyebrow">
          <span class="hero__source" :data-source="source">
            <i :class="source === 'whatsapp' ? 'fa-brands fa-whatsapp' : 'fa-solid fa-globe'" aria-hidden="true" />
            {{ source === 'whatsapp' ? 'Pedido por WhatsApp' : 'Pedido web' }}
          </span>
          <span v-if="order.createdAt" :title="absoluteTime(order.createdAt)">{{ relativeTime(order.createdAt) }} · {{ absoluteTime(order.createdAt) }}</span>
        </p>
        <h1>{{ order.orderNumber }}</h1>
        <span class="status-pill hero__status" :data-status="order.status">
          <i :class="['fa-solid', statusIcon(order.status)]" aria-hidden="true" /> {{ statusLabel(order.status) }}
        </span>
      </div>

      <div class="hero__actions">
        <button type="button" class="hero__btn hero__btn--primary" @click="emit('print')">
          <i class="fa-solid fa-print" aria-hidden="true" /> Imprimir ticket
        </button>
        <button v-if="canRetry" type="button" class="hero__btn" :disabled="retrying" @click="emit('retry')">
          <i class="fa-solid fa-motorcycle" aria-hidden="true" /> {{ retrying ? 'Solicitando…' : 'Reintentar delivery' }}
        </button>
      </div>
    </div>

    <OrderHeroCustomer :order="order" />
    <OrderHeroProgress :order="order" />
  </header>
</template>

<style scoped lang="scss">
.hero {
  background: var(--admin-surface);
  border: 1px solid var(--admin-line);
  border-radius: 22px;
  box-shadow: var(--admin-shadow);
  color: var(--admin-text);
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  overflow: hidden;
  padding: 1.15rem;
  position: relative;

  // Franja de marca arriba: amarillo sobre verde, la firma de Boloncity.
  &::before {
    background: linear-gradient(90deg, var(--admin-accent) 0 70%, var(--admin-yellow) 70% 100%);
    content: '';
    height: 4px;
    inset: 0 0 auto;
    position: absolute;
  }
}

.hero__main { display: flex; flex-direction: column; gap: 1rem; }
.hero__id { display: flex; flex-direction: column; gap: 0.45rem; min-width: 0; }

.hero__eyebrow {
  align-items: center;
  color: var(--admin-muted);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.76rem;
  gap: 0.4rem 0.7rem;
  margin: 0;
}

.hero__source {
  align-items: center;
  background: var(--admin-hover);
  border-radius: 999px;
  color: var(--admin-text);
  display: inline-flex;
  font-weight: 800;
  gap: 0.35rem;
  padding: 0.22rem 0.6rem;

  &[data-source='whatsapp'] { background: var(--admin-success-soft); color: var(--admin-success); }
}

.hero h1 {
  font-size: clamp(1.9rem, 6vw, 2.7rem);
  font-variant-numeric: tabular-nums;
  font-weight: 800;
  letter-spacing: -0.045em;
  line-height: 1;
  margin: 0;
}

.hero__status { align-self: flex-start; font-size: 0.82rem; padding: 0.4rem 0.85rem; }
.hero__status::before { display: none; }

.hero__actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }

.hero__btn {
  align-items: center;
  background: var(--admin-hover);
  border: 1px solid var(--admin-line);
  border-radius: 12px;
  color: var(--admin-text);
  display: inline-flex;
  flex: 1 1 auto;
  font-size: 0.82rem;
  font-weight: 800;
  gap: 0.5rem;
  justify-content: center;
  min-height: 44px;
  padding: 0.6rem 1rem;
  transition: filter 0.2s ease, background 0.2s ease;

  &:hover:not(:disabled) { background: var(--admin-accent-soft); }
  &:disabled { cursor: wait; opacity: 0.6; }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
}

.hero__btn--primary {
  background: var(--admin-yellow);
  border-color: transparent;
  color: var(--admin-on-yellow);

  &:hover:not(:disabled) { background: var(--admin-yellow); filter: brightness(1.05); }
}

@media (min-width: 900px) {
  .hero { padding: 1.4rem 1.5rem; }
  .hero__main { align-items: flex-start; flex-direction: row; justify-content: space-between; }
  .hero__actions { flex-wrap: nowrap; }
  .hero__btn { flex: 0 0 auto; }
}

@media (prefers-reduced-motion: reduce) {
  .hero__btn { transition: none; }
}
</style>
