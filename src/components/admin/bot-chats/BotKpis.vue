<script setup lang="ts">
import { computed } from 'vue'
import type { BotMetrics } from '@/services/BotAdminService'
import { money } from './botFormat'

/** Cuánto se habló y cuánto vendió WhatsApp en el rango elegido. */
const props = defineProps<{ metrics: BotMetrics | null }>()

const kpis = computed(() => {
  const m = props.metrics
  if (!m) return []
  return [
    { label: 'Conversaciones', value: String(m.conversations), hint: `${m.messages} mensajes` },
    { label: 'Pedidos por WhatsApp', value: String(m.whatsappOrders), hint: `${m.whatsappPaidOrders} pagados · ${m.whatsappShare}% del total`, tone: 'good' },
    { label: 'Ventas por WhatsApp', value: money(m.whatsappRevenue), hint: 'Solo pedidos pagados', tone: 'good' },
    { label: 'Conversión', value: `${m.conversion}%`, hint: 'Escribieron y compraron' },
    { label: 'Pasaron a asesor', value: String(m.humanHandoffs), hint: `${m.optOuts} pidieron no escribir`, tone: m.humanHandoffs ? 'warn' : undefined },
    { label: 'No entendió', value: String(m.notUnderstood), hint: `${m.offTopic} fuera de tema`, tone: m.notUnderstood ? 'warn' : undefined },
    { label: 'Responde en', value: `${(m.avgResponseMs / 1000).toFixed(1)} s`, hint: `${m.aiVoiceShare}% redactado con IA` },
    { label: 'Errores', value: String(m.errors), hint: m.errors ? 'Revisar' : 'Todo bien', tone: m.errors ? 'bad' : 'good' },
  ] as Array<{ label: string; value: string; hint: string; tone?: 'good' | 'warn' | 'bad' }>
})
</script>

<template>
  <ul v-if="kpis.length" class="bot-kpis">
    <li v-for="kpi in kpis" :key="kpi.label" class="cui-panel" :data-tone="kpi.tone">
      <span class="bot-kpis__label">{{ kpi.label }}</span>
      <strong>{{ kpi.value }}</strong>
      <small>{{ kpi.hint }}</small>
    </li>
  </ul>
</template>

<style scoped lang="scss">
.bot-kpis {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;

  /* Celular: dos por fila. */
  li {
    border-radius: 16px;
    display: flex;
    flex: 1 1 calc(50% - 0.25rem);
    flex-direction: column;
    gap: 0.15rem;
    min-width: 0;
    padding: 0.7rem 0.8rem;
  }

  strong { font-size: 1.25rem; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; overflow-wrap: anywhere; }
  small { color: var(--admin-subtle); font-size: 0.7rem; line-height: 1.35; }
  li[data-tone='good'] strong { color: var(--admin-success); }
  li[data-tone='warn'] strong { color: var(--admin-warning); }
  li[data-tone='bad'] strong { color: var(--admin-danger); }
}

.bot-kpis__label { color: var(--admin-muted); font-size: 0.72rem; font-weight: 700; }

@media (min-width: 641px) {
  .bot-kpis li { flex: 1 1 150px; padding: 0.75rem 0.85rem; }
  .bot-kpis strong { font-size: 1.35rem; }
}
</style>
