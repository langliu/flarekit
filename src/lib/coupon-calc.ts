import { convertCents, type CurrencyRates } from '#/lib/currency'
import { formatUsd } from '#/lib/format'

export type CouponType = 'percent' | 'fixed'

export type CouponRule = {
  code: string
  type: CouponType
  value: number
  minSubtotalCents: number
  active: boolean
  expiresAt: string | null
}

export function couponIssue(
  rule: CouponRule | null,
  subtotalBaseCents: number,
  now = Date.now(),
): string | null {
  if (!rule || !rule.active) return 'Coupon is not valid.'
  if (rule.expiresAt && new Date(rule.expiresAt).getTime() <= now) return 'Coupon has expired.'
  if (subtotalBaseCents < rule.minSubtotalCents) {
    return `Coupon requires a minimum subtotal of ${formatUsd(rule.minSubtotalCents)}.`
  }
  return null
}

export function couponDiscountCents(
  rule: CouponRule,
  subtotalCurrencyCents: number,
  currency: string,
  rates: CurrencyRates,
): number {
  if (rule.type === 'percent') {
    return Math.min(subtotalCurrencyCents, Math.round((subtotalCurrencyCents * rule.value) / 100))
  }
  return Math.min(subtotalCurrencyCents, convertCents(rule.value, currency, rates))
}
