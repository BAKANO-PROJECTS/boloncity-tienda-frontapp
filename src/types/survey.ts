/**
 * Contrato de la encuesta de satisfacción con el back (`docs/encuestas/contrato-api.md` del back).
 * Las etiquetas de las escalas, las opciones de "¿cómo nos conociste?" y las reglas viajan en la
 * respuesta del GET: el front no las declara de nuevo.
 */

/** Qué pantalla muestra la encuesta pública. */
export type EstadoEncuesta = 'disponible' | 'respondida' | 'vencida' | 'anulada' | 'noDisponible' | 'noEncontrada'

/** Pregunta del formulario que nombra el back en un error 422, para mostrarlo junto a ella. */
export type CampoEncuesta =
  | 'experienciaGeneral'
  | 'atencion'
  | 'productos'
  | 'comentario'
  | 'fotos'
  | 'celular'
  | 'comoNosConocio'

export interface OpcionEscala {
  valor: number
  etiqueta: string
}

export interface OpcionComoNosConocio {
  valor: string
  etiqueta: string
}

export interface ProductoEncuesta {
  idDetalle: number
  descripcion: string
  cantidad: number
}

export interface ReglasEncuesta {
  notaMaximaQueExigeComentario: number
  maxFotos: number
  maxBytesFoto: number
}

export interface CatalogosEncuesta {
  comoNosConocio?: OpcionComoNosConocio[]
  escalaExperiencia: OpcionEscala[]
  escalaAtencion: OpcionEscala[]
  escalaCalidad: OpcionEscala[]
}

/** Respuesta de `GET /api/surveys/:idFactura?clave=`. Fuera de `disponible` solo viaja `estado`. */
export interface EncuestaPublica {
  estado: EstadoEncuesta
  nombreCliente?: string
  sucursal?: string
  numeroFactura?: string
  productos?: ProductoEncuesta[]
  primeraVez?: boolean
  pedirCelular?: boolean
  catalogos?: CatalogosEncuesta
  reglas?: ReglasEncuesta
  /** Solo en `vencida`: los días desde la emisión que había para responder, configurables en el panel. */
  diasParaResponder?: number
}

export interface ComoNosConocioRespuesta {
  opcion: string
  otro?: string
}

/** Lo que viaja en el campo `datos` del POST multipart. */
export interface RespuestaEncuesta {
  experienciaGeneral: number
  atencion: number
  productos: { idDetalle: number; calidad: number }[]
  comentario: string
  celular?: string
  comoNosConocio?: ComoNosConocioRespuesta
}

export interface ErrorEncuesta {
  status: number
  message: string
  campo?: CampoEncuesta
}

// ─── Panel ───

export interface FiltrosEncuestas {
  desde?: string
  hasta?: string
  soloNotasBajas?: boolean
  soloPrimeraVez?: boolean
  q?: string
}

export interface SucursalDeEncuesta {
  _id: string
  name: string
}

export interface FacturaDeEncuesta {
  idPcgerente: number
  numeroCompleto: string
  fecha: string
  idBodega: number
}

export interface EncuestaFila {
  _id: string
  createdAt: string
  factura: FacturaDeEncuesta
  /** `null` si la bodega de la factura no está enlazada a ninguna sucursal. */
  sucursal: SucursalDeEncuesta | null
  nombreCliente: string
  identificacion: string
  experienciaGeneral: number
  atencion: number
  promedioCalidad: number
  tieneComentario: boolean
  cantidadFotos: number
  primeraVez: boolean
}

export interface ResumenEncuestas {
  total: number
  promedioExperiencia: number | null
  promedioAtencion: number | null
  promedioCalidad: number | null
  celularesPendientes: number
}

export interface ListaEncuestas {
  items: EncuestaFila[]
  total: number
  page: number
  limit: number
  summary: ResumenEncuestas
}

export interface ProductoCalificado {
  descripcion: string
  cantidad: number
  precioUnitario: number
  subtotal: number
  iva: number
  total: number
  calidad: number
}

export interface EncuestaDetalle extends EncuestaFila {
  productos: ProductoCalificado[]
  comentario: string
  fotos: { url: string }[]
  respondente: { comoNosConocio: { opcion: string; etiqueta: string; otro?: string | null } } | null
}

export interface BodegaPcgerente {
  id: number
  nombre: string
}
