/** Formatos de la pantalla "Chats del bot": fechas en hora de Ecuador, teléfonos, dinero y texto de WhatsApp. */

export const ranges = [
  { key: 'today', label: 'Hoy', days: 0 },
  { key: '7d', label: '7 días', days: 7 },
  { key: '30d', label: '30 días', days: 30 },
] as const
export type RangeKey = (typeof ranges)[number]['key']

export const ecDate = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(date)

const STATUS: Record<string, string> = { pending: 'Pendiente', paid: 'Pagada', preparing: 'En cocina', awaiting_pickup: 'Lista', ready: 'En camino', delivered: 'Entregada', cancelled: 'Cancelada' }
export const statusLabel = (status: string) => STATUS[status] || status
export const money = (value: number) => `$${(value || 0).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const time = (value: string) =>
  new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
export const dayLabel = (value: string) =>
  new Intl.DateTimeFormat('es-EC', { timeZone: 'America/Guayaquil', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(value))
export const prettyPhone = (phone: string) => (phone.startsWith('lid:') ? 'Número oculto' : phone.replace(/^\+593(\d{2})(\d{3})(\d{4})$/, '0$1 $2 $3'))
export const whatsappLink = (phone: string) => (phone.startsWith('lid:') ? '' : `https://wa.me/${phone.replace(/\D/g, '')}`)
export const initial = (row: { name: string; phone: string }) => (row.name || row.phone.replace(/\D/g, '').slice(-2) || '?').slice(0, 2).toUpperCase()

/** Texto de WhatsApp a HTML seguro: se escapa todo y luego *negrita* y los links. */
export function waHtml(text: string) {
  const escaped = String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
  return escaped
    .replace(/\*([^*\n]+)\*/g, '<strong>$1</strong>')
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>')
}
