<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { BotConversationDetail } from '@/services/BotAdminService'
import { describeDecision, describeStep } from '@/utils/botDecisions'
import { dayLabel, initial, money, prettyPhone, statusLabel, time, waHtml, whatsappLink } from './botFormat'

/** Un chat tal cual lo vivió el cliente y, debajo de cada respuesta, qué decidió el bot. */
const props = defineProps<{ selectedPhone: string; detail: BotConversationDetail | null; loading: boolean }>()
defineEmits<{ close: [] }>()

const thread = ref<HTMLElement | null>(null)
function scrollToEnd(smooth: boolean) {
  thread.value?.scrollTo({ top: thread.value.scrollHeight, behavior: smooth ? 'smooth' : 'auto' })
}
defineExpose({ scrollToEnd })

/** Mensajes agrupados por día, para separar el chat con "martes 2 de octubre". */
const groupedTurns = computed(() => {
  const groups: Array<{ day: string; turns: BotConversationDetail['turns'] }> = []
  for (const turn of props.detail?.turns || []) {
    const day = dayLabel(turn.at)
    const last = groups[groups.length - 1]
    if (last && last.day === day) last.turns.push(turn)
    else groups.push({ day, turns: [turn] })
  }
  return groups
})

const orderIdByNumber = computed(() => new Map((props.detail?.orders || []).map((order) => [order.orderNumber, order.id])))
const cartLine = computed(() => (props.detail?.state?.cart || []).map((item) => `${item.quantity} x ${item.name}`).join(' · '))
</script>

<template>
  <section class="bot-chat cui-panel" aria-live="polite">
    <div v-if="!selectedPhone" class="cui-empty bot-chat__placeholder">
      <i class="fa-regular fa-comments" aria-hidden="true" />
      <strong>Elige una conversación</strong>
      <p>Vas a ver cada mensaje del cliente, lo que respondió el bot y por qué.</p>
    </div>

    <template v-else>
      <header class="bot-chat__head">
        <button type="button" class="bot-chat__back" aria-label="Volver a la lista de chats" title="Volver a la lista" @click="$emit('close')">
          <i class="fa-solid fa-arrow-left" aria-hidden="true" />
        </button>
        <span class="bot-avatar" aria-hidden="true">{{ initial({ name: detail?.name || '', phone: selectedPhone }) }}</span>
        <div class="bot-chat__who">
          <strong>{{ detail?.name || prettyPhone(selectedPhone) }}</strong>
          <small>{{ prettyPhone(selectedPhone) }}<template v-if="detail?.state"> · {{ describeStep(detail.state.stage) }}</template></small>
        </div>
        <a v-if="whatsappLink(selectedPhone)" class="cui-btn cui-btn--primary bot-chat__wa" :href="whatsappLink(selectedPhone)" target="_blank" rel="noopener">
          <i class="fa-brands fa-whatsapp" aria-hidden="true" /><span>Escribirle</span>
        </a>
      </header>

      <div v-if="detail && (cartLine || detail.orders.length)" class="bot-chat__context">
        <span v-if="cartLine"><i class="fa-solid fa-basket-shopping" aria-hidden="true" /> {{ cartLine }}</span>
        <span v-if="detail.state?.scheduledLabel"><i class="fa-regular fa-calendar" aria-hidden="true" /> {{ detail.state.scheduledLabel }}</span>
        <RouterLink v-for="order in detail.orders.slice(0, 4)" :key="order.id" :to="`/admin/ordenes/${order.id}`" class="bot-order">
          {{ order.orderNumber }} · {{ money(order.total) }}
          <span class="status-pill" :data-status="order.status">{{ statusLabel(order.status) }}</span>
        </RouterLink>
      </div>

      <div ref="thread" class="bot-thread">
        <p v-if="loading && !detail" class="bot-thread__note">Cargando chat…</p>
        <p v-else-if="detail && !detail.turns.length" class="bot-thread__note">No hay mensajes en los últimos 30 días.</p>
        <template v-for="group in groupedTurns" :key="group.day">
          <p class="bot-day"><span>{{ group.day }}</span></p>
          <div v-for="turn in group.turns" :key="turn.id" class="bot-turn">
            <div class="bubble bubble--customer">
              <p v-if="turn.message" v-html="waHtml(turn.message)" />
              <p v-else class="bubble__media"><i class="fa-solid fa-paperclip" aria-hidden="true" /> {{ turn.media || 'Ubicación o archivo' }}</p>
              <time :datetime="turn.at">{{ time(turn.at) }}</time>
            </div>
            <div v-if="turn.reply || turn.error" class="bubble bubble--bot">
              <p v-if="turn.reply" v-html="waHtml(turn.reply)" />
              <p v-if="turn.error" class="bubble__error"><i class="fa-solid fa-bug" aria-hidden="true" /> {{ turn.error }}</p>
              <footer class="bubble__meta">
                <span class="decision" :data-tone="describeDecision(turn.decision).tone" :title="turn.decision">
                  {{ describeDecision(turn.decision).label }}
                </span>
                <span>{{ describeStep(turn.step) }}</span>
                <span>{{ (turn.ms / 1000).toFixed(1) }} s</span>
                <span>{{ turn.aiVoice ? 'Redactado con IA' : 'Plantilla' }}</span>
                <RouterLink v-if="turn.orderNumber && orderIdByNumber.get(turn.orderNumber)" :to="`/admin/ordenes/${orderIdByNumber.get(turn.orderNumber)}`">
                  Ver {{ turn.orderNumber }} <i class="fa-solid fa-arrow-right" aria-hidden="true" />
                </RouterLink>
              </footer>
            </div>
          </div>
        </template>
      </div>
    </template>
  </section>
</template>

<style scoped lang="scss">
.bot-chat { display: flex; flex-direction: column; min-width: 0; overflow: hidden; }
.bot-chat__placeholder { flex: 1; justify-content: center; }

.bot-chat__head { align-items: center; border-bottom: 1px solid var(--admin-line); display: flex; gap: 0.6rem; padding: 0.6rem; }
.bot-chat__back {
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
.bot-chat__who { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.bot-chat__who strong { font-size: 0.95rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bot-chat__who small { color: var(--admin-muted); font-size: 0.74rem; }
.bot-chat__wa { flex: 0 0 auto; min-height: 44px; padding: 0.5rem 0.85rem; }
/* Celular: el avatar se esconde para que el nombre quepa junto al botón. */
.bot-chat__head > .bot-avatar { display: none; }

.bot-avatar { align-items: center; background: var(--admin-accent-soft); border-radius: 50%; color: var(--admin-accent); flex: 0 0 40px; font-size: 0.78rem; font-weight: 800; height: 40px; justify-content: center; }

.bot-chat__context { align-items: center; background: var(--admin-surface-2); border-bottom: 1px solid var(--admin-line); display: flex; flex-wrap: wrap; font-size: 0.76rem; gap: 0.4rem 0.9rem; padding: 0.55rem 0.75rem; }
.bot-chat__context > span { align-items: center; color: var(--admin-muted); display: inline-flex; gap: 0.35rem; min-width: 0; overflow-wrap: anywhere; }
.bot-order { align-items: center; background: var(--admin-surface); border: 1px solid var(--admin-line); border-radius: 999px; color: var(--admin-text); display: inline-flex; flex-wrap: wrap; font-weight: 800; gap: 0.45rem; min-height: 44px; padding: 0.2rem 0.3rem 0.2rem 0.65rem; text-decoration: none; }
.bot-order:hover { border-color: var(--admin-accent); }

.bot-thread {
  background: radial-gradient(circle at 20% 10%, var(--admin-accent-soft), transparent 40%), var(--admin-bg);
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.6rem;
  max-height: calc(100dvh - 15rem);
  min-height: 320px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1rem 0.6rem 1.4rem;
}
.bot-thread__note { color: var(--admin-muted); font-size: 0.85rem; margin: 0; padding: 2rem 1rem; text-align: center; }

.bot-day { display: flex; justify-content: center; margin: 0.4rem 0; }
.bot-day span { background: var(--admin-surface); border: 1px solid var(--admin-line); border-radius: 999px; color: var(--admin-muted); font-size: 0.7rem; font-weight: 800; padding: 0.2rem 0.75rem; text-transform: capitalize; }

.bot-turn { display: flex; flex-direction: column; gap: 0.35rem; }

.bubble { border-radius: 16px; box-shadow: var(--admin-shadow); display: flex; flex-direction: column; gap: 0.35rem; max-width: 88%; padding: 0.6rem 0.8rem 0.45rem; }
.bubble p { font-size: 0.86rem; line-height: 1.45; margin: 0; overflow-wrap: anywhere; white-space: pre-wrap; }
.bubble :deep(a) { color: var(--admin-info); text-decoration: underline; }
.bubble time { align-self: flex-end; color: var(--admin-subtle); font-size: 0.66rem; }
.bubble--customer { align-self: flex-start; background: var(--admin-surface); border-top-left-radius: 4px; }
.bubble--bot { align-self: flex-end; background: color-mix(in srgb, var(--admin-accent) 14%, var(--admin-surface)); border-top-right-radius: 4px; }
.bubble__media { color: var(--admin-muted); font-style: italic; }
.bubble p.bubble__error { background: var(--admin-danger-soft); border-radius: 10px; color: var(--admin-danger); font-size: 0.78rem; padding: 0.4rem 0.55rem; }

.bubble__meta { align-items: center; border-top: 1px dashed var(--admin-line-strong); display: flex; flex-wrap: wrap; font-size: 0.68rem; gap: 0.3rem 0.6rem; padding-top: 0.4rem; }
.bubble__meta > span { color: var(--admin-subtle); }
.bubble__meta a { align-items: center; color: var(--admin-accent); display: inline-flex; font-weight: 800; gap: 0.3rem; min-height: 44px; }
.bubble__meta > .decision { background: var(--admin-info-soft); border-radius: 999px; color: var(--admin-info); font-weight: 800; padding: 0.15rem 0.55rem; }
.bubble__meta > .decision[data-tone='good'] { background: var(--admin-success-soft); color: var(--admin-success); }
.bubble__meta > .decision[data-tone='warn'] { background: var(--admin-warning-soft); color: var(--admin-warning); }
.bubble__meta > .decision[data-tone='bad'] { background: var(--admin-danger-soft); color: var(--admin-danger); }

@media (min-width: 481px) {
  .bot-chat__head { padding: 0.7rem 0.85rem; }
  .bot-chat__head > .bot-avatar { display: flex; }
  .bot-thread { padding: 1rem 0.85rem 1.4rem; }
  .bubble { max-width: min(78%, 560px); }
}

@media (min-width: 1025px) {
  .bot-chat__back { display: none; }
  .bot-thread { max-height: calc(100dvh - 13rem); min-height: 420px; }
}
</style>
