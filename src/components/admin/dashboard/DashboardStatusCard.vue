<script setup lang="ts">
import { statusLabel } from '@/components/admin/order-detail/orderStory'

defineProps<{ items: Array<{ status: string; count: number; percent: number }> }>()
</script>

<template>
  <section class="side-card cui-panel">
    <h2>Pedidos por estado</h2>
    <p v-if="!items.length" class="side-card__empty">Sin pedidos.</p>
    <template v-else>
      <div class="stack" role="img" :aria-label="items.map((s) => `${statusLabel(s.status)}: ${s.count}`).join(', ')">
        <span v-for="item in items" :key="item.status" :style="{ flexGrow: item.percent, background: `var(--st-${item.status})` }" />
      </div>
      <ul class="legend">
        <li v-for="item in items" :key="item.status">
          <i :style="{ background: `var(--st-${item.status})` }" aria-hidden="true" />
          <span>{{ statusLabel(item.status) }}</span>
          <b>{{ item.count }}</b>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped lang="scss">
.side-card {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  min-width: 0;
  padding: 1rem;

  h2 { font-size: 1rem; font-weight: 800; letter-spacing: -0.02em; margin: 0; }
}

.side-card__empty { color: var(--admin-muted); font-size: 0.86rem; margin: 0; }

// Barra apilada por estado.
.stack {
  border-radius: 999px;
  display: flex;
  gap: 2px;
  height: 12px;
  overflow: hidden;

  span { flex-basis: 0; min-width: 4px; }
}

.legend {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  list-style: none;
  margin: 0;
  padding: 0;

  li { align-items: center; display: flex; font-size: 0.82rem; gap: 0.5rem; }
  i { border-radius: 3px; flex: 0 0 10px; height: 10px; }
  span { color: var(--admin-muted); flex: 1 1 auto; }
  b { font-variant-numeric: tabular-nums; }
}
</style>
