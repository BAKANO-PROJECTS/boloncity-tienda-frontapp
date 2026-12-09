<script setup lang="ts">
import { money } from './useDashboard'

/** Cuánto se cobró de envío, cuánto se le pagó a Picker y los puntos entregados. */
defineProps<{
  charged: number
  pickerCost: number
  difference: number
  hasPickerCosts: boolean
  points: number
}>()
</script>

<template>
  <section class="side-card cui-panel">
    <h2>Delivery</h2>
    <dl class="facts">
      <div><dt>Cobrado a clientes</dt><dd>{{ money(charged) }}</dd></div>
      <div v-if="hasPickerCosts"><dt>Pagado a Picker</dt><dd>{{ money(pickerCost) }}</dd></div>
      <div v-if="hasPickerCosts" :class="difference >= 0 ? 'is-good' : 'is-bad'"><dt>Diferencia</dt><dd>{{ money(difference) }}</dd></div>
      <div v-else class="is-muted"><dt>Picker</dt><dd>Sin costos reportados</dd></div>
      <div><dt>Puntos entregados</dt><dd>{{ points.toLocaleString('es-EC') }}</dd></div>
    </dl>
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

.facts {
  display: flex;
  flex-direction: column;
  margin: 0;

  > div { align-items: baseline; border-top: 1px solid var(--admin-line); display: flex; gap: 1rem; justify-content: space-between; padding: 0.5rem 0; }
  > div:first-child { border-top: 0; padding-top: 0; }
  dt { color: var(--admin-muted); font-size: 0.8rem; }
  dd { font-size: 0.86rem; font-variant-numeric: tabular-nums; font-weight: 800; margin: 0; text-align: right; }
  .is-good dd { color: var(--admin-success); }
  .is-bad dd { color: var(--admin-danger); }
  .is-muted dd { color: var(--admin-muted); font-weight: 600; }
}
</style>
