<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AdminLayout from '@/components/admin/AdminLayout.vue'
import PageHead from '@/components/admin/catalog-ui/PageHead.vue'
import '@/components/admin/catalog-ui/ui.scss'
import CartsFunnel from '@/components/admin/abandoned-carts/CartsFunnel.vue'
import CartsList from '@/components/admin/abandoned-carts/CartsList.vue'
import CartTrackingService, { type AbandonedCartRow, type CartMetrics } from '@/services/CartTrackingService'

/** Embudo de carritos abandonados: de cuántos se fueron a cuántos volvieron a comprar. */
const metrics = ref<CartMetrics | null>(null)
const carts = ref<AbandonedCartRow[]>([])
const cargando = ref(true)
const error = ref('')
const filtro = ref('')
const enviando = ref('')

async function cargar() {
  cargando.value = true
  error.value = ''
  try {
    const [m, c] = await Promise.all([
      CartTrackingService.metrics(),
      CartTrackingService.list(filtro.value || undefined, 100),
    ])
    metrics.value = m.data
    carts.value = c.data
  } catch {
    error.value = 'No pudimos cargar los carritos.'
  } finally {
    cargando.value = false
  }
}

function elegirFiltro(value: string) {
  filtro.value = value
  void cargar()
}

async function probarMensaje(row: AbandonedCartRow) {
  enviando.value = row.id
  try {
    const { data } = await CartTrackingService.sendTestMessage(row.id)
    if (!data.sent) error.value = `No se pudo enviar: ${data.error || 'error desconocido'}`
    await cargar()
  } catch {
    error.value = 'No se pudo enviar el recordatorio.'
  } finally {
    enviando.value = ''
  }
}

onMounted(cargar)
</script>

<template>
  <AdminLayout>
    <main class="cui-page">
      <PageHead eyebrow="Recuperación" title="Carritos abandonados" description="Clientes que armaron un pedido y no lo terminaron. El recordatorio sale por correo con el link a su carrito." />

      <p v-if="error" class="alert" role="alert"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true" /> {{ error }}</p>

      <CartsFunnel v-if="metrics" :metrics="metrics" />

      <CartsList :carts="carts" :loading="cargando" :filtro="filtro" :enviando="enviando" @filter="elegirFiltro" @remind="probarMensaje" />
    </main>
  </AdminLayout>
</template>

<style scoped lang="scss">
.alert {
  align-items: center;
  background: var(--admin-danger-soft);
  border-radius: 12px;
  color: var(--admin-danger);
  display: flex;
  font-weight: 700;
  gap: 0.5rem;
  margin: 0;
  padding: 0.7rem 0.9rem;
}
</style>
