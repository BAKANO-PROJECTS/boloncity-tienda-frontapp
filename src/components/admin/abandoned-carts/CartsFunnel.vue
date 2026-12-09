<script setup lang="ts">
import { computed } from 'vue'
import type { CartMetrics } from '@/services/CartTrackingService'
import { dinero } from './carts'

/** Lo recuperado vs. lo que sigue en carritos, y el embudo de abandonados a compras. */
const props = defineProps<{ metrics: CartMetrics }>()

/** Los 5 pasos del embudo, cada uno con el % respecto al paso anterior. */
const embudo = computed(() => {
  const m = props.metrics
  const pasos = [
    { label: 'Abandonaron', value: m.carritosAbandonados, icon: 'fa-cart-shopping' },
    { label: 'Dejaron sus datos', value: m.conDatosDeContacto, icon: 'fa-address-card' },
    { label: 'Recibieron recordatorio', value: m.mensajesEnviados, icon: 'fa-envelope' },
    { label: 'Volvieron', value: m.volvieronDesdeElMensaje, icon: 'fa-arrow-rotate-left' },
    { label: 'Compraron', value: m.ventasRecuperadas, icon: 'fa-bag-shopping' },
  ]
  const max = Math.max(1, pasos[0]?.value || 0)
  return pasos.map((paso, index) => {
    const previous = index > 0 ? pasos[index - 1]?.value || 0 : 0
    return {
      ...paso,
      width: Math.max(6, (paso.value / max) * 100),
      rate: previous ? Math.round((paso.value / previous) * 100) : null,
    }
  })
})
</script>

<template>
  <div class="money">
    <article class="money__card money__card--won cui-panel">
      <span>Recuperado</span>
      <strong>{{ dinero(metrics.valorRecuperado) }}</strong>
      <small>{{ metrics.ventasRecuperadas }} {{ metrics.ventasRecuperadas === 1 ? 'venta' : 'ventas' }} · {{ metrics.tasaDeRecuperacion }}% compró tras el recordatorio</small>
    </article>
    <article class="money__card money__card--lost cui-panel">
      <span>Todavía en carritos</span>
      <strong>{{ dinero(metrics.valorPerdido) }}</strong>
      <small>{{ metrics.tasaDeApertura }}% abrió el link</small>
    </article>
  </div>

  <section class="funnel cui-panel" aria-label="Embudo de recuperación">
    <div class="cui-section__head">
      <i class="fa-solid fa-filter" aria-hidden="true" />
      <div><h2>El embudo</h2><p>El % es cuántos pasaron del paso anterior a este.</p></div>
    </div>
    <ol>
      <li v-for="paso in embudo" :key="paso.label">
        <span class="funnel__label"><i :class="['fa-solid', paso.icon]" aria-hidden="true" /> {{ paso.label }}</span>
        <span class="funnel__track"><span class="funnel__bar" :style="{ width: `${paso.width}%` }" /></span>
        <b>{{ paso.value }}</b>
        <small>{{ paso.rate !== null ? `${paso.rate}%` : '' }}</small>
      </li>
    </ol>
  </section>
</template>

<style scoped lang="scss">
.money { display: flex; flex-wrap: wrap; gap: 0.75rem; }

.money__card {
  display: flex;
  flex: 1 1 240px;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
  padding: 1rem 1.1rem;

  span { color: var(--admin-muted); font-size: 0.76rem; font-weight: 700; }
  strong { font-size: clamp(1.5rem, 5vw, 2rem); font-variant-numeric: tabular-nums; font-weight: 800; letter-spacing: -0.03em; }
  small { color: var(--admin-muted); font-size: 0.76rem; }
}

.money__card--won strong { color: var(--admin-success); }
.money__card--lost strong { color: var(--admin-warning); }

.funnel {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  padding: 1rem 1.1rem;

  ol { display: flex; flex-direction: column; gap: 0.55rem; list-style: none; margin: 0; padding: 0; }
  li { align-items: center; display: flex; flex-wrap: wrap; gap: 0.3rem 0.7rem; }
  b { flex: 0 0 2.5rem; font-variant-numeric: tabular-nums; text-align: right; }
  small { color: var(--admin-muted); flex: 0 0 2.6rem; font-size: 0.72rem; font-variant-numeric: tabular-nums; }
}

.funnel__label { color: var(--admin-muted); flex: 1 1 100%; font-size: 0.8rem; i { color: var(--admin-accent); margin-right: 0.3rem; width: 1rem; } }
.funnel__track { background: var(--admin-hover); border-radius: 999px; flex: 1 1 auto; height: 10px; overflow: hidden; }
.funnel__bar { background: linear-gradient(90deg, var(--admin-accent), color-mix(in srgb, var(--admin-accent) 60%, var(--admin-yellow))); border-radius: 999px; display: block; height: 100%; transition: width 0.6s var(--admin-ease); }

@media (min-width: 700px) {
  .funnel li { flex-wrap: nowrap; }
  .funnel__label { flex: 0 0 210px; }
}

@media (prefers-reduced-motion: reduce) {
  .funnel__bar { transition: none; }
}
</style>
