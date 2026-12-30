import { eq } from 'void/db'
import { db } from 'void/db'

import { coupon } from '#/db/schema'
import { type CouponRule, couponDiscountCents, couponIssue } from '#/lib/coupon-calc'
import { countCouponUsesByUser } from '#/lib/order-server'
import type { ServerPrefs } from '#/lib/prefs-server'

export async function findCouponRule(code: string): Promise<CouponRule | null> {
  const [row] = await findCouponRow(code)
  if (!row) return null
  return {
    code: row.code,
    type: row.type,
    value: row.value,
    minSubtotalCents: row.minSubtotalCents,
    active: row.active,
    expiresAt: row.expiresAt,
  }
}

async function findCouponRow(code: string) {
  const [row] = await db
    .select()
    .from(coupon)
    .where(eq(coupon.code, code.trim().toUpperCase()))
    .limit(1)
  return row ? [row] : []
}

export type AppliedCoupon = { code: string; discountCents: number }

export async function applyCouponRule(
  code: string,
  subtotalBaseCents: number,
  subtotalCurrencyCents: number,
  prefs: ServerPrefs,
  userId?: string,
): Promise<AppliedCoupon> {
  const [row] = await findCouponRow(code)
  const rule: CouponRule | null = row
    ? {
        code: row.code,
        type: row.type,
        value: row.value,
        minSubtotalCents: row.minSubtotalCents,
        active: row.active,
        expiresAt: row.expiresAt,
      }
    : null
  const issue = couponIssue(rule, subtotalBaseCents)
  if (issue || !rule || !row) throw new Error(issue ?? 'Coupon is not valid.')
  if (row.maxUses !== null && row.usageCount >= row.maxUses) {
    throw new Error('Coupon has reached its usage limit.')
  }
  if (userId && row.maxUsesPerUser !== null) {
    const used = await countCouponUsesByUser(userId, rule.code)
    if (used >= row.maxUsesPerUser) {
      throw new Error('You have already used this coupon the maximum number of times.')
    }
  }
  return {
    code: rule.code,
    discountCents: couponDiscountCents(rule, subtotalCurrencyCents, prefs.currency, prefs.rates),
  }
}
