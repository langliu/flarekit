import { order, orderItem } from '@schema'
import { createServerFn } from '@tanstack/react-start'
import { asc, desc, eq } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { requireAdmin, withSession } from './session'

export const ORDER_STATUSES = [
  'pending',
  'paid',
  'shipped',
  'delivered',
  'cancelled',
  'failed',
] as const

export const fetchAdminOrders = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => {
    requireAdmin(context.session)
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
  .validator(z.object({ id: z.string().min(1), status: z.enum(ORDER_STATUSES) }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    await db.update(order).set({ status: data.status }).where(eq(order.id, data.id))
    return { id: data.id, status: data.status }
  })
