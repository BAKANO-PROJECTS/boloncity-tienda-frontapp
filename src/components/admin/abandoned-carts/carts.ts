export const dinero = (centavos: number) => `$${(centavos / 100).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const filtros = [
  { value: '', label: 'Todos' },
  { value: 'pending', label: 'Pendientes' },
  { value: 'notified', label: 'Recordados' },
  { value: 'recovered', label: 'Recuperados' },
  { value: 'unreachable', label: 'Sin contacto' },
  { value: 'expired', label: 'Vencidos' },
]

export const etiquetaEstado: Record<string, string> = {
  pending: 'Pendiente',
  notified: 'Recordatorio enviado',
  recovered: 'Recuperado',
  expired: 'Vencido',
  unreachable: 'Sin datos de contacto',
}
