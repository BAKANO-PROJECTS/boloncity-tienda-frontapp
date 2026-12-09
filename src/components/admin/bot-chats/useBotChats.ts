import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import BotAdminService, { type BotConversationDetail, type BotConversationRow, type BotMetrics } from '@/services/BotAdminService'
import { ecDate, ranges, type RangeKey } from './botFormat'

/**
 * Estado de "Chats del bot": lista + métricas del rango, el chat abierto y el refresco cada 20 s.
 * `scrollToEnd` lo da la vista: baja el hilo del chat al último mensaje.
 */
export function useBotChats(scrollToEnd: (smooth: boolean) => void) {
  const range = ref<RangeKey>('7d')
  const search = ref('')
  const metrics = ref<BotMetrics | null>(null)
  const rows = ref<BotConversationRow[]>([])
  const detail = ref<BotConversationDetail | null>(null)
  const selectedPhone = ref('')
  const loadingList = ref(true)
  const loadingDetail = ref(false)
  const error = ref('')
  let timer: number | undefined
  let searchTimer: number | undefined

  const window_ = computed(() => {
    const now = new Date()
    const days = ranges.find((item) => item.key === range.value)?.days ?? 7
    return { from: ecDate(new Date(now.getTime() - days * 86_400_000)), to: ecDate(now) }
  })

  async function loadList(silent = false) {
    if (!silent) loadingList.value = true
    try {
      const { from, to } = window_.value
      const [metricsResponse, listResponse] = await Promise.all([
        BotAdminService.metrics(from, to),
        BotAdminService.conversations(from, to, search.value.trim()),
      ])
      metrics.value = metricsResponse.data
      rows.value = listResponse.data
      error.value = ''
    } catch {
      if (!silent) error.value = 'No pudimos cargar los chats. Intenta de nuevo en un momento.'
    } finally {
      loadingList.value = false
    }
  }

  async function loadDetail(phone: string, silent = false) {
    if (!phone) return
    if (!silent) loadingDetail.value = true
    try {
      const previous = detail.value?.turns.length || 0
      const response = await BotAdminService.conversation(phone)
      if (selectedPhone.value !== phone) return
      detail.value = response.data
      if (!silent || response.data.turns.length !== previous) {
        await nextTick()
        scrollToEnd(silent)
      }
    } catch {
      if (!silent) detail.value = null
    } finally {
      loadingDetail.value = false
    }
  }

  function openConversation(phone: string) {
    selectedPhone.value = phone
    detail.value = null
    void loadDetail(phone)
  }

  function closeConversation() {
    selectedPhone.value = ''
    detail.value = null
  }

  watch(range, () => void loadList())
  watch(search, () => {
    window.clearTimeout(searchTimer)
    searchTimer = window.setTimeout(() => void loadList(), 350)
  })

  onMounted(() => {
    void loadList()
    // Se actualiza sola: los chats nuevos aparecen sin recargar.
    timer = window.setInterval(() => {
      void loadList(true)
      if (selectedPhone.value) void loadDetail(selectedPhone.value, true)
    }, 20_000)
  })
  onBeforeUnmount(() => {
    window.clearInterval(timer)
    window.clearTimeout(searchTimer)
  })

  return { range, search, metrics, rows, detail, selectedPhone, loadingList, loadingDetail, error, openConversation, closeConversation }
}
