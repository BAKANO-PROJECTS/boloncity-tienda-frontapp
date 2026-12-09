<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import type { CustomerDTO, CustomerPointsDTO } from '@/services/UserService'
import type { OrderDTO } from '@/services/OrderService'
import { absoluteTime, relativeTime } from '@/components/admin/order-detail/orderStory'
import { displayProductName } from '@/utils/productName'
import CustomerOrders from './CustomerOrders.vue'
import { initials, money } from './format'

/** Panel lateral con la historia del cliente: contacto, resumen, pedidos y movimientos de puntos. */
const props = defineProps<{
  customer: CustomerDTO | null
  detail: CustomerPointsDTO | null
  detailLoading: boolean
  orders: OrderDTO[]
  ordersLoading: boolean
}>()
const emit = defineEmits<{ close: [] }>()

/** La historia del cliente en 3 datos: cuánto gastó, cuándo fue su último pedido y qué pide más. */
const story = computed(() => {
  const valid = props.orders.filter((order) => order.status !== 'cancelled')
  // Solo lo que de verdad se cobró: un pedido "pendiente" todavía no se pagó.
  const paid = valid.filter((order) => order.status !== 'pending')
  const spent = paid.reduce((sum, order) => sum + (order.total || 0), 0)
  const counts = new Map<string, number>()
  for (const order of valid) for (const item of order.items || []) counts.set(item.name, (counts.get(item.name) || 0) + item.quantity)
  const favorite = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
  return {
    spent,
    cancelled: props.orders.length - valid.length,
    unpaid: valid.length - paid.length,
    last: props.orders[0]?.createdAt,
    favorite: favorite ? displayProductName(favorite[0]) : '',
  }
})

const phoneLink = computed(() => {
  const digits = (props.customer?.phone || '').replace(/\D/g, '')
  return digits.length >= 9 ? `https://wa.me/${digits}` : ''
})

function closeOnEscape(event: KeyboardEvent) { if (event.key === 'Escape') emit('close') }
watch(() => props.customer, (value) => { document.body.style.overflow = value ? 'hidden' : '' })
onMounted(() => document.addEventListener('keydown', closeOnEscape))
onBeforeUnmount(() => { document.removeEventListener('keydown', closeOnEscape); document.body.style.overflow = '' })
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="customer" class="drawer" role="dialog" aria-modal="true" :aria-label="`Historia de ${customer.name || customer.email}`" @click.self="emit('close')">
        <aside class="drawer__panel">
          <header class="drawer__head">
            <span class="drawer__avatar" aria-hidden="true">{{ initials(customer.name, customer.email) }}</span>
            <div>
              <h2>{{ customer.name || 'Cliente' }}</h2>
              <p>{{ customer.email }}<template v-if="customer.phone"> · {{ customer.phone }}</template></p>
            </div>
            <button type="button" class="drawer__close" aria-label="Cerrar" @click="emit('close')"><i class="fa-solid fa-xmark" aria-hidden="true" /></button>
          </header>

          <div class="drawer__contact">
            <a v-if="phoneLink" :href="phoneLink" target="_blank" rel="noopener" class="contact contact--wa"><i class="fa-brands fa-whatsapp" aria-hidden="true" /> WhatsApp</a>
            <a v-if="customer.phone" :href="`tel:${customer.phone}`" class="contact"><i class="fa-solid fa-phone" aria-hidden="true" /> Llamar</a>
            <a :href="`mailto:${customer.email}`" class="contact"><i class="fa-solid fa-envelope" aria-hidden="true" /> Correo</a>
          </div>

          <!-- Resumen de la historia -->
          <div class="drawer__summary">
            <div><span>Gastó</span><strong>{{ ordersLoading ? '…' : money(story.spent) }}</strong></div>
            <div><span>Último pedido</span><strong>{{ ordersLoading ? '…' : story.last ? relativeTime(story.last) : 'Nunca' }}</strong></div>
            <div><span>Puntos</span><strong>{{ detailLoading ? '…' : (detail?.points ?? customer.points).toLocaleString('es-EC') }}</strong></div>
          </div>
          <p v-if="story.favorite" class="drawer__fav"><i class="fa-solid fa-heart" aria-hidden="true" /> Lo que más pide: <b>{{ story.favorite }}</b></p>

          <CustomerOrders :orders="orders" :loading="ordersLoading" :cancelled="story.cancelled" :unpaid="story.unpaid" />

          <section class="drawer__section">
            <h3>Movimientos de puntos</h3>
            <div v-if="detailLoading" class="sk" aria-hidden="true"><span v-for="n in 2" :key="n" /></div>
            <p v-else-if="!detail?.history?.length" class="drawer__empty">Sin movimientos de puntos todavía.</p>
            <ul v-else class="points">
              <li v-for="(h, i) in detail.history" :key="i">
                <b :class="h.amount >= 0 ? 'pos' : 'neg'">{{ h.amount >= 0 ? '+' : '' }}{{ h.amount }}</b>
                <span>{{ h.reason || 'Movimiento' }}</span>
                <small>{{ absoluteTime(h.date) }}</small>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
// Fondo oscuro detrás del panel: el mismo velo que usa el menú lateral del panel.
.drawer { backdrop-filter: blur(2px); background: rgba(0, 0, 0, 0.45); display: flex; inset: 0; justify-content: flex-end; position: fixed; z-index: 3000; }

.drawer__panel {
  background: var(--admin-bg);
  box-shadow: var(--admin-shadow-lg);
  color: var(--admin-text);
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1rem 1rem max(1rem, env(safe-area-inset-bottom, 0px));
  width: min(100%, 460px);
}

.drawer__head {
  align-items: center;
  display: flex;
  gap: 0.75rem;

  > div { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; }
  h2 { font-size: 1.15rem; font-weight: 800; letter-spacing: -0.02em; margin: 0; overflow-wrap: anywhere; }
  p { color: var(--admin-muted); font-size: 0.8rem; margin: 0.15rem 0 0; overflow-wrap: anywhere; }
}

.drawer__avatar {
  align-items: center;
  background: var(--admin-accent-soft);
  border-radius: 50%;
  color: var(--admin-accent);
  display: flex;
  flex: 0 0 46px;
  font-size: 1.1rem;
  font-weight: 800;
  height: 46px;
  justify-content: center;
}

.drawer__close {
  align-items: center;
  background: var(--admin-hover);
  border: 0;
  border-radius: 12px;
  color: var(--admin-text);
  cursor: pointer;
  display: flex;
  flex: 0 0 44px;
  height: 44px;
  justify-content: center;

  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
}

.drawer__contact { display: flex; flex-wrap: wrap; gap: 0.4rem; }

.contact {
  align-items: center;
  background: var(--admin-surface);
  border: 1px solid var(--admin-line-strong);
  border-radius: 999px;
  color: var(--admin-text);
  display: inline-flex;
  flex: 1 1 auto;
  font-size: 0.8rem;
  font-weight: 800;
  gap: 0.4rem;
  justify-content: center;
  min-height: 44px;
  padding: 0.35rem 0.9rem;
  text-decoration: none;

  &:hover { background: var(--admin-hover); }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
}

.contact--wa { background: var(--admin-success-soft); border-color: transparent; color: var(--admin-success); }

.drawer__summary {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;

  > div {
    background: var(--admin-surface);
    border: 1px solid var(--admin-line);
    border-radius: 14px;
    display: flex;
    flex: 1 1 90px;
    flex-direction: column;
    gap: 0.15rem;
    min-width: 0;
    padding: 0.65rem 0.75rem;
  }

  span { color: var(--admin-muted); font-size: 0.7rem; font-weight: 700; }
  strong { font-size: 1rem; font-variant-numeric: tabular-nums; font-weight: 800; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
}

.drawer__fav {
  align-items: center;
  background: var(--admin-danger-soft);
  border-radius: 12px;
  display: flex;
  font-size: 0.84rem;
  gap: 0.5rem;
  margin: 0;
  padding: 0.6rem 0.8rem;

  i { color: var(--admin-danger); }
}

.drawer__section {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;

  h3 { font-size: 0.92rem; font-weight: 800; margin: 0.3rem 0 0; }
}

.drawer__empty { color: var(--admin-muted); font-size: 0.86rem; margin: 0; padding: 0.75rem 0; }

.points {
  display: flex;
  flex-direction: column;
  list-style: none;
  margin: 0;
  padding: 0;

  li { align-items: baseline; border-top: 1px solid var(--admin-line); display: flex; flex-wrap: wrap; gap: 0.15rem 0.7rem; padding: 0.55rem 0; }
  li:first-child { border-top: 0; }
  b { flex: 0 0 3.2rem; font-variant-numeric: tabular-nums; }
  .pos { color: var(--admin-success); }
  .neg { color: var(--admin-danger); }
  span { flex: 1 1 0; font-size: 0.84rem; min-width: 0; }
  small { color: var(--admin-subtle); flex-basis: 100%; font-size: 0.72rem; padding-left: 3.9rem; }
}

.sk { display: flex; flex-direction: column; gap: 0.5rem; span { animation: sk 1.2s ease-in-out infinite; background: var(--admin-hover); border-radius: 12px; height: 64px; } }
@keyframes sk { 50% { opacity: 0.45; } }

.drawer-enter-active, .drawer-leave-active { transition: opacity 0.25s ease; }
.drawer-enter-active .drawer__panel, .drawer-leave-active .drawer__panel { transition: transform 0.32s var(--admin-ease); }
.drawer-enter-from, .drawer-leave-to { opacity: 0; }
.drawer-enter-from .drawer__panel, .drawer-leave-to .drawer__panel { transform: translateX(100%); }

@media (prefers-reduced-motion: reduce) {
  .drawer-enter-active, .drawer-leave-active, .drawer-enter-active .drawer__panel, .drawer-leave-active .drawer__panel { transition: none; }
  .sk span { animation: none; }
}
</style>
