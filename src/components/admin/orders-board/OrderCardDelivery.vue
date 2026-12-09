<script setup lang="ts">
import { computed } from 'vue'
import type { OrderDTO } from '@/services/OrderService'

/** Estado del delivery de Picker dentro de la tarjeta (solo cuando ya hay una reserva real). */
const props = defineProps<{ picker: NonNullable<OrderDTO['picker']> }>()

const deliveryStatus = computed(() => ({
  READY_FOR_PICKUP: 'Buscando motorizado',
  ACCEPTED: 'Motorizado asignado',
  ARRIVED_AT_PICKUP: 'Motorizado en el local',
  WAY_TO_DELIVER: 'En camino al cliente',
  ARRIVED_AT_DELIVERY: 'Llegó a destino',
  COMPLETED: 'Delivery entregado',
}[props.picker.currentStatus || ''] || props.picker.statusText || 'Preparando el delivery'))
const deliveryIcon = computed(() => ({ WAY_TO_DELIVER: 'fa-truck-fast', ARRIVED_AT_DELIVERY: 'fa-location-dot', COMPLETED: 'fa-circle-check', ACCEPTED: 'fa-motorcycle', READY_FOR_PICKUP: 'fa-magnifying-glass' }[props.picker.currentStatus || ''] || 'fa-motorcycle'))
</script>

<template>
  <div class="delivery" :class="{ 'is-live': picker.driverName }">
    <span class="delivery__status"><i :class="['fa-solid', deliveryIcon]" aria-hidden="true" /> {{ deliveryStatus }}</span>
    <span v-if="picker.driverName" class="delivery__driver">
      <span class="delivery__avatar"><img v-if="picker.driverPhoto" :src="picker.driverPhoto" alt="" /><i v-else class="fa-solid fa-helmet-safety" aria-hidden="true" /></span>
      <span class="delivery__name">{{ picker.driverName }}</span>
    </span>
    <span class="delivery__links">
      <a v-if="picker.driverPhone" :href="`tel:${picker.driverPhone}`" aria-label="Llamar al motorizado"><i class="fa-solid fa-phone" aria-hidden="true" /></a>
      <a v-if="picker.smrURL" :href="picker.smrURL" target="_blank" rel="noopener noreferrer" aria-label="Seguir el delivery"><i class="fa-solid fa-location-crosshairs" aria-hidden="true" /></a>
    </span>
  </div>
</template>

<style scoped lang="scss">
.delivery {
  align-items: center;
  background: var(--admin-surface-2);
  border-top: 1px solid var(--admin-line);
  display: flex;
  flex-wrap: wrap;
  font-size: 0.78rem;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem 0.5rem 1rem;

  &.is-live .delivery__status { color: var(--admin-success); }
}

.delivery__status { align-items: center; color: var(--admin-info); display: inline-flex; font-weight: 800; gap: 0.35rem; }

.delivery__driver { align-items: center; display: inline-flex; gap: 0.4rem; min-width: 0; }
.delivery__name { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.delivery__avatar {
  align-items: center;
  background: var(--admin-hover);
  border-radius: 50%;
  color: var(--admin-muted);
  display: flex;
  flex: 0 0 24px;
  font-size: 0.7rem;
  height: 24px;
  justify-content: center;
  overflow: hidden;

  img { height: 100%; object-fit: cover; width: 100%; }
}

.delivery__links {
  display: flex;
  gap: 0.35rem;
  margin-left: auto;

  a {
    align-items: center;
    background: var(--admin-surface);
    border: 1px solid var(--admin-line);
    border-radius: 12px;
    color: var(--admin-accent);
    display: flex;
    height: 44px;
    justify-content: center;
    width: 44px;

    &:hover { background: var(--admin-accent-soft); }
    &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
  }
}
</style>
