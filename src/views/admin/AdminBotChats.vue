<script setup lang="ts">
import { ref } from 'vue'
import AdminLayout from '@/components/admin/AdminLayout.vue'
import PageHead from '@/components/admin/catalog-ui/PageHead.vue'
import '@/components/admin/catalog-ui/ui.scss'
import BotKpis from '@/components/admin/bot-chats/BotKpis.vue'
import BotConversationList from '@/components/admin/bot-chats/BotConversationList.vue'
import BotConversation from '@/components/admin/bot-chats/BotConversation.vue'
import { ranges } from '@/components/admin/bot-chats/botFormat'
import { useBotChats } from '@/components/admin/bot-chats/useBotChats'

/**
 * Chats del bot de WhatsApp: cada conversación como la vivió el cliente y, debajo de cada respuesta, qué decidió
 * el bot. Arriba, cuánto se habló y cuánto vendió WhatsApp. Solo lectura; se actualiza sola.
 * Celular: lista → chat (con botón de volver). Escritorio: lista y chat lado a lado.
 */
const chat = ref<InstanceType<typeof BotConversation> | null>(null)
const { range, search, metrics, rows, detail, selectedPhone, loadingList, loadingDetail, error, openConversation, closeConversation } =
  useBotChats((smooth) => chat.value?.scrollToEnd(smooth))
</script>

<template>
  <!-- Envoltorio: así el reset del SCSS con scope de esta vista no le quita el padding a AdminLayout. -->
  <div class="cui-root">
    <AdminLayout>
      <main class="cui-page bot-page" :class="{ 'has-selection': selectedPhone }">
        <PageHead eyebrow="WhatsApp" title="Chats del bot" description="Cada conversación tal cual, con lo que decidió el bot en cada respuesta.">
          <template #actions>
            <div class="cui-segments bot-range" role="group" aria-label="Rango de fechas">
              <button v-for="item in ranges" :key="item.key" type="button" :class="{ 'is-active': range === item.key }" :aria-pressed="range === item.key" @click="range = item.key">
                {{ item.label }}
              </button>
            </div>
          </template>
        </PageHead>

        <BotKpis class="bot-page__kpis" :metrics="metrics" />

        <p v-if="error" class="bot-error" role="alert"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true" /> {{ error }}</p>

        <section class="bot-panes">
          <BotConversationList v-model:search="search" class="bot-panes__list" :rows="rows" :loading="loadingList" :selected-phone="selectedPhone" @open="openConversation" />
          <BotConversation ref="chat" class="bot-panes__chat" :selected-phone="selectedPhone" :detail="detail" :loading="loadingDetail" @close="closeConversation" />
        </section>
      </main>
    </AdminLayout>
  </div>
</template>

<style scoped lang="scss">
.bot-range button { min-height: 44px; padding-inline: 0.95rem; }

.bot-error { align-items: center; background: var(--admin-danger-soft); border-radius: 12px; color: var(--admin-danger); display: flex; font-size: 0.85rem; font-weight: 700; gap: 0.5rem; margin: 0; padding: 0.7rem 0.9rem; }

/* Celular: una sola columna; con un chat abierto se ve el chat y la lista vuelve con "Volver". */
.bot-panes { display: flex; gap: 0.75rem; min-height: 0; }
.bot-panes > .bot-panes__list { flex: 1 1 100%; }
/* `.bot-panes >` le gana al display propio de cada componente hijo. */
.bot-panes > .bot-panes__chat { display: none; flex: 1 1 100%; }
.has-selection .bot-panes > .bot-panes__list { display: none; }
.has-selection .bot-panes > .bot-panes__chat { display: flex; }
/* Con el chat abierto en el celular, los números y la línea de ayuda se esconden (vuelven al cerrar el chat). */
.has-selection .bot-page__kpis,
.has-selection :deep(.page-head__lead) { display: none; }

@media (min-width: 1025px) {
  .bot-page .bot-panes > .bot-panes__list { display: flex; flex: 0 0 340px; max-height: calc(100dvh - 7rem); position: sticky; top: 5rem; }
  .bot-page .bot-panes > .bot-panes__chat { display: flex; flex: 1 1 auto; }
  .has-selection .bot-page__kpis { display: flex; }
  .has-selection :deep(.page-head__lead) { display: block; }
}
</style>
