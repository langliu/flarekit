import { describe, expect, it } from 'vite-plus/test'

import { computeOrderTotals } from '#/lib/totals'

describe('computeOrderTotals', () => {
  it('adds shipping after discount and taxes the discounted amount', () => {
    expect(
      computeOrderTotals({
        subtotalCents: 10000,
        discountCents: 2000,
        shippingCents: 500,
        taxRatePercent: 10,
      }),
    ).toEqual({
      subtotalCents: 10000,
      discountCents: 2000,
      shippingCents: 500,
      taxCents: 850,
      totalCents: 9350,
    })
  })

  it('clamps discount to the subtotal and skips tax at 0%', () => {
    expect(
      computeOrderTotals({
        subtotalCents: 1000,
        discountCents: 5000,
        shippingCents: 0,
        taxRatePercent: 0,
      }),
    ).toEqual({
      subtotalCents: 1000,
      discountCents: 5000,
      shippingCents: 0,
      taxCents: 0,
      totalCents: 0,
    })
  })
})
