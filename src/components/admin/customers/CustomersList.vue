<script setup lang="ts">
import type { CustomerDTO } from '@/services/UserService'
import { relativeTime } from '@/components/admin/order-detail/orderStory'
import { initials } from './format'

defineProps<{ loading: boolean; customers: CustomerDTO[]; searching: boolean; selectedId?: string }>()
defineEmits<{ open: [customer: CustomerDTO] }>()
</script>

<template>
  <section class="list cui-panel" aria-live="polite">
    <div v-if="loading" class="sk" aria-hidden="true"><span v-for="n in 6" :key="n" /></div>
    <div v-else-if="!customers.length" class="cui-empty">
      <i class="fa-solid fa-user-group" aria-hidden="true" />
      <strong>{{ searching ? 'Nadie coincide con esa búsqueda' : 'Aún no hay clientes con cuenta' }}</strong>
      <p v-if="searching">Prueba con otra parte del nombre, del correo o del teléfono.</p>
    </div>
    <ul v-else>
      <li v-for="c in customers" :key="c._id">
        <button type="button" class="row" :class="{ 'is-active': selectedId === c._id }" @click="$emit('open', c)">
          <span class="row__avatar" aria-hidden="true">{{ initials(c.name, c.email) }}</span>
          <span class="row__who">
            <strong>{{ c.name || 'Sin nombre' }}</strong>
            <small>{{ c.email }}<template v-if="c.phone"> · {{ c.phone }}</template></small>
          </span>
          <span class="row__meta">
            <span class="cui-chip cui-chip--warn row__points"><i class="fa-solid fa-star" aria-hidden="true" /> {{ c.points.toLocaleString('es-EC') }}</span>
            <small v-if="c.lastMovement?.date">{{ relativeTime(c.lastMovement.date) }}</small>
          </span>
          <i class="fa-solid fa-chevron-right row__go" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
.list {
  overflow: hidden;

  ul { display: flex; flex-direction: column; list-style: none; margin: 0; padding: 0.3rem; }
  li + li { border-top: 1px solid var(--admin-line); }
}

.row {
  align-items: center;
  background: transparent;
  border: 0;
  border-radius: 12px;
  color: var(--admin-text);
  cursor: pointer;
  display: flex;
  gap: 0.7rem;
  min-height: 60px;
  padding: 0.65rem 0.55rem;
  text-align: left;
  transition: background-color 0.2s ease;
  width: 100%;

  &:hover, &.is-active { background: var(--admin-hover); }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: -2px; }
}

.row__avatar {
  align-items: center;
  background: var(--admin-accent-soft);
  border-radius: 50%;
  color: var(--admin-accent);
  display: flex;
  flex: 0 0 38px;
  font-weight: 800;
  height: 38px;
  justify-content: center;
}

.row__who {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;

  strong { font-size: 0.9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  small { color: var(--admin-muted); font-size: 0.76rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}

.row__meta {
  align-items: flex-end;
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  gap: 0.15rem;

  small { color: var(--admin-subtle); font-size: 0.7rem; }
}

.row__points { font-variant-numeric: tabular-nums; font-weight: 800; }
.row__go { color: var(--admin-subtle); font-size: 0.7rem; }

.sk {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.75rem;

  span { animation: sk 1.2s ease-in-out infinite; background: var(--admin-hover); border-radius: 12px; height: 52px; }
}

@keyframes sk { 50% { opacity: 0.45; } }

@media (prefers-reduced-motion: reduce) {
  .sk span { animation: none; }
  .row { transition: none; }
}
</style>
