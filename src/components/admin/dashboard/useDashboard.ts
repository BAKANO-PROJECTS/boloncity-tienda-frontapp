import { computed, onMounted, onUnmounted, ref } from 'vue'
import OrderService, { type OrderDTO } from '@/services/OrderService'
import ProductService, { type ProductDTO } from '@/services/ProductService'
import CategoryService, { type CategoryDTO } from '@/services/CategoryService'
import BranchService, { type BranchDTO } from '@/services/BranchService'
import UserService, { type UserDTO } from '@/services/UserService'
import SalesReportService, { type SalesSummary } from '@/services/SalesReportService'

/** Centavos → "$1.234,56" (formato de Ecuador). */
export const money = (cents: number) => `$${(cents / 100).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** Reparto por estado, en el orden del ciclo del pedido (para la barra apilada). */
const STATUS_ORDER = ['pending', 'paid', 'preparing', 'awaiting_pickup', 'ready', 'delivered', 'cancelled']

/** Datos y cifras del resumen del negocio: carga por rango de fechas y todos los cálculos. */
export function useDashboard() {
  const loading = ref(true)
  const orders = ref<OrderDTO[]>([])
  const products = ref<ProductDTO[]>([])
  const categories = ref<CategoryDTO[]>([])
  const branches = ref<BranchDTO[]>([])
  const users = ref<UserDTO[]>([])
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(new Date())
  const startDate = ref(today)
  const endDate = ref(today)
  const activePreset = ref('today')
  /** Totales de venta del servidor: sin el tope de 200 pedidos y con la regla de las programadas. */
  const summary = ref<SalesSummary | null>(null)

  const rangeStart = () => new Date(`${startDate.value}T00:00:00-05:00`).getTime()
  const rangeEnd = () => new Date(`${endDate.value}T00:00:00-05:00`).getTime() + 86_400_000
  /**
   * Ventas: sin cancelados, y un pedido PROGRAMADO solo cuando ya se entregó (el cajero lo facturó)
   * y en el día para el que se programó. Misma regla que el Excel del servidor.
   */
  const validOrders = computed(() => orders.value.filter((o) => {
    if (o.status === 'cancelled') return false
    if (!o.scheduledFor) return true
    const at = new Date(o.scheduledFor).getTime()
    return o.status === 'delivered' && at >= rangeStart() && at < rangeEnd()
  }))
  const localRevenue = computed(() => validOrders.value.reduce((sum, o) => sum + (o.total || 0), 0))
  const totalRevenue = computed(() => summary.value?.totals.total ?? localRevenue.value)
  const averageTicket = computed(() =>
    summary.value ? summary.value.totals.averageTicket : validOrders.value.length ? localRevenue.value / validOrders.value.length : 0,
  )
  const scheduledPending = computed(() => summary.value?.scheduledPending ?? 0)
  const deliveredOrders = computed(() => orders.value.filter((o) => o.status === 'delivered').length)
  const cancelledOrders = computed(() => orders.value.filter((o) => o.status === 'cancelled').length)
  /** Lo que el equipo todavía tiene que mover: sin entregar ni cancelar. */
  const inProgress = computed(() => orders.value.filter((o) => ['paid', 'preparing', 'awaiting_pickup', 'ready'].includes(o.status)).length)
  const unpaidCards = computed(() => orders.value.filter((o) => o.status === 'pending' && o.paymentMethod === 'card').length)
  const whatsappShare = computed(() => {
    const total = orders.value.length
    if (!total) return 0
    return Math.round((orders.value.filter((o) => o.source === 'whatsapp').length / total) * 100)
  })

  const deliveryCharged = computed(() => validOrders.value.reduce((sum, o) => sum + (o.deliveryCost || 0), 0))
  // Solo los pedidos en los que Picker nos dijo cuánto nos cobra. El resto no entra ni arriba ni
  // abajo: mezclarlos daba una "diferencia" igual al total cobrado, como si el motorizado fuera gratis.
  const ordersConCostoPicker = computed(() => validOrders.value.filter((o) => (o.picker?.deliveryFee || 0) > 0))
  const pickerDeliveryCost = computed(() => ordersConCostoPicker.value.reduce((sum, o) => sum + Math.round((o.picker?.deliveryFee || 0) * 100), 0))
  const deliveryChargedConPicker = computed(() => ordersConCostoPicker.value.reduce((sum, o) => sum + (o.deliveryCost || 0), 0))
  const deliveryDifference = computed(() => deliveryChargedConPicker.value - pickerDeliveryCost.value)
  const haySaldoDelivery = computed(() => ordersConCostoPicker.value.length > 0)
  const pointsGranted = computed(() => orders.value.reduce((sum, o) => sum + (o.pointsEarned || 0), 0))

  const activeProducts = computed(() => products.value.filter((p) => p.isAvailable).length)
  const activeBranches = computed(() => branches.value.filter((b) => b.isActive).length)

  const recentOrders = computed(() =>
    [...orders.value]
      .sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime())
      .slice(0, 8),
  )

  const statusBreakdown = computed(() => {
    const total = orders.value.length || 1
    return STATUS_ORDER.map((status) => {
      const count = orders.value.filter((o) => o.status === status).length
      return { status, count, percent: (count / total) * 100 }
    }).filter((item) => item.count > 0)
  })

  const rangeLabel = computed(() => {
    const fmt = (value: string) => new Date(`${value}T12:00:00-05:00`).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', timeZone: 'America/Guayaquil' })
    if (startDate.value === endDate.value) return startDate.value === today ? 'Hoy' : fmt(startDate.value)
    return `${fmt(startDate.value)} – ${fmt(endDate.value)}`
  })

  async function load() {
    loading.value = true
    const [ordersRes, summaryRes] = await Promise.allSettled([
      OrderService.getAll({ from: startDate.value, to: endDate.value, limit: 200 }),
      SalesReportService.getSummary(startDate.value, endDate.value),
    ])
    try {
      orders.value = ordersRes.status === 'fulfilled' ? ordersRes.value.data : []
      summary.value = summaryRes.status === 'fulfilled' ? summaryRes.value.data : null
    } finally {
      loading.value = false
    }

    const results = await Promise.allSettled([
      ProductService.getAll(),
      CategoryService.getAll(),
      BranchService.getAll(),
      UserService.getAll(),
    ])
    const [productsRes, categoriesRes, branchesRes, usersRes] = results
    if (productsRes.status === 'fulfilled') products.value = productsRes.value.data
    if (categoriesRes.status === 'fulfilled') categories.value = categoriesRes.value.data
    if (branchesRes.status === 'fulfilled') branches.value = branchesRes.value.data
    if (usersRes.status === 'fulfilled') users.value = usersRes.value.data
  }

  onMounted(() => {
    void load()
    window.addEventListener('admin:branch-change', load)
  })

  onUnmounted(() => window.removeEventListener('admin:branch-change', load))

  function applyDateRange() {
    if (startDate.value > endDate.value) [startDate.value, endDate.value] = [endDate.value, startDate.value]
    void load()
  }

  return {
    loading, orders, products, categories, users, startDate, endDate, activePreset, rangeLabel, applyDateRange,
    validOrders, scheduledPending,
    totalRevenue, averageTicket, deliveredOrders, cancelledOrders, inProgress, unpaidCards, whatsappShare,
    deliveryCharged, pickerDeliveryCost, deliveryDifference, haySaldoDelivery, pointsGranted,
    activeProducts, activeBranches, recentOrders, statusBreakdown,
  }
}
