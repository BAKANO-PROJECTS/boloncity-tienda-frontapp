<script setup lang="ts">
import { ref } from 'vue'
import OrderService, { type OrderDTO } from '@/services/OrderService'
import { useToast } from '@/composables/useToast'

/**
 * Confirmación del reverso con PayPhone: motivo obligatorio y botón final. La abre AdminOrderRefundPanel solo
 * cuando la devolución está permitida (rol, mismo día, antes de las 20:00 y sin reverso previo).
 */
const props = defineProps<{ order: OrderDTO }>()
const emit = defineEmits<{ (e: 'refunded', order: OrderDTO): void; (e: 'close'): void }>()

const { success, error, warning } = useToast()
const reason = ref('')
const submitting = ref(false)

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(amount / 100)
}

function cancel() {
  reason.value = ''
  emit('close')
}

async function submit() {
  if (!reason.value.trim()) { error('Escribe el motivo de la devolución.'); return }
  try {
    submitting.value = true
    const response = await OrderService.refund(props.order._id, reason.value.trim())
    emit('refunded', response.data.order)
    if (response.data.pickerCancelWarning) warning('PayPhone aprobó el reverso. ' + response.data.pickerCancelWarning)
    else success('PayPhone aprobó el reverso. El pedido quedó cancelado.')
    cancel()
  } catch (requestError: any) {
    error(requestError?.message || 'PayPhone rechazó el reverso.')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="refund-confirm">
    <p class="refund-confirm__warning">
      <i class="fa-solid fa-triangle-exclamation" aria-hidden="true" />
      Vas a devolver <strong>{{ formatCurrency(order.total) }}</strong> a la tarjeta del cliente y el pedido
      <strong>{{ order.orderNumber }}</strong> quedará cancelado. Esta acción no se puede deshacer.
    </p>
    <label class="refund-reason">
      <span>Motivo de la devolución</span>
      <input v-model="reason" placeholder="Ej: producto agotado, cliente canceló" :disabled="submitting" />
    </label>
    <div class="refund-confirm__actions">
      <button type="button" class="ghost" :disabled="submitting" @click="cancel">No devolver</button>
      <button type="button" class="danger" :disabled="submitting || !reason.trim()" @click="submit">
        <i class="fa-solid fa-rotate-left" aria-hidden="true" /> {{ submitting ? 'REVERSANDO...' : 'CONFIRMAR DEVOLUCIÓN' }}
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.refund-confirm {
  background: var(--admin-danger-soft);
  border: 1px solid color-mix(in srgb, var(--admin-danger) 30%, transparent);
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  padding: 0.85rem;
}

.refund-confirm__warning { align-items: flex-start; color: var(--admin-danger); display: flex; font-size: 0.8rem; gap: 0.45rem; line-height: 1.45; margin: 0; }

.refund-reason {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;

  span { color: var(--admin-danger); font-size: 0.68rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }

  input {
    background: var(--admin-input-bg);
    border: 1px solid var(--admin-line-strong);
    border-radius: 10px;
    color: var(--admin-text);
    min-height: 44px;
    padding: 0.55rem 0.7rem;
    width: 100%;
  }
}

.refund-confirm__actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  button { border-radius: 12px; font-size: 0.78rem; font-weight: 800; min-height: 44px; padding: 0.6rem 1rem; }
  .ghost { background: var(--admin-surface); border: 1px solid var(--admin-line-strong); color: var(--admin-text); }
  .danger { background: var(--admin-danger); color: var(--admin-on-accent); }
  .danger:disabled { opacity: 0.55; }
}

@media (min-width: 640px) {
  .refund-confirm__actions { flex-direction: row; justify-content: flex-end; }
  .refund-confirm__actions button { flex: 0 0 auto; min-width: 160px; }
}
</style>
