import APIBase from './httpBase'
import type {
  BodegaPcgerente,
  EncuestaDetalle,
  EncuestaPublica,
  FiltrosEncuestas,
  ListaEncuestas,
  RespuestaEncuesta,
} from '@/types/survey'

/** Arma el query de los filtros del panel, común a la lista y a la descarga. */
function queryDeFiltros(filtros: FiltrosEncuestas, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams(extra)
  if (filtros.desde) q.set('desde', filtros.desde)
  if (filtros.hasta) q.set('hasta', filtros.hasta)
  if (filtros.soloNotasBajas) q.set('soloNotasBajas', 'true')
  if (filtros.soloPrimeraVez) q.set('soloPrimeraVez', 'true')
  if (filtros.q?.trim()) q.set('q', filtros.q.trim())
  const texto = q.toString()
  return texto ? `?${texto}` : ''
}

class SurveyService extends APIBase {
  /** Encuesta pública de una factura; el link del correo trae su id y su clave de acceso. */
  obtener(idFactura: string, clave: string) {
    return this.get<EncuestaPublica>(`surveys/${encodeURIComponent(idFactura)}?clave=${encodeURIComponent(clave)}`)
  }

  responder(idFactura: string, clave: string, respuesta: RespuestaEncuesta, fotos: File[]) {
    const formData = new FormData()
    formData.append('datos', JSON.stringify(respuesta))
    fotos.forEach((foto) => formData.append('fotos', foto))
    // Las fotos pueden tardar en subir con datos móviles: más margen que el de 15 s por defecto.
    return this.post<{ estado: 'respondida' }>(
      `surveys/${encodeURIComponent(idFactura)}?clave=${encodeURIComponent(clave)}`,
      formData,
      undefined,
      { timeout: 120000 },
    )
  }

  listar(filtros: FiltrosEncuestas, page: number, limit: number) {
    return this.get<ListaEncuestas>(`surveys${queryDeFiltros(filtros, { page: String(page), limit: String(limit) })}`)
  }

  detalle(id: string) {
    return this.get<EncuestaDetalle>(`surveys/${id}/detalle`)
  }

  /** CSV con una fila por producto calificado, con los mismos filtros y alcance que la lista. */
  descargarCsv(filtros: FiltrosEncuestas) {
    return this.get<Blob>(`surveys/export.csv${queryDeFiltros(filtros)}`, undefined, { responseType: 'blob', timeout: 60000 })
  }

  bodegasPcgerente() {
    return this.get<BodegaPcgerente[]>('surveys/bodegas-pcgerente')
  }
}

export default new SurveyService()
