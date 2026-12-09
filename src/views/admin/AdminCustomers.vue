<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AdminLayout from '@/components/admin/AdminLayout.vue'
import PageHead from '@/components/admin/catalog-ui/PageHead.vue'
import '@/components/admin/catalog-ui/ui.scss'
import CustomersList from '@/components/admin/customers/CustomersList.vue'
import CustomerDrawer from '@/components/admin/customers/CustomerDrawer.vue'
import UserService, { type CustomerDTO, type CustomerPointsDTO } from '@/services/UserService'
import OrderService, { type OrderDTO } from '@/services/OrderService'
import { useToast } from '@/composables/useToast'

const { error } = useToast()
const customers = ref<CustomerDTO[]>([])
const summary = ref<{ count: number; totalPoints: number }>({ count: 0, totalPoints: 0 })
const loading = ref(true)
const search = ref('')
let searchTimer: ReturnType<typeof setTimeout> | null = null

const selected = ref<CustomerDTO | null>(null)
const detail = ref<CustomerPointsDTO | null>(null)
const detailLoading = ref(false)
const orders = ref<OrderDTO[]>([])
const ordersLoading = ref(false)

const facts = computed(() => [
  { label: 'con cuenta', value: summary.value.count.toLocaleString('es-EC') },
  { label: 'puntos acumulados', value: summary.value.totalPoints.toLocaleString('es-EC') },
])

async function load() {
  loading.value = true
  try {
    const res = await UserService.getCustomers(search.value.trim())
    customers.value = res.data.customers
    summary.value = res.data.summary
  } catch {
    error('No se pudieron cargar los clientes')
  } finally {
    loading.value = false
  }
}

function onSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(load, 350)
}

async function openDetail(customer: CustomerDTO) {
  selected.value = customer
  detail.value = null
  orders.value = []
  detailLoading.value = true
  ordersLoading.value = true
  // Puntos y pedidos se piden a la vez: el panel se va llenando con lo que llegue primero.
  UserService.getCustomerPoints(customer._id)
    .then((res) => { detail.value = res.data })
    .catch(() => error('No se pudo cargar el historial de puntos'))
    .finally(() => { detailLoading.value = false })
  OrderService.getByEmail(customer.email)
    .then((res) => { orders.value = res.data })
    .catch(() => { orders.value = [] }) // 404 = el cliente todavía no tiene pedidos
    .finally(() => { ordersLoading.value = false })
}

function closeDetail() {
  selected.value = null
}

onMounted(() => { void load() })
</script>

<template>
  <AdminLayout>
    <main class="cui-page">
      <PageHead eyebrow="Clientes" title="Quién compra" description="Clientes con cuenta en la tienda. Toca uno para ver sus pedidos y sus puntos." :facts="facts" />

      <label class="cui-search">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
        <input v-model="search" type="search" aria-label="Buscar cliente" placeholder="Buscar por nombre, correo o teléfono" autocomplete="off" @input="onSearch" />
      </label>

      <CustomersList :loading="loading" :customers="customers" :searching="Boolean(search)" :selected-id="selected?._id" @open="openDetail" />
    </main>

    <CustomerDrawer
      :customer="selected"
      :detail="detail"
      :detail-loading="detailLoading"
      :orders="orders"
      :orders-loading="ordersLoading"
      @close="closeDetail"
    />
  </AdminLayout>
</template>
