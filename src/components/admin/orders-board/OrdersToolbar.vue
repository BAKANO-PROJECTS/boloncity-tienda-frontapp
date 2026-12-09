<script setup lang="ts">
import { orderStatusIcons, orderStatuses, orderStatusLabels, type OrderStatus } from '@/composables/useOrdersBoard'

defineProps<{ period: 'today' | 'all' | 'range'; hasActiveFilters: boolean; feedback: string }>()
const searchQuery = defineModel<string>('searchQuery', { required: true })
const statusFilter = defineModel<OrderStatus | 'all'>('statusFilter', { required: true })
const emit = defineEmits<{ period: [period: 'today' | 'all']; reset: [] }>()
</script>

<template>
  <section class="toolbar cui-panel">
    <label class="cui-search toolbar__search">
      <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
      <span class="sr-only">Buscar pedido</span>
      <input v-model.trim="searchQuery" type="search" placeholder="Buscar por número, cliente, teléfono, producto…" autocomplete="off" />
      <button v-if="searchQuery" type="button" aria-label="Limpiar búsqueda" @click="searchQuery = ''"><i class="fa-solid fa-xmark" aria-hidden="true" /></button>
    </label>

    <div class="cui-segments toolbar__period" role="group" aria-label="Periodo">
      <button type="button" :class="{ 'is-active': period === 'today' }" :aria-pressed="period === 'today'" @click="emit('period', 'today')">Hoy</button>
      <button type="button" :class="{ 'is-active': period === 'all' }" :aria-pressed="period === 'all'" @click="emit('period', 'all')">Historial</button>
    </div>

    <div class="chips" role="group" aria-label="Filtrar por estado">
      <button type="button" :class="{ active: statusFilter === 'all' }" :aria-pressed="statusFilter === 'all'" @click="statusFilter = 'all'">Todos</button>
      <button
        v-for="status in orderStatuses"
        :key="status"
        type="button"
        :class="[`is-${status}`, { active: statusFilter === status }]"
        :aria-pressed="statusFilter === status"
        @click="statusFilter = status"
      >
        <i :class="['fa-solid', orderStatusIcons[status]]" aria-hidden="true" /> {{ orderStatusLabels[status] }}
      </button>
    </div>

    <p v-if="searchQuery" class="toolbar__feedback">
      {{ feedback }} <button v-if="hasActiveFilters" type="button" @click="emit('reset')">Limpiar filtros</button>
    </p>
  </section>
</template>

<style scoped lang="scss">
.toolbar { display: flex; flex-wrap: wrap; gap: 0.6rem; padding: 0.6rem; }

.toolbar__search { flex: 1 1 100%; min-width: 0; }
.toolbar__search button { align-items: center; display: flex; justify-content: center; min-height: 44px; min-width: 44px; }

.toolbar__period { flex: 1 1 100%; }
.toolbar__period button { min-height: 44px; }

/* Los chips de estado solo en escritorio: en celular/tablet el tablero ya trae pestañas por estado. */
.chips {
  display: none;
  flex: 1 1 100%;
  gap: 0.35rem;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar { display: none; }

  button {
    align-items: center;
    background: transparent;
    border: 1px solid var(--admin-line);
    border-radius: 999px;
    color: var(--admin-muted);
    display: inline-flex;
    flex: 0 0 auto;
    font-size: 0.76rem;
    font-weight: 700;
    gap: 0.35rem;
    min-height: 44px;
    padding: 0 0.75rem;

    &:hover { background: var(--admin-hover); color: var(--admin-text); }
    &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
    &.active { background: var(--admin-text); border-color: transparent; color: var(--admin-surface); }

    @each $status in pending, paid, preparing, awaiting_pickup, ready, delivered, cancelled {
      &.is-#{$status} i { color: var(--st-#{$status}); }
      &.is-#{$status}.active { background: var(--st-#{$status}); }
      &.is-#{$status}.active i { color: inherit; }
    }
  }
}

.toolbar__feedback {
  color: var(--admin-muted);
  flex: 1 1 100%;
  font-size: 0.78rem;
  margin: 0;

  button { background: none; color: var(--admin-accent); font-weight: 800; margin-left: 0.4rem; min-height: 44px; text-decoration: underline; }
}

.sr-only { clip: rect(0 0 0 0); height: 1px; margin: -1px; overflow: hidden; position: absolute; white-space: nowrap; width: 1px; }

@media (min-width: 641px) {
  .toolbar { padding: 0.7rem; }
  .toolbar__search { flex: 1 1 320px; }
  .toolbar__period { flex: 0 0 auto; min-width: 220px; }
}

@media (min-width: 1100px) {
  .chips { display: flex; }
}
</style>
