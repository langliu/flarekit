import { coupon, order, orderItem } from '@schema'
import { createServerFn } from '@tanstack/react-start'
import { and, asc, desc, eq, inArray, like, or, sql } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { toCsv } from './csv'
import { expireStaleOrders, restoreOrderStock } from './order-server'
import { refundPaypalCapture } from './paypal'
import { requireAdmin, withSession } from './session'

export const ORDER_STATUSES = [
  'pending',
  'paid',
  'shipped',
  'delivered',
  'cancelled',
  'failed',
  'refunded',
] as const

export const updateableStatuses = ORDER_STATUSES.filter((value) => value !== 'refunded') as [
  (typeof ORDER_STATUSES)[number],
  ...(typeof ORDER_STATUSES)[number][],
]

const PAID_STATUSES = ['paid', 'shipped', 'delivered'] as const

const orderQuerySchema = z
  .object({
    status: z.enum(ORDER_STATUSES).optional(),
    q: z.string().trim().max(100).optional(),
  })
  .optional()

function orderFilters(data?: { status?: (typeof ORDER_STATUSES)[number]; q?: string }) {
  const conditions = []
  if (data?.status) conditions.push(eq(order.status, data.status))
  const term = data?.q?.replace(/[%_]/g, '').trim()
  if (term) {
    const pattern = `%${term}%`
    conditions.push(or(like(order.id, pattern), like(order.email, pattern)))
  }
  return conditions.length > 0 ? and(...conditions) : undefined
}

export const fetchAdminOrders = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .validator(orderQuerySchema)
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    await expireStaleOrders()
    const rows = await db
      .select({
        id: order.id,
        status: order.status,
        email: order.email,
        totalCents: order.totalCents,
        currency: order.currency,
        createdAt: order.createdAt,
      })
      .from(order)
      .where(orderFilters(data))
      .orderBy(desc(order.createdAt))
    const items = await db
      .select({ orderId: orderItem.orderId, quantity: orderItem.quantity })
      .from(orderItem)
    return rows.map((row) => ({
      ...row,
      itemCount: items
        .filter((item) => item.orderId === row.id)
        .reduce((total, item) => total + item.quantity, 0),
    }))
  })

export const exportOrdersCsv = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .validator(orderQuerySchema)
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    await expireStaleOrders()
    const rows = await db
      .select({
        id: order.id,
        createdAt: order.createdAt,
        status: order.status,
        email: order.email,
        currency: order.currency,
        subtotalCents: order.subtotalCents,
        discountCents: order.discountCents,
        totalCents: order.totalCents,
        couponCode: order.couponCode,
        trackingNumber: order.trackingNumber,
      })
      .from(order)
      .where(orderFilters(data))
      .orderBy(desc(order.createdAt))
    const headers = [
      'id',
      'createdAt',
      'status',
      'email',
      'currency',
      'subtotalCents',
      'discountCents',
      'totalCents',
      'couponCode',
      'trackingNumber',
    ]
    const csv = toCsv(headers, rows as unknown as Record<string, string | number | null>[])
    return { csv, filename: `orders-${new Date().toISOString().slice(0, 10)}.csv` }
  })

export const fetchAdminOrder = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const [row] = await db.select().from(order).where(eq(order.id, data.id)).limit(1)
    if (!row) return null
    const items = await db
      .select()
      .from(orderItem)
      .where(eq(orderItem.orderId, row.id))
      .orderBy(asc(orderItem.sku))
    return { ...row, items }
  })

export const updateOrderStatus = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(
    z.object({
      id: z.string().min(1),
      status: z.enum(updateableStatuses),
      trackingNumber: z.string().trim().max(200).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const [existing] = await db.select().from(order).where(eq(order.id, data.id)).limit(1)
    if (!existing) throw new Error('Order not found.')
    if (data.status !== existing.status) {
      if (
        (PAID_STATUSES as readonly string[]).includes(existing.status) &&
        (data.status === 'cancelled' || data.status === 'failed')
      ) {
        throw new Error('Paid orders must be refunded instead of cancelled.')
      }
      const updated = await db
        .update(order)
        .set({
          status: data.status,
          ...(data.status === 'shipped' && !existing.shippedAt
            ? { shippedAt: new Date().toISOString() }
            : {}),
          ...(data.trackingNumber !== undefined ? { trackingNumber: data.trackingNumber } : {}),
        })
        .where(and(eq(order.id, data.id), eq(order.status, existing.status)))
        .returning({ id: order.id })
      if (updated.length === 0) throw new Error('Order status changed elsewhere. Reload and retry.')
      if (
        existing.status === 'pending' &&
        (data.status === 'cancelled' || data.status === 'failed')
      ) {
        await restoreOrderStock(data.id)
      }
    } else if (data.trackingNumber !== undefined) {
      await db
        .update(order)
        .set({ trackingNumber: data.trackingNumber })
        .where(eq(order.id, data.id))
    }
    return { id: data.id, status: data.status }
  })

export const refundOrder = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const [existing] = await db.select().from(order).where(eq(order.id, data.id)).limit(1)
    if (!existing) throw new Error('Order not found.')
    if (!(PAID_STATUSES as readonly string[]).includes(existing.status)) {
      throw new Error('Only paid orders can be refunded.')
    }
    if (existing.paypalCaptureId) {
      await refundPaypalCapture(
        existing.paypalCaptureId,
        existing.currency === 'USD'
          ? undefined
          : { value: (existing.totalCents / 100).toFixed(2), currencyCode: existing.currency },
      )
    }
    const updated = await db
      .update(order)
      .set({ status: 'refunded', refundedAt: new Date().toISOString() })
      .where(and(eq(order.id, data.id), inArray(order.status, [...PAID_STATUSES])))
      .returning({ id: order.id })
    if (updated.length === 0) throw new Error('Order status changed elsewhere. Reload and retry.')
    await restoreOrderStock(data.id)
    if (existing.couponCode) {
      await db
        .update(coupon)
        .set({ usageCount: sql`max(0, ${coupon.usageCount} - 1)` })
        .where(eq(coupon.code, existing.couponCode))
    }
    return { id: data.id, status: 'refunded' as const }
  })
