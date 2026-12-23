<script setup lang="ts">
import AdminLayout from '@/components/admin/AdminLayout.vue'
import { AdminDateRangeFilter, AdminHourlyChart, AdminRevenueChart } from '@/components/admin'
import PageHead from '@/components/admin/catalog-ui/PageHead.vue'
import DashboardKpis from '@/components/admin/dashboard/DashboardKpis.vue'
import DashboardRecentOrders from '@/components/admin/dashboard/DashboardRecentOrders.vue'
import DashboardStatusCard from '@/components/admin/dashboard/DashboardStatusCard.vue'
import DashboardDeliveryCard from '@/components/admin/dashboard/DashboardDeliveryCard.vue'
import DashboardExportButton from '@/components/admin/dashboard/DashboardExportButton.vue'
import { useDashboard } from '@/components/admin/dashboard/useDashboard'

const {
  loading, products, categories, users, startDate, endDate, applied, activePreset, rangeLabel, editDate, applyDateRange,
  summary, reportError, recentError, retry, inProgress, whatsappShare,
  activeProducts, activeBranches, recentOrders, statusBreakdown,
} = useDashboard()
</script>

<template>
  <!-- Envoltorio: así el reset del SCSS con scope de esta vista no le quita el padding a AdminLayout. -->
  <div class="cui-root">
  <AdminLayout>
    <div class="cui-page" :aria-busy="loading">
      <PageHead :eyebrow="`Resumen · ${rangeLabel}`" title="Cómo va el negocio" description="Ventas y pedidos del período elegido. Cambia las fechas para comparar." />

      <AdminDateRangeFilter
        :start-date="startDate"
        :end-date="endDate"
        @update:start-date="editDate('from', $event)"
        @update:end-date="editDate('to', $event)"
        :loading="loading"
        :active-preset="activePreset"
        @preset="activePreset = $event"
        @apply="applyDateRange"
      />

      <DashboardExportButton :from="applied.from" :to="applied.to" :range-label="rangeLabel" />

      <div v-if="loading" class="dash-skeleton" aria-hidden="true">
        <span v-for="n in 4" :key="n" class="sk sk--kpi" />
        <span class="sk sk--chart" />
      </div>

      <div v-else-if="reportError" class="cui-panel cui-empty" role="alert">
        <p>{{ reportError }}</p>
        <button type="button" class="cui-btn cui-btn--ghost" @click="retry">Reintentar</button>
      </div>
      <template v-else-if="summary">
        <DashboardKpis
          :total-revenue="summary.totals.total"
          :sales-count="summary.totals.count"
          :orders-count="summary.dashboard.orderCount"
          :delivered-orders="summary.dashboard.statusCounts.delivered || 0"
          :cancelled-orders="summary.dashboard.statusCounts.cancelled || 0"
          :average-ticket="summary.totals.averageTicket"
          :whatsapp-share="whatsappShare"
          :in-progress="inProgress"
          :unpaid-cards="summary.dashboard.unpaidCards"
          :scheduled-pending="summary.scheduledPending"
        />

        <p class="dash__rule">
          El ticket promedio se calcula sobre las ventas del período. Los pedidos incluyen cancelaciones.
          Las ventas programadas cuentan al entregarse y se asignan a la fecha programada.
        </p>

        <div class="dash__charts">
          <AdminHourlyChart :buckets="summary.dashboard.ordersByHour" />
          <AdminRevenueChart :buckets="summary.dashboard.revenueByHour" />
        </div>

        <div class="dash__bottom">
          <p v-if="recentError" role="alert">No se pudieron cargar los últimos pedidos.</p>
          <DashboardRecentOrders v-else :orders="recentOrders" />

          <aside class="dash__side">
            <DashboardStatusCard :items="statusBreakdown" />
            <DashboardDeliveryCard
              :charged="summary.totals.delivery"
              :picker-cost="summary.dashboard.pickerCost"
              :difference="summary.dashboard.chargedWithPicker - summary.dashboard.pickerCost"
              :has-picker-costs="summary.dashboard.pickerCost > 0"
              :points="summary.dashboard.pointsGranted"
            />
          </aside>
        </div>

        <p class="dash__catalog">
          <i class="fa-solid fa-store" aria-hidden="true" />
          {{ activeProducts }} de {{ products.length }} productos disponibles · {{ categories.length }} categorías · {{ activeBranches }} sucursales activas · {{ users.length }} usuarios
        </p>
      </template>
    </div>
  </AdminLayout>
  </div>
</template>

<style scoped lang="scss">
.dash__charts,
.dash__bottom,
.dash__side { display: flex; flex-direction: column; gap: 0.75rem; min-width: 0; }

.dash__charts > * { flex: 1 1 0; min-width: 0; }

.dash__rule, .dash__catalog {
  align-items: center;
  color: var(--admin-muted);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.78rem;
  gap: 0.45rem;
  margin: 0;
  padding: 0 0.25rem 0.5rem;

  i { color: var(--admin-subtle); }
}
.dash__rule { line-height: 1.5; }

// Carga: la forma de los 4 números y un gráfico, con los colores del tema.
.dash-skeleton { display: flex; flex-wrap: wrap; gap: 0.75rem; }
.sk { animation: sk 1.2s ease-in-out infinite; background: var(--admin-hover); border-radius: var(--admin-radius, 18px); display: block; }
.sk--kpi { flex: 1 1 calc(50% - 0.75rem); height: 104px; }
.sk--chart { flex: 1 1 100%; height: 280px; }
@keyframes sk { 50% { opacity: 0.45; } }

@media (min-width: 1000px) {
  .sk--kpi { flex: 1 1 0; }
  .dash__charts { flex-direction: row; }
  .dash__bottom { align-items: flex-start; flex-direction: row; }
  .dash__side { flex: 0 0 340px; }
}

@media (prefers-reduced-motion: reduce) {
  .sk { animation: none; }
}
</style>
