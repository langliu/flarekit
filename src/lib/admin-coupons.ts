import { coupon } from '@schema'
import { createServerFn } from '@tanstack/react-start'
import { desc, eq } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { requireAdmin, withSession } from './session'

export const couponInputSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2)
      .max(50)
      .transform((value) => value.toUpperCase()),
    type: z.enum(['percent', 'fixed']),
    value: z.number().int().positive(),
    minSubtotalCents: z.number().int().min(0),
    maxUses: z.number().int().positive().nullable().default(null),
    maxUsesPerUser: z.number().int().positive().nullable().default(null),
    expiresAt: z.string().nullable(),
  })
  .refine((input) => input.type !== 'percent' || input.value <= 100, {
    message: 'Percent value must be between 1 and 100.',
    path: ['value'],
  })

export const fetchAdminCoupons = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => {
    requireAdmin(context.session)
    return db.select().from(coupon).orderBy(desc(coupon.createdAt))
  })

export const createCoupon = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(couponInputSchema)
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const [existing] = await db
      .select({ id: coupon.id })
      .from(coupon)
      .where(eq(coupon.code, data.code))
      .limit(1)
    if (existing) throw new Error('A coupon with this code already exists.')
    await db.insert(coupon).values({
      id: crypto.randomUUID(),
      code: data.code,
      type: data.type,
      value: data.value,
      minSubtotalCents: data.minSubtotalCents,
      active: true,
      usageCount: 0,
      maxUses: data.maxUses,
      maxUsesPerUser: data.maxUsesPerUser,
      expiresAt: data.expiresAt,
      createdAt: new Date().toISOString(),
    })
  })

export const setCouponActive = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1), active: z.boolean() }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    await db.update(coupon).set({ active: data.active }).where(eq(coupon.id, data.id))
  })

export const deleteCoupon = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    await db.delete(coupon).where(eq(coupon.id, data.id))
  })
