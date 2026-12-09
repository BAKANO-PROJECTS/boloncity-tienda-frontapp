<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AdminLayout from '@/components/admin/AdminLayout.vue'
import OrdersBoard from '@/components/admin/OrdersBoard.vue'
import PageHead from '@/components/admin/catalog-ui/PageHead.vue'
import SkeletonLoader from '@/components/global/SkeletonLoader.vue'
import OrderNoteModal from '@/components/admin/order-notes/OrderNoteModal.vue'
import CancelOrderModal from '@/components/admin/CancelOrderModal.vue'
import OrderSoundToggle from '@/components/admin/OrderSoundToggle.vue'
import OrderSoundArmBanner from '@/components/admin/OrderSoundArmBanner.vue'
import OrdersPulse from '@/components/admin/orders-board/OrdersPulse.vue'
import OrdersToolbar from '@/components/admin/orders-board/OrdersToolbar.vue'
import OrdersInsights from '@/components/admin/orders-board/OrdersInsights.vue'
import { useOrderActions } from '@/components/admin/orders-board/useOrderActions'
import { printOrderTicket } from '@/utils/printOrderTicket'
import { orderStatuses, useOrdersBoard } from '@/composables/useOrdersBoard'

const router = useRouter()
const {
  loading,
  searchQuery,
  statusFilter,
  periodFilter,
  startDate,
  endDate,
  activeDatePreset,
  visibleOrders,
  orders,
  grouped,
  totals,
  load,
  move,
  addNote,
  requestDriver,
  resetFilters,
  applyDateRange,
  findOrder,
} = useOrdersBoard()

const {
  noteModalOpen, noteText, noteTarget, noteSaving, openNoteModal, closeNoteModal, submitNote,
  cancelTarget, canCancel, confirmCancel, requestCancel,
  handleDrop, handleAdvance, handleDriver, driverLoadingId,
} = useOrderActions({ move, addNote, requestDriver, findOrder })

const searchLoading = ref(false)
let searchTimer: ReturnType<typeof setTimeout> | null = null
let refreshTimer: ReturnType<typeof setInterval> | null = null

const hasActiveFilters = computed(() => Boolean(searchQuery.value.trim()) || statusFilter.value !== 'all')
const visibleColumnStatuses = computed(() => {
  if (!hasActiveFilters.value) return orderStatuses
  return orderStatuses.filter((status) => grouped.value[status].length > 0)
})
const resultSummary = computed(() => {
  if (!hasActiveFilters.value) return periodFilter.value === 'today' ? 'Órdenes de hoy' : 'Historial de órdenes'
  return `${visibleOrders.value.length} de ${orders.value.length} órdenes`
})
const toAttend = computed(() => grouped.value.pending.length + grouped.value.paid.length)
const searchFeedback = computed(() => {
  const term = searchQuery.value.trim()
  if (!term) return 'Busca por número de orden, cliente, correo, teléfono, producto o sucursal.'
  if (visibleOrders.value.length === 1) return `1 resultado para "${term}"`
  return `${visibleOrders.value.length} resultados para "${term}"`
})

function openDetail(orderId: string) {
  router.push(`/admin/ordenes/${orderId}`)
}

async function setPeriodFilter(period: 'today' | 'all') {
  periodFilter.value = period
  await load()
}

// Se refresca aunque la pestaña esté de fondo: si dejamos de consultar no hay pedido
// nuevo que detectar ni, por lo tanto, aviso sonoro que dar.
function refreshBoard() {
  if (!loading.value) void load(true)
}

function reloadBoard() {
  void load()
}

watch(searchQuery, () => {
  searchLoading.value = true
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    searchLoading.value = false
  }, 260)
})

onMounted(() => {
  void load()
  window.addEventListener('admin:branch-change', reloadBoard)
  document.addEventListener('visibilitychange', refreshBoard)
  refreshTimer = setInterval(refreshBoard, 10_000)
})

onUnmounted(() => {
  window.removeEventListener('admin:branch-change', reloadBoard)
  document.removeEventListener('visibilitychange', refreshBoard)
  if (refreshTimer) clearInterval(refreshTimer)
})
</script>

<template>
  <AdminLayout>
    <main class="cui-page orders-page">
      <PageHead :eyebrow="resultSummary" title="Órdenes">
        <template #actions>
          <div class="orders-page__actions">
            <OrderSoundToggle />
            <button type="button" class="orders-page__refresh" title="Actualizar" aria-label="Actualizar órdenes" :disabled="loading" @click="reloadBoard">
              <i class="fa-solid fa-rotate" :class="{ 'fa-spin': loading }" aria-hidden="true" />
            </button>
          </div>
        </template>
      </PageHead>

      <OrdersPulse :to-attend="toAttend" :active="totals.active" :completed="totals.completed" :count="totals.count" />

      <OrderSoundArmBanner />

      <OrdersToolbar
        v-model:search-query="searchQuery"
        v-model:status-filter="statusFilter"
        :period="periodFilter"
        :has-active-filters="hasActiveFilters"
        :feedback="searchFeedback"
        @period="setPeriodFilter"
        @reset="resetFilters"
      />

      <OrdersInsights
        v-model:start-date="startDate"
        v-model:end-date="endDate"
        v-model:active-date-preset="activeDatePreset"
        :orders="orders"
        :period="periodFilter"
        :loading="loading"
        @apply="applyDateRange"
      />

      <SkeletonLoader v-if="loading || searchLoading" type="kanban" :count="5" />

      <OrdersBoard
        v-else-if="visibleOrders.length"
        :statuses="visibleColumnStatuses"
        :grouped="grouped"
        :driver-loading-id="driverLoadingId"
        :can-cancel="canCancel"
        @open="openDetail"
        @note="openNoteModal"
        @advance="handleAdvance"
        @drop="handleDrop"
        @driver="handleDriver"
        @print="printOrderTicket"
        @cancel="requestCancel"
      />

      <div v-else class="cui-panel cui-empty orders-page__empty">
        <i class="fa-solid fa-clipboard-list" aria-hidden="true" />
        <strong>No hay órdenes que coincidan</strong>
        <p>Prueba con otro número, cliente o producto, o mira el historial.</p>
        <button type="button" class="cui-btn cui-btn--primary" @click="resetFilters">Limpiar filtros</button>
      </div>
    </main>

    <OrderNoteModal :open="noteModalOpen" :order="noteTarget" :text="noteText" :saving="noteSaving" @update:text="noteText = $event" @close="closeNoteModal" @submit="submitNote" />
    <CancelOrderModal :order="cancelTarget" @close="cancelTarget = null" @confirm="confirmCancel" />
  </AdminLayout>
</template>

<style scoped lang="scss">
/* El tablero necesita todo el ancho (7 columnas en escritorio): sin el tope de ancho de cui-page. */
.orders-page { gap: 0.85rem; max-width: none; padding: 0.25rem 0 1.5rem; }

.orders-page__actions { align-items: center; display: flex; gap: 0.5rem; justify-content: flex-end; }

.orders-page__refresh {
  align-items: center;
  background: var(--admin-surface);
  border: 1px solid var(--admin-line);
  border-radius: 12px;
  color: var(--admin-text);
  display: flex;
  flex: 0 0 44px;
  height: 44px;
  justify-content: center;
  width: 44px;

  &:hover { background: var(--admin-hover); }
  &:disabled { opacity: 0.6; }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
}

.orders-page__empty { border-style: dashed; box-shadow: none; }
.orders-page__empty .cui-btn { min-height: 44px; }

@media (min-width: 641px) {
  .orders-page { gap: 0.9rem; }
}
</style>
