<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useEventListener } from '@vueuse/core'
import type { OrderDTO } from '@/services/OrderService'
import HoldToConfirmButton from './order-detail/HoldToConfirmButton.vue'

const props = defineProps<{ order: OrderDTO | null }>()
const emit = defineEmits<{ (e: 'confirm', reason: string): void; (e: 'close'): void }>()

// El motivo es obligatorio: queda en la auditoría y es la única forma de saber
// después quién canceló y por qué (el backend rechaza la cancelación sin motivo).
const reason = ref('')
const reasons = ['Cliente pidió cancelar', 'Producto sin stock', 'Error al tomar el pedido', 'Pedido duplicado', 'Sucursal no puede cumplir', 'Sin motorizado disponible']
const canConfirm = computed(() => reason.value.trim().length >= 3)
// Una cancelación NO reversa el cobro: el dinero se devuelve aparte desde el detalle.
const cardCharged = computed(() => Boolean(props.order?.paymentMethod === 'card' && props.order?.payphone?.transactionId))
// Con reserva de Picker viva, cancelar acá también la cancela allá. Decirlo antes
// es lo que evita la duda de «¿tengo que entrar al panel de Picker además?».
const hasPickerBooking = computed(() => Boolean(props.order?.picker?.bookingId))
watch(() => props.order?._id, () => { reason.value = '' })
// Escape cierra sin cancelar, igual que tocar fuera o «Conservar la orden».
useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.order) emit('close')
})

// Cancelar es irreversible para el cliente (recibe correo): se confirma manteniendo
// presionado 2 s (HoldToConfirmButton), no con un tap accidental.
function confirmHeld() {
  emit('confirm', reason.value.trim())
  reason.value = ''
}
</script>

<template>
  <Teleport to="body">
    <Transition name="cancel-modal">
      <div v-if="order" class="cancel-overlay" @click.self="emit('close')">
        <div class="cancel-modal" role="alertdialog" aria-modal="true" aria-labelledby="cancel-modal-title">
          <div class="cancel-modal__body">
            <span class="cancel-modal__icon"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true" /></span>
            <h2 id="cancel-modal-title">¿Cancelar la orden {{ order.orderNumber }}?</h2>
            <p>
              El pedido de <b>{{ order.customerName || order.customerEmail }}</b> pasará a
              <b>Cancelada</b> y el cliente recibirá el aviso por correo.
            </p>

            <p v-if="hasPickerBooking" class="cancel-modal__picker">
              <i class="fa-solid fa-motorcycle" aria-hidden="true" />
              <span>También se <b>cancela el delivery en Picker</b>, así que el motorizado deja de
                buscarse y no llega al local. Si Picker no acepta, te avisamos acá mismo para que
                lo canceles desde su panel.</span>
            </p>

            <p v-if="cardCharged" class="cancel-modal__warning">
              <i class="fa-solid fa-credit-card" aria-hidden="true" />
              <span>Este pedido está <b>pagado con tarjeta</b>. Cancelar <b>no anula el cobro</b>: para
                devolver el dinero entra al detalle de la orden y, en la tarjeta «Pago», usa <b>Devolver</b>.</span>
            </p>

            <div class="cancel-modal__reason">
              <label for="cancel-reason">Motivo de la cancelación (obligatorio)</label>
              <div class="cancel-modal__chips">
                <button v-for="option in reasons" :key="option" type="button" :class="{ active: reason === option }" @click="reason = option">{{ option }}</button>
              </div>
              <textarea id="cancel-reason" v-model="reason" rows="2" placeholder="Ej.: el cliente pidió cancelar por teléfono" />
              <small>Queda registrado con tu usuario en la auditoría del pedido.</small>
            </div>
          </div>

          <div class="cancel-modal__actions">
            <HoldToConfirmButton v-slot="{ holding }" :disabled="!canConfirm" :duration="2000" @confirm="confirmHeld">
              <i class="fa-solid fa-hand-point-down" aria-hidden="true" />
              {{ !canConfirm ? 'Escribe el motivo para poder cancelar' : holding ? 'Sigue presionando…' : 'Mantén presionado 2 s para cancelar' }}
            </HoldToConfirmButton>

            <button type="button" class="cancel-modal__keep" @click="emit('close')">
              <i class="fa-solid fa-arrow-left" aria-hidden="true" /> Conservar la orden
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="scss">
.cancel-overlay {
  align-items: center;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  display: flex;
  inset: 0;
  justify-content: center;
  padding: 0.75rem;
  position: fixed;
  z-index: 99998;
}

// En el celular el modal cabe en pantalla: el contenido se desplaza y las acciones quedan fijas abajo.
.cancel-modal {
  background: var(--admin-surface);
  border: 1px solid var(--admin-line);
  border-radius: 24px;
  box-shadow: var(--admin-shadow-lg);
  color: var(--admin-text);
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 1.5rem);
  max-height: calc(100dvh - 1.5rem);
  max-width: 400px;
  overflow: hidden;
  text-align: center;
  // El long-press no debe seleccionar ni copiar texto (menú de copiar en móvil).
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  width: 100%;
}

.cancel-modal__body {
  align-items: center;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 0.9rem;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 1.5rem 1.1rem 1rem;
}

.cancel-modal__actions {
  border-top: 1px solid var(--admin-line);
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  gap: 0.6rem;
  padding: 0.85rem 1.1rem calc(0.85rem + env(safe-area-inset-bottom));
}

@media (min-width: 480px) {
  .cancel-overlay { padding: 1rem; }
  .cancel-modal { max-height: calc(100vh - 2rem); max-height: calc(100dvh - 2rem); }
  .cancel-modal__body { padding: 1.8rem 1.4rem 1rem; }
  .cancel-modal__actions { padding-inline: 1.4rem; }
}

.cancel-modal__icon {
  align-items: center;
  background: var(--admin-danger-soft);
  border-radius: 50%;
  color: var(--admin-danger);
  display: flex;
  font-size: 1.6rem;
  height: 64px;
  justify-content: center;
  width: 64px;
}

.cancel-modal h2 { font-size: 1.25rem; letter-spacing: -0.02em; }
.cancel-modal p { color: var(--admin-muted); font-size: 0.9rem; line-height: 1.5; }
.cancel-modal__picker {
  align-items: flex-start;
  background: var(--admin-info-soft);
  border-radius: 12px;
  color: var(--admin-text);
  display: flex;
  font-size: 0.84rem;
  gap: 0.5rem;
  line-height: 1.5;
  padding: 0.7rem 0.85rem;
  text-align: left;

  i { margin-top: 0.2rem; }
}

.cancel-modal__warning {
  align-items: flex-start;
  background: var(--admin-warning-soft);
  border: 1px solid color-mix(in srgb, var(--admin-warning) 40%, transparent);
  border-radius: 12px;
  color: var(--admin-text) !important;
  display: flex;
  font-size: 0.82rem;
  gap: 0.5rem;
  padding: 0.7rem 0.85rem;
  text-align: left;
}

.cancel-modal__reason {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  text-align: left;
  // El textarea sí debe poder seleccionarse aunque el modal bloquee la selección.
  user-select: text;
  -webkit-user-select: text;
  width: 100%;
}

.cancel-modal__reason label { color: var(--admin-muted); font-size: 0.72rem; font-weight: 900; letter-spacing: 0.06em; text-transform: uppercase; }
.cancel-modal__reason small { color: var(--admin-subtle); font-size: 0.72rem; }

.cancel-modal__chips { display: flex; flex-wrap: wrap; gap: 0.35rem; }
.cancel-modal__chips button {
  background: var(--admin-surface);
  border: 1px solid var(--admin-line-strong);
  border-radius: 999px;
  color: var(--admin-text);
  min-height: 44px;
  cursor: pointer;
  font-size: 0.72rem;
  font-weight: 800;
  padding: 0.35rem 0.6rem;
}
.cancel-modal__chips button.active { background: var(--admin-danger-soft); border-color: var(--admin-danger); color: var(--admin-danger); }

.cancel-modal__reason textarea {
  background: var(--admin-input-bg);
  border: 1px solid var(--admin-line-strong);
  border-radius: 12px;
  color: var(--admin-text);
  font: inherit;
  font-size: 0.88rem;
  padding: 0.6rem 0.75rem;
  resize: vertical;
  width: 100%;
}

.cancel-modal__keep {
  align-items: center;
  background: var(--admin-accent-soft);
  border: 0;
  border-radius: 12px;
  color: var(--admin-accent);
  cursor: pointer;
  display: flex;
  font-weight: 800;
  gap: 0.5rem;
  justify-content: center;
  min-height: 48px;
  padding: 0.7rem 1rem;
  width: 100%;
}

.cancel-modal-enter-active,
.cancel-modal-leave-active { transition: opacity 0.25s ease; }
.cancel-modal-enter-active .cancel-modal { transition: opacity 0.25s ease, transform 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
.cancel-modal-leave-active .cancel-modal { transition: opacity 0.2s ease, transform 0.2s ease; }
.cancel-modal-enter-from,
.cancel-modal-leave-to { opacity: 0; }
.cancel-modal-enter-from .cancel-modal { opacity: 0; transform: translateY(24px) scale(0.95); }
.cancel-modal-leave-to .cancel-modal { opacity: 0; transform: translateY(10px) scale(0.97); }
.cancel-modal__reason textarea:focus { border-color: var(--admin-danger); outline: none; }
.cancel-modal__chips button:focus-visible, .cancel-modal__keep:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .cancel-modal-enter-active .cancel-modal, .cancel-modal-leave-active .cancel-modal { transition: opacity 0.2s ease; }
  .cancel-modal-enter-from .cancel-modal, .cancel-modal-leave-to .cancel-modal { transform: none; }
}
</style>
