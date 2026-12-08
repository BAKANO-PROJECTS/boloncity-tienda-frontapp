/**
 * Desglose que exige PayPhone: amount = amountWithTax + amountWithoutTax + tax (centavos).
 * Mandar el total como "con IVA" y tax 0 lo rechaza con "Validaciones fallidas".
 */
export function payphoneAmounts(total: number, tax: number, ivaRate: number) {
  if (!tax || ivaRate <= 0) return { amount: total, amountWithTax: 0, amountWithoutTax: total, tax: 0 }
  // Base gravada que generó ese impuesto; el resto del total no paga IVA.
  const taxedBase = Math.round(tax / (ivaRate / 100))
  return { amount: total, amountWithTax: taxedBase, amountWithoutTax: Math.max(0, total - taxedBase - tax), tax }
}
