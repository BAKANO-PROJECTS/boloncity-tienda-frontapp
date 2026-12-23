import APIBase from './httpBase'

export interface SalesSummary {
  from: string
  to: string
  totals: { count: number; total: number; subtotal: number; tax: number; delivery: number; discount: number; averageTicket: number }
  /** Programadas del rango que aún no se entregan: no suman como venta. */
  scheduledPending: number
  dashboard: {
    orderCount: number
    statusCounts: Record<string, number>
    ordersByHour: number[]
    /** Centavos por cada una de las 24 horas de Ecuador. */
    revenueByHour: number[]
    whatsappCount: number
    pointsGranted: number
    unpaidCards: number
    pickerCost: number
    chargedWithPicker: number
  }
}

/** Reporte de ventas: las programadas solo cuentan cuando ya se entregaron (facturadas). */
class SalesReportService extends APIBase {
  getSummary(from: string, to: string) {
    return this.get<SalesSummary>(`orders/sales-report?from=${from}&to=${to}`, undefined, { timeout: 60000 })
  }

  /** Descarga el Excel del rango y lo guarda con el nombre que manda el servidor. */
  async downloadExcel(from: string, to: string) {
    const response = await this.get<Blob>(`orders/sales-report?from=${from}&to=${to}&format=xlsx`, undefined, {
      responseType: 'blob',
      timeout: 60000,
    })
    const disposition = String(response.headers['content-disposition'] || '')
    const name = /filename="([^"]+)"/.exec(disposition)?.[1] || `ventas-boloncity-${from}_${to}.xlsx`
    const url = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.download = name
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

export default new SalesReportService()
