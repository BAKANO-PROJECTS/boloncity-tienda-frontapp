<script setup lang="ts">
import type { BranchAvailabilityItem } from '@/services/ProductService'
import { displayProductName, isCustomerCategory } from '@/utils/productName'

/** Un producto de la sucursal con su interruptor de disponible / apagado. */
defineProps<{ item: BranchAvailabilityItem; saving: boolean; broken: boolean }>()
defineEmits<{ toggle: []; broken: [] }>()

const money = (value: number) => `$${Number(value || 0).toFixed(2)}`
// "Cocina", "Caja"… son grupos internos del POS: no le dicen nada al equipo.
function categoryLabel(category?: string) {
  return category && isCustomerCategory({ name: category }) ? displayProductName(category) : ''
}
</script>

<template>
  <article class="avail-row" :class="{ 'is-off': !item.available, 'is-locked': item.globallyOff }">
    <div class="avail-row__thumb">
      <!-- Fotos rotas: se cae al ícono en vez del recuadro de imagen rota. -->
      <img v-if="item.image && !broken" :src="item.image" alt="" loading="lazy" @error="$emit('broken')" />
      <i v-else class="fa-solid fa-utensils" aria-hidden="true" />
    </div>
    <div class="avail-row__info">
      <strong>{{ displayProductName(item.name) }}</strong>
      <small><template v-if="categoryLabel(item.category)">{{ categoryLabel(item.category) }} · </template>{{ money(item.price) }}</small>
      <span v-if="item.globallyOff" class="avail-row__locked"><i class="fa-solid fa-lock" aria-hidden="true" /> Apagado por administración</span>
    </div>
    <button
      type="button"
      class="avail-switch"
      role="switch"
      :class="{ active: item.available, busy: saving }"
      :disabled="item.globallyOff || saving"
      :aria-checked="item.available"
      :aria-label="`${displayProductName(item.name)}: ${item.available ? 'disponible' : 'apagado'}`"
      @click="$emit('toggle')"
    >
      <span class="avail-switch__track"><span class="avail-switch__knob"><i v-if="saving" class="fa-solid fa-spinner fa-spin" aria-hidden="true" /></span></span>
      <em>{{ item.available ? 'Disponible' : 'Apagado' }}</em>
    </button>
  </article>
</template>

<style scoped lang="scss">
.avail-row {
  align-items: center;
  border-bottom: 1px solid var(--admin-line);
  display: flex;
  gap: 0.7rem;
  padding: 0.65rem 0.75rem;
  transition: background-color 0.2s ease;

  &:last-child { border-bottom: 0; }
  &:hover { background: var(--admin-hover); }

  &.is-off {
    .avail-row__thumb img { filter: grayscale(1); opacity: 0.55; }
    .avail-row__info strong { color: var(--admin-muted); text-decoration: line-through; text-decoration-color: var(--admin-danger); text-decoration-thickness: 2px; }
  }
}

.avail-row__thumb {
  align-items: center;
  background: var(--admin-accent-soft);
  border-radius: 12px;
  color: var(--admin-accent);
  display: flex;
  flex: 0 0 48px;
  height: 48px;
  justify-content: center;
  overflow: hidden;

  img { height: 100%; object-fit: cover; transition: filter 0.3s ease, opacity 0.3s ease; width: 100%; }
}

.avail-row__info {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;

  strong { font-size: 0.92rem; overflow-wrap: anywhere; }
  small { color: var(--admin-muted); font-size: 0.78rem; }
}

.avail-row__locked { color: var(--admin-danger); font-size: 0.74rem; font-weight: 700; margin-top: 0.15rem; }

.avail-switch {
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 14px;
  cursor: pointer;
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  gap: 0.25rem;
  min-height: 44px;
  min-width: 64px;
  padding: 0.2rem;

  em { color: var(--admin-danger); font-size: 0.68rem; font-style: normal; font-weight: 800; }
  &.active em { color: var(--admin-success); }
  &:disabled { cursor: not-allowed; opacity: 0.5; }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
}

.avail-switch__track {
  background: var(--admin-line-strong);
  border-radius: 999px;
  display: flex;
  height: 30px;
  padding: 3px;
  transition: background-color 0.25s var(--admin-ease);
  width: 54px;

  .active & { background: var(--admin-success); }
}

.avail-switch__knob {
  align-items: center;
  background: var(--admin-surface);
  border-radius: 50%;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
  color: var(--admin-accent);
  display: flex;
  font-size: 0.7rem;
  height: 24px;
  justify-content: center;
  transition: transform 0.25s var(--admin-ease);
  width: 24px;

  .active & { transform: translateX(24px); }
}

@media (min-width: 641px) {
  .avail-row { gap: 0.8rem; padding: 0.7rem 0.85rem; }
  .avail-row__thumb { flex-basis: 52px; height: 52px; }
  .avail-row__info strong { font-size: 0.95rem; overflow: hidden; overflow-wrap: normal; text-overflow: ellipsis; white-space: nowrap; }
}

@media (prefers-reduced-motion: reduce) {
  .avail-switch__track, .avail-switch__knob, .avail-row__thumb img, .avail-row { transition: none; }
}
</style>
