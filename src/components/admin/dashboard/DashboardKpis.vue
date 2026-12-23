<script setup lang="ts">
import { useRouter } from 'vue-router'
import { money } from './useDashboard'

/** Lo que importa, en 4 números: ventas, pedidos, ticket promedio y lo que está en curso. */
defineProps<{
  totalRevenue: number
  salesCount: number
  ordersCount: number
  deliveredOrders: number
  cancelledOrders: number
  averageTicket: number
  whatsappShare: number
  inProgress: number
  unpaidCards: number
  /** Programadas del rango que aún no se entregan: no suman a Ventas. */
  scheduledPending: number
}>()

const router = useRouter()
</script>

<template>
  <section class="kpis" aria-label="Indicadores principales">
    <article class="kpi kpi--hero">
      <span class="kpi__label"><i class="fa-solid fa-sack-dollar" aria-hidden="true" /> Ventas</span>
      <strong class="kpi__value">{{ money(totalRevenue) }}</strong>
      <span class="kpi__hint">{{ salesCount }} {{ salesCount === 1 ? 'venta' : 'ventas' }} · Sin cancelados<template v-if="scheduledPending"> · {{ scheduledPending }} programada{{ scheduledPending === 1 ? '' : 's' }} sin facturar aparte</template></span>
    </article>
    <article class="kpi cui-panel">
      <span class="kpi__label"><i class="fa-solid fa-receipt" aria-hidden="true" /> Pedidos</span>
      <strong class="kpi__value">{{ ordersCount }}</strong>
      <span class="kpi__hint">{{ deliveredOrders }} entregados<template v-if="cancelledOrders"> · {{ cancelledOrders }} cancelados</template></span>
    </article>
    <article class="kpi cui-panel">
      <span class="kpi__label"><i class="fa-solid fa-ticket" aria-hidden="true" /> Ticket promedio</span>
      <strong class="kpi__value">{{ money(averageTicket) }}</strong>
      <span class="kpi__hint">{{ whatsappShare }}% llegó por WhatsApp</span>
    </article>
    <button type="button" class="kpi kpi--action cui-panel" :class="{ 'kpi--alert': inProgress > 0 }" @click="router.push('/admin/ordenes')">
      <span class="kpi__label"><i class="fa-solid fa-fire-burner" aria-hidden="true" /> En curso ahora</span>
      <strong class="kpi__value">{{ inProgress }}</strong>
      <span class="kpi__hint">{{ unpaidCards ? `${unpaidCards} con tarjeta sin pagar · ` : '' }}Ver tablero <i class="fa-solid fa-arrow-right" aria-hidden="true" /></span>
    </button>
  </section>
</template>

<style scoped lang="scss">
.kpis { display: flex; flex-wrap: wrap; gap: 0.75rem; }

// Celular: ventas y "en curso" a todo el ancho; pedidos y ticket lado a lado.
.kpi {
  display: flex;
  flex: 1 1 calc(50% - 0.75rem);
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
  padding: 0.95rem 1rem;
  text-align: left;
}

.kpi--hero,
.kpi--action { flex-basis: 100%; }

.kpi__label {
  align-items: center;
  color: var(--admin-muted);
  display: flex;
  font-size: 0.74rem;
  font-weight: 700;
  gap: 0.4rem;

  i { color: var(--admin-accent); }
}

.kpi__value {
  font-size: clamp(1.4rem, 5vw, 1.9rem);
  font-variant-numeric: tabular-nums;
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 1.05;
  overflow-wrap: anywhere;
}

.kpi__hint { color: var(--admin-muted); font-size: 0.74rem; i { font-size: 0.65rem; margin-left: 0.15rem; } }

// Verde de marca (igual en claro y en oscuro), con el amarillo de marca encima.
.kpi--hero {
  background: linear-gradient(150deg, color-mix(in srgb, var(--admin-brand) 88%, white), color-mix(in srgb, var(--admin-brand) 68%, black));
  border-radius: var(--admin-radius, 18px);
  box-shadow: var(--admin-shadow);
  color: #fff;

  .kpi__label, .kpi__hint { color: rgba(255, 255, 255, 0.78); }
  .kpi__label i, .kpi__value { color: var(--admin-yellow); }
}

.kpi--action {
  cursor: pointer;
  transition: border-color 0.2s ease, transform 0.2s var(--admin-ease);

  &:hover { border-color: var(--admin-line-strong); transform: translateY(-2px); }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
}

.kpi--alert {
  background: var(--admin-warning-soft);
  border-color: color-mix(in srgb, var(--admin-warning) 35%, transparent);

  .kpi__label i, .kpi__value { color: var(--admin-warning); }
}

@media (min-width: 640px) {
  .kpi--hero, .kpi--action { flex-basis: calc(50% - 0.75rem); }
}

@media (min-width: 1000px) {
  .kpi, .kpi--hero, .kpi--action { flex: 1 1 0; }
}

@media (prefers-reduced-motion: reduce) {
  .kpi--action { transition: none; &:hover { transform: none; } }
}
</style>
