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
  const recentOrders = ref<OrderDTO[]>([])
  const recentError = ref(false)
  const products = ref<ProductDTO[]>([])
  const categories = ref<CategoryDTO[]>([])
  const branches = ref<BranchDTO[]>([])
  const users = ref<UserDTO[]>([])
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(new Date())
  const startDate = ref(today)
  const endDate = ref(today)
  const activePreset = ref('today')
  // Mientras se editan las fechas, cabecera y Excel indican el rango de las cifras visibles.
  const applied = ref({ from: today, to: today })
  const summary = ref<SalesSummary | null>(null)
  const reportError = ref('')
  let request = 0
  let dateTimer: number | undefined
  const statusBreakdown = computed(() => {
    const metrics = summary.value?.dashboard
    if (!metrics?.orderCount) return []
    return STATUS_ORDER.map((status) => {
      const count = metrics.statusCounts[status] || 0
      return { status, count, percent: (count / metrics.orderCount) * 100 }
    }).filter((item) => item.count > 0)
  })
  const inProgress = computed(() => ['paid', 'preparing', 'awaiting_pickup', 'ready']
    .reduce((sum, status) => sum + (summary.value?.dashboard.statusCounts[status] || 0), 0))
  const whatsappShare = computed(() => {
    const metrics = summary.value?.dashboard
    return metrics?.orderCount ? Math.round(metrics.whatsappCount / metrics.orderCount * 100) : 0
  })
  const activeProducts = computed(() => products.value.filter((p) => p.isAvailable).length)
  const activeBranches = computed(() => branches.value.filter((b) => b.isActive).length)

  const rangeLabel = computed(() => {
    const fmt = (value: string) => new Date(`${value}T12:00:00-05:00`).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', timeZone: 'America/Guayaquil' })
    const { from, to } = applied.value
    if (from === to) return from === today ? 'Hoy' : fmt(from)
    return `${fmt(from)} – ${fmt(to)}`
  })

  async function load() {
    const id = ++request
    const { from, to } = applied.value
    loading.value = true
    reportError.value = ''
    summary.value = null
    // La lista solo alimenta «Últimos pedidos». Nunca sumar una página como si fuera el mes.
    const [ordersRes, summaryRes] = await Promise.allSettled([
      OrderService.getAll({ from, to, limit: 8 }),
      SalesReportService.getSummary(from, to),
    ])
    if (id !== request) return
    recentError.value = ordersRes.status === 'rejected'
    recentOrders.value = ordersRes.status === 'fulfilled' ? ordersRes.value.data : []
    const data = summaryRes.status === 'fulfilled' ? summaryRes.value.data : null
    if (data?.dashboard && data.from === from && data.to === to) {
      summary.value = data
    } else {
      reportError.value = summaryRes.status === 'rejected' && summaryRes.reason?.status === 400
        ? summaryRes.reason.message
        : 'No se pudo cargar el reporte completo. Vuelve a intentarlo.'
    }
    loading.value = false

    const results = await Promise.allSettled([
      ProductService.getAll(),
      CategoryService.getAll(),
      BranchService.getAll(),
      UserService.getAll(),
    ])
    if (id !== request) return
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

  onUnmounted(() => {
    window.clearTimeout(dateTimer)
    request++
    window.removeEventListener('admin:branch-change', load)
  })

  function editDate(field: 'from' | 'to', value: string) {
    if (field === 'from') startDate.value = value
    else endDate.value = value
    activePreset.value = ''
    window.clearTimeout(dateTimer)
    // Al editar ambos campos no mover el valor de un selector al otro.
    dateTimer = window.setTimeout(() => applyDateRange(false), 350)
  }

  function applyDateRange(normalizeInputs = true) {
    window.clearTimeout(dateTimer)
    let from = startDate.value
    let to = endDate.value
    if (from > to) [from, to] = [to, from]
    if (normalizeInputs) [startDate.value, endDate.value] = [from, to]
    applied.value = { from, to }
    void load()
  }

  return {
    loading, products, categories, users, startDate, endDate, applied, activePreset, rangeLabel, editDate, applyDateRange,
    summary, reportError, recentError, retry: load, inProgress, whatsappShare,
    activeProducts, activeBranches, recentOrders, statusBreakdown,
  }
}
