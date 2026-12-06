<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import AdminLayout from '@/components/admin/AdminLayout.vue'
import AdminDateRangeFilter from '@/components/admin/AdminDateRangeFilter.vue'
import PageHead from '@/components/admin/catalog-ui/PageHead.vue'
import SurveyService from '@/services/SurveyService'
import type { EncuestaDetalle, EncuestaFila, FiltrosEncuestas, ResumenEncuestas } from '@/types/survey'

/** Resultados de la encuesta de satisfacción que llega en el correo de la factura electrónica. */
const LIMITE = 20

function fechaEcuador(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
  const v = (type: string) => parts.find((p) => p.type === type)?.value || ''
  return `${v('year')}-${v('month')}-${v('day')}`
}

const hoy = fechaEcuador(new Date())
const startDate = ref(hoy.slice(0, 8) + '01')
const endDate = ref(hoy)
const preset = ref('month')
const chip = ref<'todas' | 'notasBajas' | 'primeraVez'>('todas')
const busqueda = ref('')

const items = ref<EncuestaFila[]>([])
const resumen = ref<ResumenEncuestas | null>(null)
const total = ref(0)
const pagina = ref(1)
const cargando = ref(true)
const descargando = ref(false)
const error = ref('')

const seleccionada = ref<EncuestaDetalle | null>(null)
const cargandoDetalle = ref(false)

const chips = [
  { value: 'todas', label: 'Todas' },
  { value: 'notasBajas', label: 'Notas ≤ 3' },
  { value: 'primeraVez', label: 'Primera vez' },
] as const

const filtros = computed<FiltrosEncuestas>(() => ({
  desde: startDate.value,
  hasta: endDate.value,
  soloNotasBajas: chip.value === 'notasBajas',
  soloPrimeraVez: chip.value === 'primeraVez',
  q: busqueda.value,
}))

const promedio = (valor: number | null | undefined) => (valor === null || valor === undefined ? '—' : `${valor.toFixed(1)} ★`)

const facts = computed(() => {
  const r = resumen.value
  if (!r) return []
  return [
    { label: r.total === 1 ? 'encuesta' : 'encuestas', value: r.total },
    { label: 'experiencia', value: promedio(r.promedioExperiencia) },
    { label: 'atención', value: promedio(r.promedioAtencion) },
    { label: 'calidad', value: promedio(r.promedioCalidad) },
    { label: 'celulares sin sincronizar', value: r.celularesPendientes, tone: r.celularesPendientes > 0 ? ('warn' as const) : ('good' as const) },
  ]
})

const hayMas = computed(() => items.value.length < total.value)

const dinero = (valor: number) => `$${valor.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-EC', { timeZone: 'America/Guayaquil', dateStyle: 'medium', timeStyle: 'short' })
const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-EC', { timeZone: 'UTC', dateStyle: 'medium' })
const sucursalDe = (fila: EncuestaFila) => fila.sucursal?.name || `Sin sucursal enlazada (bodega ${fila.factura.idBodega})`
const notaBaja = (nota: number) => nota <= 3

async function cargar(reiniciar = true) {
  if (startDate.value > endDate.value) [startDate.value, endDate.value] = [endDate.value, startDate.value]
  if (reiniciar) pagina.value = 1
  cargando.value = true
  error.value = ''
  try {
    const { data } = await SurveyService.listar(filtros.value, pagina.value, LIMITE)
    items.value = reiniciar ? data.items : [...items.value, ...data.items]
    total.value = data.total
    resumen.value = data.summary
  } catch {
    error.value = 'No pudimos cargar las encuestas. Revisa tu conexión y vuelve a intentarlo.'
  } finally {
    cargando.value = false
  }
}

function verMas() {
  pagina.value += 1
  void cargar(false)
}

function elegirChip(valor: typeof chip.value) {
  chip.value = valor
  void cargar()
}

let temporizadorBusqueda: ReturnType<typeof setTimeout> | null = null
function buscar() {
  if (temporizadorBusqueda) clearTimeout(temporizadorBusqueda)
  temporizadorBusqueda = setTimeout(() => void cargar(), 350)
}

async function abrir(fila: EncuestaFila) {
  cargandoDetalle.value = true
  try {
    seleccionada.value = (await SurveyService.detalle(fila._id)).data
  } catch {
    error.value = 'No pudimos abrir esa encuesta. Vuelve a intentarlo.'
  } finally {
    cargandoDetalle.value = false
  }
}

function cerrar() {
  seleccionada.value = null
}

function cerrarConEscape(evento: KeyboardEvent) {
  if (evento.key === 'Escape') cerrar()
}

async function descargar() {
  descargando.value = true
  error.value = ''
  try {
    const { data } = await SurveyService.descargarCsv(filtros.value)
    const url = URL.createObjectURL(data)
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = `encuestas_${startDate.value}_a_${endDate.value}.csv`
    document.body.appendChild(enlace)
    enlace.click()
    enlace.remove()
    URL.revokeObjectURL(url)
  } catch {
    error.value = 'No pudimos descargar los datos. Vuelve a intentarlo en unos minutos.'
  } finally {
    descargando.value = false
  }
}

const recargar = () => void cargar()
onMounted(() => {
  void cargar()
  window.addEventListener('admin:branch-change', recargar)
  window.addEventListener('keydown', cerrarConEscape)
})
onUnmounted(() => {
  window.removeEventListener('admin:branch-change', recargar)
  window.removeEventListener('keydown', cerrarConEscape)
})
</script>

<template>
  <AdminLayout>
    <section class="surveys">
      <PageHead
        eyebrow="Clientes"
        title="Resultados de encuestas"
        description="Lo que opinan los clientes de cada compra, desde el link del correo de su factura electrónica."
        :facts="facts"
      >
        <template #actions>
          <button type="button" class="surveys__download" :disabled="descargando" @click="descargar">
            <i :class="descargando ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-file-arrow-down'" aria-hidden="true" />
            {{ descargando ? 'Preparando…' : 'Descargar datos' }}
          </button>
        </template>
      </PageHead>

      <AdminDateRangeFilter
        v-model:start-date="startDate"
        v-model:end-date="endDate"
        :loading="cargando"
        :active-preset="preset"
        eyebrow="Período de respuesta"
        title="Encuestas"
        @preset="preset = $event"
        @apply="cargar()"
      />

      <p v-if="error" class="surveys__error" role="alert"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true" /> {{ error }}</p>

      <section class="list">
        <div class="list__bar">
          <div class="list__filters" role="group" aria-label="Filtrar encuestas">
            <button v-for="c in chips" :key="c.value" type="button" :class="{ active: chip === c.value }" :aria-pressed="chip === c.value" @click="elegirChip(c.value)">{{ c.label }}</button>
          </div>
          <label class="list__search">
            <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <input v-model="busqueda" type="search" placeholder="Cliente, cédula o factura" aria-label="Buscar encuestas" @input="buscar" />
          </label>
        </div>

        <div v-if="cargando && !items.length" class="list__skeleton" aria-hidden="true"><span v-for="n in 4" :key="n" /></div>
        <p v-else-if="!items.length" class="list__empty"><i class="fa-solid fa-star-half-stroke" aria-hidden="true" /> No hay encuestas con esos filtros en este período.</p>
        <ul v-else>
          <li v-for="fila in items" :key="fila._id">
            <button type="button" class="survey-row" @click="abrir(fila)">
              <span class="survey-row__who">
                <strong>{{ fila.nombreCliente || 'Cliente' }}</strong>
                <small>{{ sucursalDe(fila) }} · Factura {{ fila.factura.numeroCompleto }}</small>
                <small>{{ fechaHora(fila.createdAt) }}</small>
              </span>
              <span class="survey-row__notes">
                <span :class="{ low: notaBaja(fila.experienciaGeneral) }" title="Experiencia general"><i class="fa-solid fa-face-smile" aria-hidden="true" /> {{ fila.experienciaGeneral }}</span>
                <span :class="{ low: notaBaja(fila.atencion) }" title="Atención"><i class="fa-solid fa-bell-concierge" aria-hidden="true" /> {{ fila.atencion }}</span>
                <span :class="{ low: notaBaja(fila.promedioCalidad) }" title="Calidad promedio de los productos"><i class="fa-solid fa-utensils" aria-hidden="true" /> {{ fila.promedioCalidad.toFixed(1) }}</span>
              </span>
              <span class="survey-row__icons">
                <i v-if="fila.tieneComentario" class="fa-solid fa-comment" title="Tiene comentario" aria-label="Tiene comentario" />
                <i v-if="fila.cantidadFotos" class="fa-solid fa-camera" :title="`${fila.cantidadFotos} foto(s)`" :aria-label="`${fila.cantidadFotos} foto(s)`" />
                <span v-if="fila.primeraVez" class="badge">Primera vez</span>
              </span>
            </button>
          </li>
        </ul>
        <button v-if="hayMas" type="button" class="list__more" :disabled="cargando" @click="verMas">
          <i :class="cargando ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-chevron-down'" aria-hidden="true" /> Ver más ({{ items.length }} de {{ total }})
        </button>
      </section>

      <p v-if="cargandoDetalle" class="surveys__opening" aria-live="polite"><i class="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Abriendo encuesta…</p>

      <Transition name="drawer">
        <div v-if="seleccionada" class="drawer" role="dialog" aria-modal="true" :aria-label="`Encuesta de ${seleccionada.nombreCliente}`" @click.self="cerrar">
          <aside class="drawer__panel">
            <header class="drawer__head">
              <div>
                <h2>{{ seleccionada.nombreCliente || 'Cliente' }}</h2>
                <p>{{ seleccionada.identificacion }} · {{ sucursalDe(seleccionada) }}</p>
                <p>Factura {{ seleccionada.factura.numeroCompleto }} del {{ fecha(seleccionada.factura.fecha) }} · respondió el {{ fechaHora(seleccionada.createdAt) }}</p>
              </div>
              <button type="button" class="drawer__close" aria-label="Cerrar" @click="cerrar"><i class="fa-solid fa-xmark" /></button>
            </header>

            <div class="drawer__summary">
              <div><span>Experiencia</span><strong :class="{ low: notaBaja(seleccionada.experienciaGeneral) }">{{ seleccionada.experienciaGeneral }} ★</strong></div>
              <div><span>Atención</span><strong :class="{ low: notaBaja(seleccionada.atencion) }">{{ seleccionada.atencion }} ★</strong></div>
              <div><span>Calidad</span><strong :class="{ low: notaBaja(seleccionada.promedioCalidad) }">{{ seleccionada.promedioCalidad.toFixed(1) }} ★</strong></div>
            </div>

            <section class="drawer__section">
              <h3>Productos</h3>
              <ul class="drawer__products">
                <li v-for="(p, i) in seleccionada.productos" :key="i">
                  <span>
                    <strong>{{ p.descripcion }}</strong>
                    <small>×{{ p.cantidad }} · {{ dinero(p.cantidad ? p.total / p.cantidad : 0) }} c/u con IVA</small>
                  </span>
                  <b :class="{ low: notaBaja(p.calidad) }">{{ p.calidad }} ★</b>
                </li>
              </ul>
            </section>

            <section class="drawer__section">
              <h3>Comentario</h3>
              <p v-if="seleccionada.comentario" class="drawer__comment">{{ seleccionada.comentario }}</p>
              <p v-else class="drawer__muted">Sin comentario.</p>
            </section>

            <section v-if="seleccionada.fotos.length" class="drawer__section">
              <h3>Fotos</h3>
              <div class="drawer__photos">
                <a v-for="(f, i) in seleccionada.fotos" :key="f.url" :href="f.url" target="_blank" rel="noopener">
                  <img :src="f.url" :alt="`Foto ${i + 1} de la encuesta`" />
                </a>
              </div>
            </section>

            <section v-if="seleccionada.respondente" class="drawer__section">
              <h3>Primera vez</h3>
              <p>
                Nos conoció por <b>{{ seleccionada.respondente.comoNosConocio.etiqueta }}</b>
                <template v-if="seleccionada.respondente.comoNosConocio.otro">: «{{ seleccionada.respondente.comoNosConocio.otro }}»</template>
              </p>
            </section>
          </aside>
        </div>
      </Transition>
    </section>
  </AdminLayout>
</template>

<style scoped lang="scss">
.surveys { color: var(--admin-text); display: flex; flex-direction: column; gap: 0.9rem; margin: 0 auto; max-width: 1080px; width: 100%; }

.surveys__download {
  align-items: center;
  background: var(--admin-accent);
  border-radius: 12px;
  color: var(--admin-on-accent);
  display: inline-flex;
  font-size: 0.82rem;
  font-weight: 800;
  gap: 0.45rem;
  justify-content: center;
  min-height: 42px;
  padding: 0.45rem 1rem;

  &:disabled { cursor: wait; opacity: 0.65; }
}

.surveys__error {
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

.surveys__opening { color: var(--admin-muted); font-size: 0.8rem; margin: 0; }

.list {
  background: var(--admin-surface);
  border: 1px solid var(--admin-line);
  border-radius: var(--admin-radius, 18px);
  box-shadow: var(--admin-shadow);
  display: flex;
  flex-direction: column;
  overflow: hidden;

  ul { display: flex; flex-direction: column; list-style: none; margin: 0; padding: 0; }
  li { border-top: 1px solid var(--admin-line); }
  li:first-child { border-top: 0; }
}

.list__bar { align-items: center; border-bottom: 1px solid var(--admin-line); display: flex; flex-wrap: wrap; gap: 0.5rem; justify-content: space-between; padding: 0.65rem; }

.list__filters {
  display: flex;
  gap: 0.35rem;
  overflow-x: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar { display: none; }

  button {
    background: var(--admin-hover);
    border-radius: 999px;
    color: var(--admin-text);
    flex: 0 0 auto;
    font-size: 0.76rem;
    font-weight: 800;
    min-height: 34px;
    padding: 0.3rem 0.8rem;

    &.active { background: var(--admin-accent); color: var(--admin-on-accent); }
    &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: 2px; }
  }
}

.list__search {
  align-items: center;
  background: var(--admin-hover);
  border: 1px solid var(--admin-line);
  border-radius: 10px;
  display: flex;
  flex: 1 1 220px;
  gap: 0.4rem;
  max-width: 320px;
  min-height: 36px;
  padding: 0 0.6rem;

  i { color: var(--admin-accent); font-size: 0.75rem; }
  input { background: transparent; border: 0; color: var(--admin-text); flex: 1 1 0; font-size: 0.8rem; min-width: 0; outline: 0; }
}

.list__empty { align-items: center; color: var(--admin-muted); display: flex; flex-direction: column; gap: 0.5rem; margin: 0; padding: 2.5rem 1rem; text-align: center; i { color: var(--admin-subtle); font-size: 1.4rem; } }
.list__skeleton { display: flex; flex-direction: column; gap: 0.5rem; padding: 0.75rem; span { animation: pulse 1.2s ease-in-out infinite; background: var(--admin-hover); border-radius: 12px; height: 64px; } }
@keyframes pulse { 50% { opacity: 0.45; } }

.list__more { background: transparent; border-top: 1px solid var(--admin-line); color: var(--admin-accent); font-size: 0.8rem; font-weight: 800; min-height: 44px; }

.survey-row {
  align-items: center;
  background: transparent;
  color: var(--admin-text);
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  padding: 0.8rem 1rem;
  text-align: left;
  width: 100%;

  &:hover { background: var(--admin-hover); }
  &:focus-visible { outline: 2px solid var(--admin-accent); outline-offset: -2px; }
  small { color: var(--admin-muted); font-size: 0.74rem; }
}

.survey-row__who { display: flex; flex: 1 1 260px; flex-direction: column; min-width: 0; strong { font-size: 0.9rem; } small { overflow-wrap: anywhere; } }

.survey-row__notes {
  display: flex;
  gap: 0.4rem;

  > span {
    background: var(--admin-success-soft);
    border-radius: 999px;
    color: var(--admin-success);
    font-size: 0.78rem;
    font-variant-numeric: tabular-nums;
    font-weight: 800;
    padding: 0.2rem 0.55rem;

    &.low { background: var(--admin-danger-soft); color: var(--admin-danger); }
  }
}

.survey-row__icons { align-items: center; color: var(--admin-muted); display: flex; gap: 0.5rem; min-width: 90px; }

.badge { background: var(--admin-info-soft); border-radius: 999px; color: var(--admin-info); font-size: 0.7rem; font-weight: 800; padding: 0.2rem 0.55rem; }

.low { color: var(--admin-danger) !important; }

.drawer {
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(2px);
  display: flex;
  inset: 0;
  justify-content: flex-end;
  position: fixed;
  z-index: 3000;
}

.drawer__panel {
  background: var(--admin-bg);
  box-shadow: var(--admin-shadow-lg);
  color: var(--admin-text);
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  height: 100%;
  overflow-y: auto;
  padding: 1.1rem;
  width: min(100%, 460px);
}

.drawer__head {
  align-items: flex-start;
  display: flex;
  gap: 0.75rem;

  > div { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; }
  h2 { font-size: 1.15rem; font-weight: 800; letter-spacing: -0.02em; margin: 0; }
  p { color: var(--admin-muted); font-size: 0.8rem; margin: 0.15rem 0 0; overflow-wrap: anywhere; }
}

.drawer__close { align-items: center; background: var(--admin-hover); border-radius: 12px; color: var(--admin-text); display: flex; flex: 0 0 38px; height: 38px; justify-content: center; }

.drawer__summary {
  display: flex;
  gap: 0.5rem;

  > div { background: var(--admin-surface); border: 1px solid var(--admin-line); border-radius: 14px; display: flex; flex: 1 1 0; flex-direction: column; gap: 0.15rem; min-width: 0; padding: 0.65rem 0.75rem; }
  span { color: var(--admin-muted); font-size: 0.7rem; font-weight: 700; }
  strong { font-size: 1rem; font-variant-numeric: tabular-nums; font-weight: 800; }
}

.drawer__section {
  background: var(--admin-surface);
  border: 1px solid var(--admin-line);
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.8rem 0.9rem;

  h3 { color: var(--admin-muted); font-size: 0.72rem; font-weight: 800; letter-spacing: 0.1em; margin: 0; text-transform: uppercase; }
  p { font-size: 0.86rem; line-height: 1.5; margin: 0; }
}

.drawer__products {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;

  li { align-items: center; display: flex; gap: 0.6rem; justify-content: space-between; }
  span { display: flex; flex-direction: column; min-width: 0; }
  strong { font-size: 0.86rem; }
  small { color: var(--admin-muted); font-size: 0.74rem; }
  b { flex: 0 0 auto; font-variant-numeric: tabular-nums; }
}

.drawer__comment { white-space: pre-wrap; }
.drawer__muted { color: var(--admin-muted); }

.drawer__photos {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;

  img { border-radius: 10px; height: 96px; object-fit: cover; width: 96px; }
}

.drawer-enter-active, .drawer-leave-active { transition: opacity 0.2s ease; }
.drawer-enter-active .drawer__panel, .drawer-leave-active .drawer__panel { transition: transform 0.25s var(--admin-ease, ease); }
.drawer-enter-from, .drawer-leave-to { opacity: 0; }
.drawer-enter-from .drawer__panel, .drawer-leave-to .drawer__panel { transform: translateX(24px); }

@media (prefers-reduced-motion: reduce) {
  .list__skeleton span { animation: none; }
  .drawer-enter-active, .drawer-leave-active, .drawer-enter-active .drawer__panel, .drawer-leave-active .drawer__panel { transition: none; }
}
</style>
