import { computed, type MaybeRefOrGetter, toValue } from 'vue'
import { useNow } from '@vueuse/core'
import type { OrderDTO } from '@/services/OrderService'
import type { OrderStatus } from '@/composables/useOrdersBoard'

const TIMED: OrderStatus[] = ['pending', 'paid', 'preparing', 'awaiting_pickup', 'ready']

/** Cronómetro de comanda: cuánto lleva el pedido. Solo en las etapas donde el tiempo importa. */
export function useOrderTimer(order: MaybeRefOrGetter<OrderDTO>, status: MaybeRefOrGetter<OrderStatus>) {
  const now = useNow({ interval: 30_000 })

  const elapsedMinutes = computed(() => {
    const current = toValue(order)
    if (!TIMED.includes(toValue(status)) || current.scheduledFor) return null
    const created = current.createdAt ? new Date(current.createdAt).getTime() : NaN
    if (!Number.isFinite(created)) return null
    return Math.max(0, Math.floor((now.value.getTime() - created) / 60_000))
  })

  const elapsedLabel = computed(() => {
    const minutes = elapsedMinutes.value
    if (minutes === null) return ''
    if (minutes < 60) return `${minutes} min`
    const hours = Math.floor(minutes / 60)
    return hours >= 24 ? `${Math.floor(hours / 24)} d` : `${hours} h ${minutes % 60} min`
  })

  const elapsedTone = computed(() => {
    const minutes = elapsedMinutes.value ?? 0
    return minutes >= 30 ? 'late' : minutes >= 15 ? 'warn' : 'ok'
  })

  const isFresh = computed(() => (elapsedMinutes.value ?? 99) < 2 && ['pending', 'paid'].includes(toValue(status)))

  return { elapsedLabel, elapsedTone, isFresh }
}
