import { computed, ref } from 'vue'
import type { OrderDTO } from '@/services/OrderService'
import { useUserStore } from '@/stores/user'
import { useToast } from '@/composables/useToast'
import type { OrderStatus, useOrdersBoard } from '@/composables/useOrdersBoard'

type Board = ReturnType<typeof useOrdersBoard>

/** Acciones del tablero de "Órdenes": notas, cancelación con confirmación, mover y pedir motorizado. */
export function useOrderActions({ move, addNote, requestDriver, findOrder }: Pick<Board, 'move' | 'addNote' | 'requestDriver' | 'findOrder'>) {
  const noteModalOpen = ref(false)
  const noteText = ref('')
  const noteTarget = ref<OrderDTO | null>(null)
  const noteSaving = ref(false)
  const driverLoadingId = ref('')

  function openNoteModal(order: OrderDTO) {
    noteTarget.value = order
    noteText.value = ''
    noteModalOpen.value = true
  }

  function closeNoteModal() {
    noteModalOpen.value = false
    noteText.value = ''
    noteTarget.value = null
  }

  async function submitNote() {
    if (!noteTarget.value || !noteText.value.trim()) return
    noteSaving.value = true
    try {
      await addNote(noteTarget.value, noteText.value.trim())
      closeNoteModal()
    } finally {
      noteSaving.value = false
    }
  }

  // Cancelar exige confirmación con hold de 2 s + motivo: el drop/click solo abre el modal.
  // Además es exclusivo de administración general (el backend lo vuelve a validar).
  const cancelTarget = ref<OrderDTO | null>(null)
  const userStore = useUserStore()
  const { warning: warnToast } = useToast()
  const canCancel = computed(() => userStore.accountType === 'admin' || userStore.allBranches)

  async function confirmCancel(reason: string) {
    const target = cancelTarget.value
    cancelTarget.value = null
    if (target) await move(target, 'cancelled', reason)
  }

  function requestCancel(order: OrderDTO) {
    if (!canCancel.value) {
      warnToast('Solo administración general puede cancelar pedidos. Pide la cancelación a administración.')
      return
    }
    cancelTarget.value = order
  }

  async function handleDrop(orderId: string, status: OrderStatus) {
    const order = findOrder(orderId)
    if (!order || order.status === status) return
    if (status === 'cancelled') { requestCancel(order); return }
    await move(order, status)
  }

  async function handleAdvance(order: OrderDTO, status: OrderStatus) {
    if (status === 'cancelled' && order.status !== 'cancelled') { requestCancel(order); return }
    await move(order, status)
  }

  async function handleDriver(order: OrderDTO) {
    driverLoadingId.value = order._id
    await requestDriver(order)
    driverLoadingId.value = ''
  }

  return {
    noteModalOpen, noteText, noteTarget, noteSaving, openNoteModal, closeNoteModal, submitNote,
    cancelTarget, canCancel, confirmCancel, requestCancel,
    handleDrop, handleAdvance, handleDriver, driverLoadingId,
  }
}
