import { coupon } from '@schema'
import { eq } from 'void/db'
import { db } from 'void/db'

import { type CouponRule, couponDiscountCents, couponIssue } from './coupon-calc'
import type { ServerPrefs } from './prefs-server'

export async function findCouponRule(code: string): Promise<CouponRule | null> {
  const [row] = await db
    .select()
    .from(coupon)
    .where(eq(coupon.code, code.trim().toUpperCase()))
    .limit(1)
  return row ?? null
}

export type AppliedCoupon = { code: string; discountCents: number }

export async function applyCouponRule(
  code: string,
  subtotalBaseCents: number,
  subtotalCurrencyCents: number,
  prefs: ServerPrefs,
): Promise<AppliedCoupon> {
  const rule = await findCouponRule(code)
  const issue = couponIssue(rule, subtotalBaseCents)
  if (issue || !rule) throw new Error(issue ?? 'Coupon is not valid.')
  return {
    code: rule.code,
    discountCents: couponDiscountCents(rule, subtotalCurrencyCents, prefs.currency, prefs.rates),
  }
}
