<script setup lang="ts">
/** Resumen rápido del tablero: lo primero que mira el cajero es "Por atender". */
defineProps<{
  toAttend: number
  active: number
  completed: number
  count: number
}>()
</script>

<template>
  <section class="pulse" aria-label="Resumen">
    <article class="is-attend" :class="{ 'is-hot': toAttend > 0 }"><strong>{{ toAttend }}</strong><span>Por atender</span></article>
    <article class="is-active"><strong>{{ active }}</strong><span>En proceso</span></article>
    <article class="is-done"><strong>{{ completed }}</strong><span>Entregadas</span></article>
    <article class="is-total"><strong>{{ count }}</strong><span>Total</span></article>
  </section>
</template>

<style scoped lang="scss">
/* Celular: 2 × 2, todo a la vista sin deslizar. Desde tablet: una sola fila. */
.pulse {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;

  article {
    background: var(--admin-surface);
    border: 1px solid var(--admin-line);
    border-radius: 16px;
    box-shadow: var(--admin-shadow);
    display: flex;
    flex: 1 1 calc(50% - 0.25rem);
    flex-direction: column;
    gap: 0.1rem;
    min-width: 0;
    padding: 0.7rem 0.85rem;
  }

  strong { color: var(--admin-text); font-size: 1.6rem; font-variant-numeric: tabular-nums; font-weight: 800; letter-spacing: -0.04em; line-height: 1; }
  span { color: var(--admin-muted); font-size: 0.74rem; font-weight: 700; }

  .is-attend strong { color: var(--st-pending); }
  .is-active strong { color: var(--st-preparing); }
  .is-done strong { color: var(--st-delivered); }

  .is-attend.is-hot {
    background: var(--st-pending-soft);
    border-color: color-mix(in srgb, var(--st-pending) 40%, transparent);
  }
}

@media (min-width: 641px) {
  .pulse { gap: 0.6rem; }
  .pulse article { flex: 1 1 0; padding: 0.75rem 0.9rem; }
  .pulse strong { font-size: 1.75rem; }
}
</style>
