export const money = (cents: number) => `$${(cents / 100).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const initials = (name?: string, email?: string) => (name || email || '?').trim().slice(0, 1).toUpperCase()
