<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import OrderService from '@/services/OrderService'
import { BOT_WHATSAPP_URL } from '@/utils/whatsappBot'

// Datos de factura de un pedido hecho por WhatsApp. La política de WhatsApp no deja pedir la cédula
// por chat, así que el bot manda este link; el correo del pedido hace de llave (igual que /pago).
const route = useRoute()
const orderNumber = String(route.params.orderNumber || '')
const email = String(route.query.email || '')

const docNumber = ref('')
const name = ref('')
const address = ref('')
const sending = ref(false)
const error = ref(email ? '' : 'El enlace está incompleto. Pídele uno nuevo al bot.')
const saved = ref(false)

async function submit() {
  sending.value = true
  error.value = ''
  try {
    await OrderService.setBilling(orderNumber, { email, docNumber: docNumber.value, name: name.value, address: address.value })
    saved.value = true
  } catch (err) {
    error.value = (err as { message?: string })?.message || 'No pudimos guardar tus datos. Intenta de nuevo.'
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <main class="invoice-page">
    <section class="invoice-card" aria-labelledby="invoice-title">
      <p class="invoice-card__brand">BOLONCITY</p>
      <h1 id="invoice-title">Datos de factura</h1>
      <p>Pedido <strong>{{ orderNumber }}</strong></p>

      <template v-if="saved">
        <p class="invoice-card__ok" role="status">✅ Listo, guardamos tus datos. Tu factura sale con ellos.</p>
        <a :href="BOT_WHATSAPP_URL" class="invoice-card__back">Volver a WhatsApp</a>
      </template>

      <form v-else-if="email" class="invoice-form" method="post" @submit.prevent="submit">
        <div class="field">
          <label for="docNumber">Cédula o RUC <span aria-hidden="true">*</span></label>
          <input
            id="docNumber" v-model.trim="docNumber" name="docNumber" type="text" inputmode="numeric"
            pattern="\d{10}|\d{13}" maxlength="13" required autocomplete="off" autocorrect="off" spellcheck="false"
            aria-describedby="docNumber-help" enterkeyhint="next"
          />
          <span id="docNumber-help" class="hint">Cédula: 10 dígitos · RUC: 13 dígitos.</span>
        </div>
        <div class="field">
          <label for="name">Nombre o razón social <span aria-hidden="true">*</span></label>
          <input id="name" v-model.trim="name" name="name" type="text" minlength="2" maxlength="120" required autocomplete="name" enterkeyhint="next" />
        </div>
        <div class="field">
          <label for="address">Dirección (opcional)</label>
          <input id="address" v-model.trim="address" name="address" type="text" maxlength="200" autocomplete="street-address" enterkeyhint="done" />
        </div>
        <p v-if="error" class="invoice-card__error" role="alert">{{ error }}</p>
        <button type="submit" :disabled="sending">{{ sending ? 'Guardando…' : 'Guardar datos de factura' }}</button>
        <p class="hint">Tus datos solo se usan para emitir la factura. <RouterLink to="/privacidad">Política de privacidad</RouterLink></p>
      </form>

      <p v-else class="invoice-card__error" role="alert">{{ error }}</p>
    </section>
  </main>
</template>

<style scoped lang="scss">
.invoice-page { align-items: center; background: #f8f6ec; display: flex; justify-content: center; min-height: 100vh; padding: 1rem; }
.invoice-card { background: #fff; border-radius: 20px; box-shadow: 0 20px 48px rgba(0, 0, 0, .12); max-width: 440px; padding: 2rem; text-align: center; width: 100%; }
.invoice-card__brand { color: #235931; font-size: .75rem; font-weight: 800; letter-spacing: .16em; margin: 0; }
.invoice-card__error { color: #b3261e; }
.invoice-card__ok { color: #235931; font-weight: 700; }
.invoice-card__back { align-items: center; background: #235931; border-radius: 999px; color: #fff; display: inline-flex; font-weight: 700; min-height: 48px; padding: .75rem 1.5rem; text-decoration: none; }
.invoice-form { display: flex; flex-direction: column; gap: 1rem; margin-block-start: 1.5rem; text-align: start; }
.field { display: flex; flex-direction: column; gap: .25rem; }
.field label { font-weight: 700; }
.field input { border: 1px solid #767676; border-radius: 10px; font: inherit; font-size: max(1rem, 1em); min-height: 48px; padding: .75rem; }
.field input:focus-visible { outline: 3px solid #235931; outline-offset: 2px; }
.field input:user-invalid { border-color: #b3261e; }
.hint { color: #555; font-size: .875rem; }
button { background: #235931; border: 0; border-radius: 999px; color: #fff; cursor: pointer; font: inherit; font-weight: 700; min-height: 48px; padding: .75rem 1.5rem; }
button:disabled { opacity: .6; }
</style>
