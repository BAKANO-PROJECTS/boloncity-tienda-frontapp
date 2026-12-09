<script setup lang="ts">
import { AdminDateRangeFilter, AdminOrdersLineChart } from '@/components/admin'
import type { OrderDTO } from '@/services/OrderService'

/** Plegable con el rango de fechas y el gráfico: secundario frente al tablero, por eso va cerrado. */
defineProps<{ orders: OrderDTO[]; period: 'today' | 'all' | 'range'; loading: boolean }>()
const startDate = defineModel<string>('startDate', { required: true })
const endDate = defineModel<string>('endDate', { required: true })
const activeDatePreset = defineModel<string>('activeDatePreset', { required: true })
const emit = defineEmits<{ apply: [] }>()
</script>

<template>
  <details class="insights cui-panel">
    <summary>
      <i class="fa-solid fa-calendar-days" aria-hidden="true" /> Rango de fechas y gráfico
      <i class="fa-solid fa-chevron-down insights__chev" aria-hidden="true" />
    </summary>
    <div class="insights__body">
      <AdminDateRangeFilter
        :start-date="startDate"
        :end-date="endDate"
        :active-preset="activeDatePreset"
        eyebrow="Filtro de órdenes"
        title="Selecciona el período"
        :loading="loading"
        @update:start-date="startDate = $event; activeDatePreset = ''"
        @update:end-date="endDate = $event; activeDatePreset = ''"
        @preset="activeDatePreset = $event"
        @apply="emit('apply')"
      />
      <AdminOrdersLineChart :orders="orders" :period="period" />
    </div>
  </details>
</template>

<style scoped lang="scss">
.insights {
  box-shadow: none;

  summary {
    align-items: center;
    color: var(--admin-muted);
    cursor: pointer;
    display: flex;
    font-size: 0.84rem;
    font-weight: 800;
    gap: 0.5rem;
    list-style: none;
    min-height: 48px;
    padding: 0 1rem;

    &::-webkit-details-marker { display: none; }
    &:hover { color: var(--admin-text); }
    &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; border-radius: var(--admin-radius); }
  }

  &[open] .insights__chev { transform: rotate(180deg); }
}

.insights__chev { margin-left: auto; transition: transform 0.25s var(--admin-ease); }
.insights__body { display: flex; flex-direction: column; gap: 0.75rem; min-width: 0; padding: 0 0.6rem 0.6rem; }

@media (min-width: 641px) {
  .insights__body { padding: 0 0.75rem 0.75rem; }
}

@media (prefers-reduced-motion: reduce) {
  .insights__chev { transition: none; }
}
</style>
