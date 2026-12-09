<script setup lang="ts">
import { computed } from 'vue'
import type { OrderDTO } from '@/services/OrderService'

/** Quién pidió y cómo contactarlo (WhatsApp, llamada, correo). Parte de la cabecera del detalle. */
const props = defineProps<{ order: OrderDTO }>()

const phoneDigits = computed(() => (props.order.customerPhone || '').replace(/\D/g, ''))
const whatsappLink = computed(() => (phoneDigits.value.length >= 9 ? `https://wa.me/${phoneDigits.value}` : ''))
</script>

<template>
  <div class="hero__customer">
    <span class="hero__avatar" aria-hidden="true">{{ (order.customerName || order.customerEmail || '?').trim().slice(0, 1).toUpperCase() }}</span>
    <div class="hero__who">
      <strong>{{ order.customerName || 'Cliente sin nombre' }}</strong>
      <small>{{ order.customerEmail }}<template v-if="order.customerPhone"> · {{ order.customerPhone }}</template></small>
    </div>
    <div class="hero__contact">
      <a v-if="whatsappLink" :href="whatsappLink" target="_blank" rel="noopener" class="hero__chip hero__chip--wa" aria-label="Escribir por WhatsApp">
        <i class="fa-brands fa-whatsapp" aria-hidden="true" /><span>WhatsApp</span>
      </a>
      <a v-if="order.customerPhone" :href="`tel:${order.customerPhone}`" class="hero__chip" aria-label="Llamar al cliente">
        <i class="fa-solid fa-phone" aria-hidden="true" /><span>Llamar</span>
      </a>
      <a v-if="order.customerEmail" :href="`mailto:${order.customerEmail}`" class="hero__chip" aria-label="Escribir un correo">
        <i class="fa-solid fa-envelope" aria-hidden="true" /><span>Correo</span>
      </a>
    </div>
  </div>
</template>

<style scoped lang="scss">
.hero__customer {
  align-items: center;
  background: var(--admin-surface-2);
  border: 1px solid var(--admin-line);
  border-radius: 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  padding: 0.75rem;
}

.hero__avatar {
  align-items: center;
  background: var(--admin-accent);
  border-radius: 50%;
  color: var(--admin-on-accent);
  display: flex;
  flex: 0 0 40px;
  font-weight: 800;
  height: 40px;
  justify-content: center;
}

.hero__who {
  display: flex;
  flex: 1 1 180px;
  flex-direction: column;
  min-width: 0;

  strong { font-size: 0.95rem; }
  small { color: var(--admin-muted); font-size: 0.78rem; overflow-wrap: anywhere; }
}

.hero__contact { display: flex; flex-wrap: wrap; gap: 0.4rem; }

.hero__chip {
  align-items: center;
  background: var(--admin-surface);
  border: 1px solid var(--admin-line-strong);
  border-radius: 999px;
  color: var(--admin-text);
  display: inline-flex;
  font-size: 0.76rem;
  font-weight: 800;
  gap: 0.4rem;
  min-height: 44px;
  padding: 0.35rem 0.75rem;
  text-decoration: none;
  transition: background 0.2s ease, border-color 0.2s ease;

  &:hover { background: var(--admin-hover); }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
}

.hero__chip--wa { background: var(--admin-success-soft); border-color: transparent; color: var(--admin-success); }

@media (prefers-reduced-motion: reduce) {
  .hero__chip { transition: none; }
}
</style>
