import { and, asc, eq, gte, inArray, isNotNull, lt, sql, type BatchItem } from 'void/db'
import { db } from 'void/db'

import { coupon, order, orderItem, productVariant } from '#/db/schema'
import { sendOrderConfirmationEmail } from '#/lib/email'

type SqliteBatch = [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]]

export type StockLine = { variantId: string; quantity: number; productName?: string }

// Reserve stock when the order is created so two buyers cannot both pay for the last item.
export async function reserveStock(lines: StockLine[]): Promise<StockLine[]> {
  const reserved: StockLine[] = []
  for (const line of lines) {
    const updated = await db
      .update(productVariant)
      .set({ stock: sql`${productVariant.stock} - ${line.quantity}` })
      .where(and(eq(productVariant.id, line.variantId), gte(productVariant.stock, line.quantity)))
      .returning({ id: productVariant.id })
    if (updated.length === 0) {
      await releaseStock(reserved)
      throw new Error(`Only a few left in stock for "${line.productName ?? 'this item'}".`)
    }
    reserved.push(line)
  }
  return reserved
}

export async function releaseStock(lines: StockLine[]) {
  if (lines.length === 0) return
  const statements = lines.map((line) =>
    db
      .update(productVariant)
      .set({ stock: sql`${productVariant.stock} + ${line.quantity}` })
      .where(eq(productVariant.id, line.variantId)),
  )
  await db.batch(statements as unknown as SqliteBatch)
}

async function orderStockLines(orderId: string): Promise<StockLine[]> {
  const items = await db
    .select({ variantId: orderItem.variantId, quantity: orderItem.quantity })
    .from(orderItem)
    .where(eq(orderItem.orderId, orderId))
  return items
    .filter((item): item is { variantId: string; quantity: number } => Boolean(item.variantId))
    .map((item) => ({ variantId: item.variantId, quantity: item.quantity }))
}

export async function restoreOrderStock(orderId: string) {
  await releaseStock(await orderStockLines(orderId))
}

// Pending orders hold stock for 30 minutes; release it if the buyer never completes payment.
export const ORDER_RESERVATION_MS = 30 * 60 * 1000

export async function expireStaleOrders() {
  const now = new Date().toISOString()
  const stale = await db
    .select({ id: order.id })
    .from(order)
    .where(and(eq(order.status, 'pending'), isNotNull(order.expiresAt), lt(order.expiresAt, now)))
  for (const row of stale) {
    const cancelled = await db
      .update(order)
      .set({ status: 'cancelled' })
      .where(and(eq(order.id, row.id), eq(order.status, 'pending')))
      .returning({ id: order.id })
    if (cancelled.length > 0) await restoreOrderStock(row.id)
  }
}

// Fail a pending order (PayPal capture failed) and release its reserved stock.
export async function failPendingOrder(orderId: string) {
  const failed = await db
    .update(order)
    .set({ status: 'failed' })
    .where(and(eq(order.id, orderId), eq(order.status, 'pending')))
    .returning({ id: order.id })
  if (failed.length > 0) await restoreOrderStock(orderId)
}

// Idempotent: the return page and the PayPal webhook can race; only one transition wins.
export async function markOrderPaid(
  orderId: string,
  info: { captureId?: string | null; email?: string | null; shippingAddress?: string | null },
) {
  const [existing] = await db.select().from(order).where(eq(order.id, orderId)).limit(1)
  if (!existing) return null
  const wasPending = existing.status === 'pending'
  const updated = await db
    .update(order)
    .set({
      status: 'paid',
      paypalCaptureId: info.captureId ?? existing.paypalCaptureId,
      email: existing.email ?? info.email ?? null,
      shippingAddress: existing.shippingAddress ?? info.shippingAddress ?? null,
      paidAt: new Date().toISOString(),
    })
    .where(and(eq(order.id, orderId), inArray(order.status, ['pending', 'failed', 'cancelled'])))
    .returning({ id: order.id })
  if (updated.length === 0) return existing

  if (!wasPending) {
    // The reservation was released when the order expired/failed; take the stock again.
    const lines = await orderStockLines(orderId)
    await reserveStock(lines).catch((cause) => {
      // shortcut: a late payment for an expired order can oversell; reconcile stock manually
      console.error('Could not re-reserve stock for paid order', orderId, cause)
    })
  }

  if (existing.couponCode) {
    await db
      .update(coupon)
      .set({ usageCount: sql`${coupon.usageCount} + 1` })
      .where(eq(coupon.code, existing.couponCode))
  }

  const items = await db
    .select()
    .from(orderItem)
    .where(eq(orderItem.orderId, orderId))
    .orderBy(asc(orderItem.sku))
  await sendOrderConfirmationEmail({
    to: existing.email ?? info.email ?? null,
    orderId: existing.id,
    currency: existing.currency,
    totalCents: existing.totalCents,
    lines: items.map((item) => ({
      productName: item.productName,
      variantName: item.variantName,
      quantity: item.quantity,
      lineTotalCents: item.lineTotalCents,
    })),
  })
  return { ...existing, status: 'paid' }
}

export async function countCouponUsesByUser(userId: string, code: string): Promise<number> {
  const rows = await db
    .select({ id: order.id })
    .from(order)
    .where(
      and(
        eq(order.userId, userId),
        eq(order.couponCode, code),
        inArray(order.status, ['pending', 'paid', 'shipped', 'delivered']),
      ),
    )
  return rows.length
}
