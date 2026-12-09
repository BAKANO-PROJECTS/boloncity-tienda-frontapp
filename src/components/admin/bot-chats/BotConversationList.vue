<script setup lang="ts">
import type { BotConversationRow } from '@/services/BotAdminService'
import { describeStep } from '@/utils/botDecisions'
import { relativeTime } from '@/components/admin/order-detail/orderStory'
import { initial, prettyPhone } from './botFormat'

/** Lista de conversaciones del rango, con buscador por teléfono. */
defineProps<{ rows: BotConversationRow[]; loading: boolean; selectedPhone: string }>()
const search = defineModel<string>('search', { required: true })
defineEmits<{ open: [phone: string] }>()
</script>

<template>
  <aside class="bot-list cui-panel" aria-label="Conversaciones">
    <label class="cui-search">
      <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
      <input v-model="search" type="search" inputmode="tel" placeholder="Buscar por teléfono" aria-label="Buscar por teléfono" autocomplete="off" />
    </label>

    <div v-if="loading && !rows.length" class="bot-list__skeleton" aria-hidden="true">
      <span v-for="n in 6" :key="n" />
    </div>
    <div v-else-if="!rows.length" class="cui-empty">
      <i class="fa-regular fa-comments" aria-hidden="true" />
      <strong>Sin chats</strong>
      <p>Todavía no hay chats en este rango.</p>
    </div>
    <ul v-else class="bot-list__rows">
      <li v-for="row in rows" :key="row.phone">
        <button type="button" class="bot-row" :class="{ active: row.phone === selectedPhone }" @click="$emit('open', row.phone)">
          <span class="bot-avatar" aria-hidden="true">{{ initial(row) }}</span>
          <span class="bot-row__body">
            <span class="bot-row__top">
              <strong>{{ row.name || prettyPhone(row.phone) }}</strong>
              <time :datetime="row.lastAt">{{ relativeTime(row.lastAt) }}</time>
            </span>
            <span class="bot-row__preview">{{ row.lastMessage || '[sin texto]' }}</span>
            <span class="bot-row__tags">
              <span v-if="row.lastOrder" class="cui-chip cui-chip--good"><i class="fa-solid fa-receipt" aria-hidden="true" /> {{ row.lastOrder.orderNumber }}</span>
              <span v-else class="cui-chip">{{ describeStep(row.lastStep) }}</span>
              <span v-if="row.human" class="cui-chip cui-chip--warn"><i class="fa-solid fa-headset" aria-hidden="true" /> Asesor</span>
              <span v-if="row.optedOut" class="cui-chip cui-chip--warn">No escribir</span>
              <span v-if="row.errors" class="cui-chip cui-chip--bad">{{ row.errors }} error{{ row.errors === 1 ? '' : 'es' }}</span>
            </span>
          </span>
        </button>
      </li>
    </ul>
  </aside>
</template>

<style scoped lang="scss">
.bot-list { display: flex; flex-direction: column; gap: 0.6rem; min-width: 0; padding: 0.6rem; }

.bot-list__rows { display: flex; flex-direction: column; gap: 0.2rem; list-style: none; margin: 0; overflow-y: auto; padding: 0; }

.bot-row {
  align-items: flex-start;
  background: transparent;
  border: 0;
  border-radius: 14px;
  color: var(--admin-text);
  cursor: pointer;
  display: flex;
  gap: 0.7rem;
  min-height: 64px;
  padding: 0.65rem;
  text-align: left;
  transition: background-color 0.18s ease;
  width: 100%;

  &:hover { background: var(--admin-hover); }
  &.active { background: var(--admin-accent-soft); }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
}

.bot-row__body { display: flex; flex: 1; flex-direction: column; gap: 0.2rem; min-width: 0; }
.bot-row__top { align-items: baseline; display: flex; gap: 0.5rem; justify-content: space-between; }
.bot-row__top strong { font-size: 0.9rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bot-row__top time { color: var(--admin-subtle); flex: 0 0 auto; font-size: 0.7rem; }
.bot-row__preview { color: var(--admin-muted); font-size: 0.8rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bot-row__tags { display: flex; flex-wrap: wrap; gap: 0.3rem; margin-top: 0.15rem; }
.bot-row__tags .cui-chip { font-size: 0.66rem; font-weight: 800; padding: 0.18rem 0.5rem; }

.bot-avatar { align-items: center; background: var(--admin-accent-soft); border-radius: 50%; color: var(--admin-accent); display: flex; flex: 0 0 40px; font-size: 0.78rem; font-weight: 800; height: 40px; justify-content: center; }

.bot-list__skeleton { display: flex; flex-direction: column; gap: 0.5rem; }
.bot-list__skeleton span { animation: bot-pulse 1.4s ease-in-out infinite; background: var(--admin-hover); border-radius: 14px; height: 64px; }

@keyframes bot-pulse { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }

@media (prefers-reduced-motion: reduce) {
  .bot-list__skeleton span { animation: none; }
  .bot-row { transition: none; }
}
</style>
