<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import StoreHeader from '@/components/store/StoreHeader.vue'
import StoreFooter from '@/components/store/StoreFooter.vue'
import PhoneInput from '@/components/global/PhoneInput.vue'
import StarRating from '@/components/survey/StarRating.vue'
import SurveyService from '@/services/SurveyService'
import { composePhone, isPhoneValid } from '@/utils/phone'
import type { CampoEncuesta, EncuestaPublica, ErrorEncuesta, EstadoEncuesta, RespuestaEncuesta } from '@/types/survey'

const route = useRoute()
const idFactura = computed(() => String(route.params.idFactura || ''))
const clave = computed(() => (typeof route.query.clave === 'string' ? route.query.clave : ''))

const cargando = ref(true)
const errorDeCarga = ref(false)
const encuesta = ref<EncuestaPublica | null>(null)
/** Estado que manda en pantalla: el del GET, o el que deja el envío (respondida, vencida…). */
const estado = ref<EstadoEncuesta | null>(null)
const enviada = ref(false)
const enviando = ref(false)
const errorGeneral = ref('')

const respuesta = reactive({
  experienciaGeneral: null as number | null,
  atencion: null as number | null,
  calidades: {} as Record<number, number | null>,
  comentario: '',
  celular: '',
  codigoPais: '+593',
  comoNosConocio: '',
  comoNosConocioOtro: '',
})
const fotos = ref<File[]>([])
const previews = ref<string[]>([])
const errores = reactive<Partial<Record<CampoEncuesta, string>>>({})

const MAX_COMENTARIO = 2000

const reglas = computed(() => encuesta.value?.reglas)
const productos = computed(() => encuesta.value?.productos || [])
const catalogos = computed(() => encuesta.value?.catalogos)
const primeraVez = computed(() => Boolean(encuesta.value?.primeraVez))
const pedirCelular = computed(() => primeraVez.value && Boolean(encuesta.value?.pedirCelular))
const primerNombre = computed(() => (encuesta.value?.nombreCliente || '').trim().split(/\s+/)[0] || '')

/** Todas las notas que ya marcó el cliente: la que esté en el umbral o debajo vuelve obligatorio el comentario. */
const notas = computed(() => [
  respuesta.experienciaGeneral,
  respuesta.atencion,
  ...productos.value.map((p) => respuesta.calidades[p.idDetalle] ?? null),
].filter((n): n is number => n !== null))
const comentarioObligatorio = computed(() => {
  const umbral = reglas.value?.notaMaximaQueExigeComentario
  return umbral !== undefined && notas.value.some((n) => n <= umbral)
})
const maxMegas = computed(() => Math.round((reglas.value?.maxBytesFoto || 0) / (1024 * 1024)))

/** El plazo viaja en el GET de una encuesta vencida; si venció entre el GET y el envío, no se conoce. */
const plazoParaResponder = computed(() => {
  const dias = encuesta.value?.diasParaResponder
  return dias ? `Las encuestas se pueden responder durante ${dias} ${dias === 1 ? 'día' : 'días'} desde la fecha de la factura. ` : ''
})

const mensajesSinFormulario = computed<Record<Exclude<EstadoEncuesta, 'disponible'>, { icono: string; titulo: string; texto: string }>>(() => ({
  respondida: { icono: 'fa-heart', titulo: 'Ya respondiste esta encuesta, ¡gracias!', texto: 'Tu opinión sobre este pedido ya nos llegó. Cada factura se califica una sola vez.' },
  vencida: { icono: 'fa-hourglass-end', titulo: 'Esta encuesta ya cerró', texto: `${plazoParaResponder.value}En tu próximo pedido te llegará una nueva.` },
  anulada: { icono: 'fa-ban', titulo: 'Esta factura fue anulada', texto: 'Una factura anulada no tiene encuesta. Si crees que es un error, escríbenos desde la tienda.' },
  noDisponible: { icono: 'fa-receipt', titulo: 'Esta factura no tiene encuesta', texto: 'Las facturas a consumidor final no llevan encuesta. Pide tu factura con tus datos y te llegará en el correo.' },
  noEncontrada: { icono: 'fa-magnifying-glass', titulo: 'No encontramos tu factura', texto: 'Revisa que abriste el link completo desde el correo de tu factura electrónica.' },
}))
const tarjeta = computed(() => {
  if (enviada.value) return { icono: 'fa-circle-check', titulo: `¡Gracias${primerNombre.value ? `, ${primerNombre.value}` : ''}!`, texto: 'Recibimos tu opinión. Nos ayuda a que tu próximo bolón salga todavía mejor.' }
  if (estado.value && estado.value !== 'disponible') return mensajesSinFormulario.value[estado.value]
  return null
})

async function cargar() {
  cargando.value = true
  errorDeCarga.value = false
  if (!idFactura.value || !clave.value) {
    estado.value = 'noEncontrada'
    cargando.value = false
    return
  }
  try {
    const { data } = await SurveyService.obtener(idFactura.value, clave.value)
    encuesta.value = data
    estado.value = data.estado
    for (const p of data.productos || []) respuesta.calidades[p.idDetalle] = null
  } catch {
    errorDeCarga.value = true
  } finally {
    cargando.value = false
  }
}

function limpiarErrores() {
  for (const campo of Object.keys(errores) as CampoEncuesta[]) delete errores[campo]
  errorGeneral.value = ''
}

function limpiarError(campo: CampoEncuesta) {
  delete errores[campo]
}

function calificarProducto(idDetalle: number, calidad: number) {
  respuesta.calidades[idDetalle] = calidad
  limpiarError('productos')
}

function agregarFotos(evento: Event) {
  const input = evento.target as HTMLInputElement
  const nuevas = Array.from(input.files || [])
  input.value = ''
  delete errores.fotos
  const r = reglas.value
  if (!r) return
  for (const foto of nuevas) {
    if (!foto.type.startsWith('image/')) {
      errores.fotos = `«${foto.name}» no es una imagen. Sube fotos en JPG, PNG o HEIC.`
      continue
    }
    if (foto.size > r.maxBytesFoto) {
      errores.fotos = `«${foto.name}» pesa más de ${maxMegas.value} MB. Elige una foto más liviana.`
      continue
    }
    if (fotos.value.length >= r.maxFotos) {
      errores.fotos = `Puedes subir hasta ${r.maxFotos} fotos. Quita una si quieres cambiarla.`
      break
    }
    fotos.value.push(foto)
    previews.value.push(URL.createObjectURL(foto))
  }
}

function quitarFoto(indice: number) {
  const url = previews.value[indice]
  if (url) URL.revokeObjectURL(url)
  fotos.value.splice(indice, 1)
  previews.value.splice(indice, 1)
  delete errores.fotos
}

/** Valida lo mismo que el back, con las reglas que el back mandó, para avisar antes de enviar. */
function validar(): boolean {
  limpiarErrores()
  if (respuesta.experienciaGeneral === null) errores.experienciaGeneral = 'Elige de 1 a 5 estrellas para tu experiencia general.'
  if (respuesta.atencion === null) errores.atencion = 'Elige de 1 a 5 estrellas para la atención.'
  if (productos.value.some((p) => respuesta.calidades[p.idDetalle] === null)) errores.productos = 'Califica todos los productos de tu pedido.'
  const comentario = respuesta.comentario.trim()
  if (comentarioObligatorio.value && !comentario) errores.comentario = 'Cuéntanos qué podemos mejorar: alguna de tus notas fue de 3 estrellas o menos.'
  else if (comentario.length > MAX_COMENTARIO) errores.comentario = `Tu comentario pasa de ${MAX_COMENTARIO} caracteres. Acórtalo un poco.`
  if (primeraVez.value) {
    if (pedirCelular.value && !isPhoneValid(respuesta.codigoPais, respuesta.celular)) errores.celular = 'Escribe tu celular completo, por ejemplo 099 123 4567.'
    if (!respuesta.comoNosConocio) errores.comoNosConocio = 'Elige cómo nos conociste.'
    else if (respuesta.comoNosConocio === 'otro' && !respuesta.comoNosConocioOtro.trim()) errores.comoNosConocio = 'Cuéntanos cómo nos conociste.'
  }
  return Object.keys(errores).length === 0
}

/** El celular viaja como se dicta en Ecuador ("0991234567"); el de otro país, con su código. */
function celularParaEnviar(): string {
  const compuesto = composePhone(respuesta.codigoPais, respuesta.celular)
  if (compuesto.startsWith('+593 ')) return `0${compuesto.slice(5)}`
  return compuesto.replace(' ', '')
}

async function irAlPrimerError() {
  await nextTick()
  document.querySelector<HTMLElement>('.survey-q--error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

async function enviar() {
  if (enviando.value) return
  if (!validar()) {
    await irAlPrimerError()
    return
  }
  const datos: RespuestaEncuesta = {
    experienciaGeneral: respuesta.experienciaGeneral as number,
    atencion: respuesta.atencion as number,
    productos: productos.value.map((p) => ({ idDetalle: p.idDetalle, calidad: respuesta.calidades[p.idDetalle] as number })),
    comentario: respuesta.comentario.trim(),
  }
  if (primeraVez.value) {
    if (pedirCelular.value) datos.celular = celularParaEnviar()
    datos.comoNosConocio = respuesta.comoNosConocio === 'otro'
      ? { opcion: 'otro', otro: respuesta.comoNosConocioOtro.trim() }
      : { opcion: respuesta.comoNosConocio }
  }
  enviando.value = true
  try {
    await SurveyService.responder(idFactura.value, clave.value, datos, fotos.value)
    enviada.value = true
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (e) {
    const error = e as ErrorEncuesta & { data?: { campo?: CampoEncuesta; message?: string } }
    const campo = error.data?.campo
    if (error.status === 409) estado.value = 'respondida'
    else if (error.status === 410) estado.value = 'vencida'
    else if (error.status === 404) estado.value = 'noEncontrada'
    else if (error.status === 422 && campo) {
      errores[campo] = error.message
      await irAlPrimerError()
    } else if (error.status === 422) errorGeneral.value = error.message
    else errorGeneral.value = 'No pudimos enviar tu encuesta. Revisa tu conexión e inténtalo de nuevo en unos minutos; tus respuestas siguen aquí.'
  } finally {
    enviando.value = false
  }
}

onMounted(cargar)
</script>

<template>
  <div class="survey-page">
    <StoreHeader />

    <main class="survey-page__main">
      <div v-if="cargando" class="survey-card survey-card--loading" aria-busy="true">
        <i class="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Cargando tu encuesta…
      </div>

      <section v-else-if="errorDeCarga" class="survey-card survey-card--state" role="alert">
        <i class="fa-solid fa-plug-circle-exclamation survey-card__icon" aria-hidden="true" />
        <h1>No pudimos cargar tu encuesta</h1>
        <p>Intenta en unos minutos desde el mismo link del correo.</p>
        <div class="survey-card__actions">
          <button type="button" class="survey-btn survey-btn--ghost" @click="cargar"><i class="fa-solid fa-rotate-right" aria-hidden="true" /> Reintentar</button>
          <RouterLink to="/" class="survey-btn">Ir a la tienda</RouterLink>
        </div>
      </section>

      <section v-else-if="tarjeta" class="survey-card survey-card--state">
        <i :class="['fa-solid', tarjeta.icono, 'survey-card__icon']" aria-hidden="true" />
        <h1>{{ tarjeta.titulo }}</h1>
        <p>{{ tarjeta.texto }}</p>
        <div class="survey-card__actions">
          <RouterLink to="/" class="survey-btn">Ir a la tienda</RouterLink>
        </div>
      </section>

      <form v-else-if="encuesta && catalogos && reglas" class="survey" novalidate @submit.prevent="enviar">
        <header class="survey__head">
          <p class="survey__eyebrow"><i class="fa-solid fa-star" aria-hidden="true" /> ¿Cómo estuvo tu pedido?</p>
          <h1>Hola{{ primerNombre ? ` ${primerNombre}` : '' }} 👋</h1>
          <p class="survey__meta">
            <span><i class="fa-solid fa-store" aria-hidden="true" /> {{ encuesta.sucursal }}</span>
            <span><i class="fa-solid fa-receipt" aria-hidden="true" /> Factura {{ encuesta.numeroFactura }}</span>
          </p>
          <p class="survey__lead">Cuéntanos en menos de 2 minutos.</p>
        </header>

        <section v-if="primeraVez" class="survey-block">
          <h2>Solo esta vez</h2>

          <div v-if="pedirCelular" class="survey-q" :class="{ 'survey-q--error': errores.celular }">
            <p class="survey-q__title">Tu celular</p>
            <p class="survey-q__help">Lo guardamos en tu ficha de cliente para avisarte de tus pedidos.</p>
            <PhoneInput v-model="respuesta.celular" v-model:country-code="respuesta.codigoPais" />
            <p v-if="errores.celular" class="survey-q__error" role="alert">{{ errores.celular }}</p>
          </div>

          <fieldset class="survey-q" :class="{ 'survey-q--error': errores.comoNosConocio }">
            <legend class="survey-q__title">¿Cómo nos conociste?</legend>
            <div class="survey-options">
              <label v-for="opcion in catalogos.comoNosConocio || []" :key="opcion.valor" class="survey-option" :class="{ 'is-on': respuesta.comoNosConocio === opcion.valor }">
                <input v-model="respuesta.comoNosConocio" type="radio" name="comoNosConocio" :value="opcion.valor" />
                {{ opcion.etiqueta }}
              </label>
            </div>
            <input
              v-if="respuesta.comoNosConocio === 'otro'"
              v-model="respuesta.comoNosConocioOtro"
              class="survey-input"
              type="text"
              maxlength="120"
              placeholder="Cuéntanos dónde"
              aria-label="Cómo nos conociste"
            />
            <p v-if="errores.comoNosConocio" class="survey-q__error" role="alert">{{ errores.comoNosConocio }}</p>
          </fieldset>
        </section>

        <section class="survey-block">
          <h2>Tu visita</h2>

          <div class="survey-q" :class="{ 'survey-q--error': errores.experienciaGeneral }">
            <p class="survey-q__title">1. Experiencia general</p>
            <StarRating v-model="respuesta.experienciaGeneral" :escala="catalogos.escalaExperiencia" nombre="Experiencia general" :invalido="Boolean(errores.experienciaGeneral)" @update:model-value="limpiarError('experienciaGeneral')" />
            <p v-if="errores.experienciaGeneral" class="survey-q__error" role="alert">{{ errores.experienciaGeneral }}</p>
          </div>

          <div class="survey-q" :class="{ 'survey-q--error': errores.atencion }">
            <p class="survey-q__title">2. Atención</p>
            <StarRating v-model="respuesta.atencion" :escala="catalogos.escalaAtencion" nombre="Atención" :invalido="Boolean(errores.atencion)" @update:model-value="limpiarError('atencion')" />
            <p v-if="errores.atencion" class="survey-q__error" role="alert">{{ errores.atencion }}</p>
          </div>

          <div class="survey-q" :class="{ 'survey-q--error': errores.productos }">
            <p class="survey-q__title">3. Tus productos</p>
            <ul class="survey-products">
              <li v-for="producto in productos" :key="producto.idDetalle">
                <span class="survey-products__name">{{ producto.descripcion }} <small>×{{ producto.cantidad }}</small></span>
                <StarRating
                  :model-value="respuesta.calidades[producto.idDetalle] ?? null"
                  :escala="catalogos.escalaCalidad"
                  :nombre="`Calidad de ${producto.descripcion}`"
                  :invalido="Boolean(errores.productos) && respuesta.calidades[producto.idDetalle] === null"
                  @update:model-value="calificarProducto(producto.idDetalle, $event)"
                />
              </li>
            </ul>
            <p v-if="errores.productos" class="survey-q__error" role="alert">{{ errores.productos }}</p>
          </div>

          <div class="survey-q" :class="{ 'survey-q--error': errores.comentario }">
            <label class="survey-q__title" for="survey-comentario">
              4. ¿Qué podemos mejorar?
              <em>{{ comentarioObligatorio ? 'obligatorio' : 'opcional' }}</em>
            </label>
            <textarea
              id="survey-comentario"
              v-model="respuesta.comentario"
              class="survey-input survey-input--area"
              rows="4"
              :maxlength="MAX_COMENTARIO"
              :placeholder="comentarioObligatorio ? 'Cuéntanos qué no estuvo bien para corregirlo' : 'Si quieres, cuéntanos algo más'"
              @input="limpiarError('comentario')"
            />
            <p v-if="errores.comentario" class="survey-q__error" role="alert">{{ errores.comentario }}</p>
          </div>

          <div class="survey-q" :class="{ 'survey-q--error': errores.fotos }">
            <p class="survey-q__title">5. Fotos <em>opcional, hasta {{ reglas.maxFotos }}</em></p>
            <div class="survey-photos">
              <figure v-for="(url, indice) in previews" :key="url" class="survey-photos__item">
                <img :src="url" :alt="`Foto ${indice + 1}`" />
                <button type="button" :aria-label="`Quitar foto ${indice + 1}`" @click="quitarFoto(indice)"><i class="fa-solid fa-xmark" aria-hidden="true" /></button>
              </figure>
              <label v-if="fotos.length < reglas.maxFotos" class="survey-photos__add">
                <input type="file" accept="image/*" multiple @change="agregarFotos" />
                <i class="fa-solid fa-camera" aria-hidden="true" />
                <span>Agregar foto</span>
                <small>hasta {{ maxMegas }} MB</small>
              </label>
            </div>
            <p v-if="errores.fotos" class="survey-q__error" role="alert">{{ errores.fotos }}</p>
          </div>
        </section>

        <p v-if="errorGeneral" class="survey-general-error" role="alert"><i class="fa-solid fa-triangle-exclamation" aria-hidden="true" /> {{ errorGeneral }}</p>

        <!-- Se apaga solo mientras se envía: evita dos respuestas para la misma factura (exclusión mutua, no validación). -->
        <button type="submit" class="survey-btn survey-btn--submit" :disabled="enviando" :aria-busy="enviando">
          <i :class="enviando ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-paper-plane'" aria-hidden="true" />
          {{ enviando ? (fotos.length ? 'Subiendo tus fotos…' : 'Enviando…') : 'Enviar' }}
        </button>
      </form>
    </main>

    <StoreFooter />
  </div>
</template>

<style scoped lang="scss">
.survey-page {
  background:
    radial-gradient(circle at 10% 0%, rgba(239, 213, 55, 0.16), transparent 34%),
    linear-gradient(180deg, #f8f6ec 0%, #f4f4f0 48%, #fff 100%);
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow-x: hidden;
}

.survey-page__main {
  display: flex;
  flex: 1 1 auto;
  justify-content: center;
  // El encabezado de la tienda es fijo (60 px): sin este margen tapa el saludo.
  padding: calc(60px + clamp(1.25rem, 4vw, 2.5rem)) 1rem clamp(2.5rem, 6vw, 5rem);
}

.survey, .survey-card {
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
  max-width: 640px;
  width: 100%;
}

.survey-card {
  align-items: center;
  align-self: flex-start;
  background: #fff;
  border-radius: 22px;
  box-shadow: 0 14px 40px rgba(35, 89, 49, 0.08);
  padding: 2.2rem 1.4rem;
  text-align: center;

  h1 { color: $green-urban; font-size: clamp(1.35rem, 4vw, 1.8rem); font-weight: 800; letter-spacing: -0.03em; }
  p { color: #5b6459; line-height: 1.5; max-width: 44ch; }
}

.survey-card--loading { color: $green-urban; flex-direction: row; font-weight: 700; gap: 0.6rem; justify-content: center; }
.survey-card__icon { color: $green-urban; font-size: 2.3rem; }
.survey-card__actions { display: flex; flex-wrap: wrap; gap: 0.6rem; justify-content: center; margin-top: 0.4rem; }

.survey__head {
  h1 { color: $green-urban; font-size: clamp(1.6rem, 5vw, 2.2rem); font-weight: 800; letter-spacing: -0.04em; margin-top: 0.3rem; }
}

.survey__eyebrow { @include eyebrow; color: $green-urban; i { color: $yellow-metropolitan; } }
.survey__meta { color: #5b6459; display: flex; flex-wrap: wrap; font-size: 0.86rem; gap: 0.3rem 1rem; margin-top: 0.4rem; i { color: $green-urban; margin-right: 0.25rem; } }
.survey__lead { color: #5b6459; font-size: 0.92rem; margin-top: 0.4rem; }

.survey-block {
  background: #fff;
  border-radius: 22px;
  box-shadow: 0 14px 40px rgba(35, 89, 49, 0.08);
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  padding: 1.2rem;

  h2 { color: #8a8f80; font-size: 0.74rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }
}

.survey-q {
  border: 0;
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin: 0;
  min-width: 0;
  padding: 0;
}

.survey-q__title {
  color: #1f2a1f;
  font-size: 1rem;
  font-weight: 800;
  padding: 0;

  em { color: #8a8f80; font-size: 0.78rem; font-style: normal; font-weight: 600; margin-left: 0.35rem; }
}

.survey-q__help { color: #6b7266; font-size: 0.82rem; }
.survey-q__error { color: #b3261e; font-size: 0.84rem; font-weight: 700; }
.survey-q--error .survey-input { border-color: #b3261e; }

.survey-options { display: flex; flex-wrap: wrap; gap: 0.45rem; }

.survey-option {
  align-items: center;
  background: #f4f4ee;
  border: 1px solid transparent;
  border-radius: 999px;
  cursor: pointer;
  display: inline-flex;
  font-size: 0.86rem;
  font-weight: 700;
  gap: 0.35rem;
  min-height: 40px;
  padding: 0.4rem 0.9rem;

  line-height: 1.2;
  text-align: left;

  // El sitio da ancho completo a todo input; el radio de la opción conserva su tamaño propio.
  input { accent-color: $green-urban; flex: 0 0 auto; height: auto; margin: 0; width: auto; }
  &.is-on { background: rgba(35, 89, 49, 0.1); border-color: $green-urban; color: $green-urban; }
  &:focus-within { outline: 2px solid $green-urban; outline-offset: 2px; }
}

.survey-input {
  background: #fafaf6;
  border: 1px solid #dcdcd2;
  border-radius: 12px;
  color: #1f2a1f;
  font: inherit;
  font-size: 0.95rem;
  min-height: 44px;
  padding: 0.6rem 0.8rem;
  width: 100%;

  &:focus { border-color: $green-urban; outline: 2px solid rgba(35, 89, 49, 0.2); }
}

.survey-input--area { resize: vertical; }

.survey-products {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  list-style: none;

  li { border-top: 1px solid #efefe8; display: flex; flex-direction: column; gap: 0.2rem; padding-top: 0.6rem; }
  li:first-child { border-top: 0; padding-top: 0; }
}

.survey-products__name { color: #1f2a1f; font-size: 0.92rem; font-weight: 700; small { color: #8a8f80; font-weight: 600; } }

.survey-photos { display: flex; flex-wrap: wrap; gap: 0.6rem; }

.survey-photos__item {
  border-radius: 14px;
  height: 92px;
  overflow: hidden;
  position: relative;
  width: 92px;

  img { height: 100%; object-fit: cover; width: 100%; }
  button {
    align-items: center;
    background: rgba(0, 0, 0, 0.6);
    border: 0;
    border-radius: 999px;
    color: #fff;
    cursor: pointer;
    display: flex;
    height: 28px;
    justify-content: center;
    position: absolute;
    right: 4px;
    top: 4px;
    width: 28px;
  }
}

.survey-photos__add {
  align-items: center;
  background: #f4f4ee;
  border: 1px dashed #b9bdaa;
  border-radius: 14px;
  color: $green-urban;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  font-size: 0.78rem;
  font-weight: 700;
  gap: 0.15rem;
  height: 92px;
  justify-content: center;
  position: relative;
  width: 92px;

  input { cursor: pointer; inset: 0; opacity: 0; position: absolute; }
  i { font-size: 1.2rem; }
  small { color: #8a8f80; font-size: 0.66rem; font-weight: 600; }
  &:focus-within { outline: 2px solid $green-urban; outline-offset: 2px; }
}

.survey-general-error {
  align-items: center;
  background: #fde8e6;
  border-radius: 12px;
  color: #b3261e;
  display: flex;
  font-weight: 700;
  gap: 0.5rem;
  padding: 0.75rem 0.9rem;
}

.survey-btn {
  align-items: center;
  background: $green-urban;
  border: 0;
  border-radius: 999px;
  color: #fff;
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 0.95rem;
  font-weight: 800;
  gap: 0.5rem;
  justify-content: center;
  min-height: 48px;
  padding: 0.6rem 1.4rem;
  text-decoration: none;

  &:focus-visible { outline: 2px solid $yellow-metropolitan; outline-offset: 3px; }
}

.survey-btn--ghost { background: #f4f4ee; color: $green-urban; }
.survey-btn--submit { font-size: 1.05rem; width: 100%; &:disabled { cursor: wait; opacity: 0.7; } }

@media (min-width: 641px) {
  .survey-block { padding: 1.5rem; }
  .survey-products li { align-items: center; flex-direction: row; justify-content: space-between; }
}
</style>
