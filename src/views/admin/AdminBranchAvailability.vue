<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AdminLayout from '@/components/admin/AdminLayout.vue'
import PageHead from '@/components/admin/catalog-ui/PageHead.vue'
import '@/components/admin/catalog-ui/ui.scss'
import AvailabilityRow from '@/components/admin/availability/AvailabilityRow.vue'
import ProductService, { type BranchAvailabilityItem } from '@/services/ProductService'
import BranchService, { type BranchDTO } from '@/services/BranchService'
import { useUserStore } from '@/stores/user'
import { useToast } from '@/composables/useToast'
import { displayProductName } from '@/utils/productName'

const { success, error } = useToast()
const userStore = useUserStore()
// El admin general elige la sucursal; el vendedor opera SIEMPRE la suya (no ve el selector).
const isAdmin = computed(() => userStore.allBranches || userStore.accountType === 'admin')
const branches = ref<BranchDTO[]>([])
const selectedBranch = ref('')

const products = ref<BranchAvailabilityItem[]>([])
const summary = ref({ total: 0, available: 0, unavailable: 0 })
const loading = ref(true)
const search = ref('')
const savingId = ref('')
let searchTimer: ReturnType<typeof setTimeout> | null = null

// Fotos rotas: se cae al ícono en vez del recuadro de imagen rota.
const broken = ref(new Set<string>())
function markBroken(id: string) { broken.value = new Set(broken.value).add(id) }
// Filtro rápido en pantalla: qué está prendido y qué está apagado hoy.
const view = ref<'all' | 'on' | 'off'>('all')
const filtered = computed(() =>
  view.value === 'all' ? products.value : products.value.filter((item) => (view.value === 'on' ? item.available : !item.available)))

async function load() {
  // El admin general debe elegir sucursal primero.
  if (isAdmin.value && !selectedBranch.value) { products.value = []; loading.value = false; return }
  loading.value = true
  try {
    const res = await ProductService.getBranchAvailability({
      search: search.value.trim(),
      ...(isAdmin.value ? { branchId: selectedBranch.value } : {}),
    })
    products.value = res.data.products
    summary.value = res.data.summary
  } catch {
    error('No se pudo cargar la disponibilidad')
  } finally {
    loading.value = false
  }
}

function onBranchChange() {
  products.value = []
  summary.value = { total: 0, available: 0, unavailable: 0 }
  load()
}

function onSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(load, 300)
}

async function toggle(item: BranchAvailabilityItem) {
  if (item.globallyOff || savingId.value) return
  const next = !item.available
  savingId.value = item._id
  try {
    await ProductService.toggleBranchAvailability(item._id, next, isAdmin.value ? selectedBranch.value : undefined)
    item.available = next
    summary.value.available += next ? 1 : -1
    summary.value.unavailable += next ? -1 : 1
    success(next ? `${displayProductName(item.name)}: disponible` : `${displayProductName(item.name)}: apagado en la sucursal`)
  } catch {
    error('No se pudo actualizar el producto')
  } finally {
    savingId.value = ''
  }
}

onMounted(async () => {
  if (isAdmin.value) {
    try {
      branches.value = (await BranchService.getAll()).data.filter((b) => b.isActive !== false)
    } catch { /* deja el selector vacío */ }
  }
  await load()
})
</script>

<template>
  <!-- Envoltorio: así el reset del SCSS con scope de esta vista no le quita el padding a AdminLayout. -->
  <div class="cui-root">
    <AdminLayout>
      <main class="cui-page avail">
        <PageHead :eyebrow="isAdmin ? 'Por sucursal' : 'Tu local, hoy'" title="Disponibilidad" description="Apaga lo que se acabó y préndelo cuando vuelva. No crea ni borra productos." />

        <label v-if="isAdmin" class="avail__branch">
          <i class="fa-solid fa-store" aria-hidden="true" />
          <span class="sr-only">Sucursal</span>
          <select v-model="selectedBranch" @change="onBranchChange">
            <option value="">Elige una sucursal</option>
            <option v-for="b in branches" :key="b._id" :value="b._id">{{ b.name }}</option>
          </select>
          <i class="fa-solid fa-chevron-down avail__branch-chev" aria-hidden="true" />
        </label>

        <div v-if="isAdmin && !selectedBranch" class="cui-empty cui-panel avail__pick">
          <i class="fa-solid fa-store" aria-hidden="true" />
          <strong>Elige una sucursal</strong>
          <p>Vas a ver sus productos y podrás prenderlos o apagarlos.</p>
        </div>

        <template v-if="!isAdmin || selectedBranch">
          <div class="avail__controls">
            <div class="cui-segments avail__filter" role="group" aria-label="Mostrar">
              <button type="button" :class="{ 'is-active': view === 'all' }" :aria-pressed="view === 'all'" @click="view = 'all'">Todos <b>{{ summary.total }}</b></button>
              <button type="button" class="is-on" :class="{ 'is-active': view === 'on' }" :aria-pressed="view === 'on'" @click="view = 'on'">Disponibles <b>{{ summary.available }}</b></button>
              <button type="button" class="is-off" :class="{ 'is-active': view === 'off' }" :aria-pressed="view === 'off'" @click="view = 'off'">Apagados <b>{{ summary.unavailable }}</b></button>
            </div>
            <label class="cui-search avail__search">
              <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
              <span class="sr-only">Buscar producto</span>
              <input v-model="search" type="search" placeholder="Buscar producto…" @input="onSearch" />
            </label>
          </div>

          <section class="avail__list cui-panel" aria-live="polite">
            <div v-if="loading" class="cui-empty"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true" /><p>Cargando productos…</p></div>
            <div v-else-if="!filtered.length" class="cui-empty">
              <i class="fa-solid fa-box-open" aria-hidden="true" />
              <strong>{{ view === 'off' ? 'Nada apagado' : 'Sin productos' }}</strong>
              <p>{{ view === 'off' ? 'Todo lo del menú está disponible en este local.' : 'Prueba con otra búsqueda.' }}</p>
            </div>
            <template v-else>
              <AvailabilityRow
                v-for="item in filtered"
                :key="item._id"
                :item="item"
                :saving="savingId === item._id"
                :broken="broken.has(item._id)"
                @toggle="toggle(item)"
                @broken="markBroken(item._id)"
              />
            </template>
          </section>
        </template>
      </main>
    </AdminLayout>
  </div>
</template>

<style scoped lang="scss">
.avail__branch {
  align-items: center;
  background: var(--admin-input-bg);
  border: 1px solid var(--admin-line-strong);
  border-radius: 14px;
  display: flex;
  gap: 0.6rem;
  padding: 0 0.9rem;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;

  > i:first-child { color: var(--admin-accent); }

  select {
    appearance: none;
    background: transparent;
    border: 0;
    color: var(--admin-text);
    cursor: pointer;
    flex: 1 1 auto;
    font-size: 0.95rem;
    font-weight: 700;
    min-height: 50px;
    min-width: 0;
    outline: none;
    padding: 0;
  }

  &:focus-within { border-color: var(--admin-accent); box-shadow: 0 0 0 3px var(--admin-accent-soft); }
}

.avail__branch-chev { color: var(--admin-muted); font-size: 0.75rem; pointer-events: none; }

.avail__pick { border-style: dashed; box-shadow: none; }

.avail__controls { display: flex; flex-direction: column; gap: 0.6rem; }

.avail__filter button {
  min-height: 44px;

  b { font-variant-numeric: tabular-nums; }
  &.is-on b { color: var(--admin-success); }
  &.is-off b { color: var(--admin-danger); }
}

.avail__list { display: flex; flex-direction: column; overflow: hidden; }

.sr-only { clip: rect(0 0 0 0); height: 1px; margin: -1px; overflow: hidden; position: absolute; width: 1px; }

@media (min-width: 641px) {
  .avail__branch { max-width: 420px; }
  .avail__controls { flex-flow: row wrap; }
  .avail__filter { flex: 0 0 auto; }
  .avail__filter button { flex: 0 0 auto; padding-inline: 0.85rem; }
  .avail__search { flex: 1 1 240px; }
}

@media (prefers-reduced-motion: reduce) {
  .avail__branch { transition: none; }
}
</style>
