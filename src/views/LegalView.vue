<script setup lang="ts">
// Textos legales. WhatsApp exige una política de privacidad publicada para usar su API.
defineProps<{ doc: 'privacidad' | 'terminos' }>()
const contact = '+593 99 315 7333'
const updated = '8 de diciembre de 2026'
</script>

<template>
  <main class="legal">
    <article v-if="doc === 'privacidad'">
      <h1>Política de privacidad</h1>
      <p class="legal__date">Última actualización: {{ updated }}</p>
      <p>Boloncity ("nosotros") cuida los datos personales de quienes compran en boloncity.com y en nuestro WhatsApp, conforme a la Ley Orgánica de Protección de Datos Personales del Ecuador.</p>

      <h2>Qué datos recogemos</h2>
      <ul>
        <li>Nombre, correo y número de teléfono o WhatsApp.</li>
        <li>Dirección y ubicación de entrega, cuando pides delivery.</li>
        <li>Lo que pides y el historial de tus pedidos.</li>
        <li>Datos de factura (cédula o RUC y nombre o razón social), solo si pides factura. Nunca los pedimos por el chat de WhatsApp: se llenan en un formulario seguro de esta web.</li>
        <li>Los mensajes que nos escribes por WhatsApp, para atender tu pedido.</li>
      </ul>
      <p>No guardamos los datos de tu tarjeta: el pago lo procesa PayPhone en su propia plataforma.</p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Tomar, preparar, entregar y cobrar tu pedido.</li>
        <li>Emitir tu factura.</li>
        <li>Avisarte del estado de tu pedido y responder tus consultas.</li>
        <li>Administrar tus puntos y beneficios, si tienes cuenta.</li>
      </ul>
      <p>No te enviamos publicidad por WhatsApp sin tu permiso.</p>

      <h2>Con quién los compartimos</h2>
      <p>Solo con quienes necesitamos para cumplir tu pedido: PayPhone (pagos), Picker (entrega a domicilio), Meta/WhatsApp (mensajería) y nuestros proveedores de correo y hosting. No vendemos tus datos.</p>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>Mientras tengas pedidos o cuenta con nosotros y por el tiempo que exige la ley tributaria para las facturas.</p>

      <h2>Tus derechos</h2>
      <p>Puedes pedir acceder, corregir o eliminar tus datos, o dejar de recibir mensajes. Escríbenos "no me escriban más" en WhatsApp para dejar de recibir mensajes, o contáctanos al {{ contact }}.</p>
    </article>

    <article v-else>
      <h1>Términos y condiciones</h1>
      <p class="legal__date">Última actualización: {{ updated }}</p>
      <h2>Pedidos</h2>
      <p>Los pedidos se hacen en boloncity.com o por nuestro WhatsApp. Un pedido con tarjeta entra a la cocina cuando se confirma el pago; uno en efectivo, cuando lo confirmas. Los precios incluyen IVA.</p>
      <h2>Pagos</h2>
      <p>Aceptamos tarjeta (a través de PayPhone) y efectivo al recibir o retirar. No aceptamos transferencias por WhatsApp.</p>
      <h2>Entregas</h2>
      <p>El delivery lo realiza Picker y su costo se muestra antes de confirmar. Si no estás cuando llegue el motorizado, el costo del envío puede sumarse a tu próxima compra.</p>
      <h2>Cancelaciones y reembolsos</h2>
      <p>Si necesitas cancelar o tienes un problema con tu pedido, escríbenos al {{ contact }}. Los reembolsos con tarjeta se hacen por PayPhone al mismo medio de pago.</p>
      <h2>Contacto</h2>
      <p>{{ contact }} · <RouterLink to="/privacidad">Política de privacidad</RouterLink></p>
    </article>
  </main>
</template>

<style scoped lang="scss">
.legal { background: #f8f6ec; color: #1d1d1d; line-height: 1.6; margin: 0 auto; max-width: 760px; padding: 6rem 1.25rem 4rem; }
.legal h1 { color: #235931; }
.legal h2 { color: #235931; font-size: 1.15rem; margin-block-start: 2rem; }
.legal__date { color: #555; font-size: .9rem; }
</style>
