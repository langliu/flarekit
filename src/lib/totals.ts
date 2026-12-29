export type OrderTotalsInput = {
  subtotalCents: number
  discountCents: number
  shippingCents: number
  taxRatePercent: number
}

export type OrderTotals = {
  subtotalCents: number
  discountCents: number
  shippingCents: number
  taxCents: number
  totalCents: number
}

export function computeOrderTotals(input: OrderTotalsInput): OrderTotals {
  const discounted = Math.max(0, input.subtotalCents - input.discountCents)
  const taxCents = Math.round(((discounted + input.shippingCents) * input.taxRatePercent) / 100)
  return {
    subtotalCents: input.subtotalCents,
    discountCents: input.discountCents,
    shippingCents: input.shippingCents,
    taxCents,
    totalCents: discounted + input.shippingCents + taxCents,
  }
}
