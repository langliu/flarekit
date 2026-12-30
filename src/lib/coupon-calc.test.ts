import { describe, expect, it } from 'vite-plus/test'

import { couponDiscountCents, couponIssue, type CouponRule } from '#/lib/coupon-calc'
import { normalizeRates } from '#/lib/currency'

const base: CouponRule = {
  code: 'WELCOME10',
  type: 'percent',
  value: 10,
  minSubtotalCents: 0,
  active: true,
  expiresAt: null,
}

describe('couponIssue', () => {
  it('rejects missing and inactive coupons', () => {
    expect(couponIssue(null, 1000)).toBe('Coupon is not valid.')
    expect(couponIssue({ ...base, active: false }, 1000)).toBe('Coupon is not valid.')
  })

  it('rejects expired coupons', () => {
    const rule = { ...base, expiresAt: '2026-01-01T00:00:00.000Z' }
    expect(couponIssue(rule, 1000, Date.parse('2026-01-02T00:00:00.000Z'))).toBe(
      'Coupon has expired.',
    )
    expect(couponIssue(rule, 1000, Date.parse('2025-12-31T00:00:00.000Z'))).toBeNull()
  })

  it('enforces minimum subtotal', () => {
    const rule = { ...base, minSubtotalCents: 5000 }
    expect(couponIssue(rule, 4999)).toBe('Coupon requires a minimum subtotal of $50.00.')
    expect(couponIssue(rule, 5000)).toBeNull()
  })
})

describe('couponDiscountCents', () => {
  const rates = normalizeRates({ CNY: 7.2, JPY: 150 })

  it('applies percent discounts in the display currency', () => {
    expect(couponDiscountCents(base, 7200, 'CNY', rates)).toBe(720)
    expect(couponDiscountCents({ ...base, value: 150 }, 1000, 'USD', rates)).toBe(1000)
  })

  it('converts fixed USD discounts into the display currency', () => {
    const fixed: CouponRule = { ...base, type: 'fixed', value: 1000 }
    expect(couponDiscountCents(fixed, 5000, 'USD', rates)).toBe(1000)
    expect(couponDiscountCents(fixed, 9000, 'CNY', rates)).toBe(7200)
    expect(couponDiscountCents(fixed, 1000, 'JPY', rates)).toBe(1000)
  })
})
