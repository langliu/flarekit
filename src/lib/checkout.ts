import { order, orderItem, productVariant } from '@schema'
import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { and, asc, desc, eq, inArray, sql, type BatchItem } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { cartItemsSchema } from './cart'
import { resolveCart } from './cart-server'
import { applyCouponRule } from './coupon-server'
import { sendOrderConfirmationEmail } from './email'
import { capturePaypalOrder, createPaypalOrder } from './paypal'
import { getServerPrefs } from './prefs-server'
import { requireUser, withSession } from './session'
import { SITE_NAME } from './site'

type SqliteBatch = [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]]

export const createPaypalCheckout = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ items: cartItemsSchema, couponCode: z.string().trim().max(50).optional() }))
  .handler(async ({ data, context }) => {
    const session = requireUser(context.session)
    const prefs = await getServerPrefs()
    const summary = await resolveCart(data.items, prefs)
    if (summary.lines.length === 0) throw new Error('Your cart is empty.')
    if (summary.lines.length !== data.items.length) {
      throw new Error('Some items in your cart are no longer available.')
    }
    for (const line of summary.lines) {
      if (line.quantity > line.stock) {
        throw new Error(`Only ${line.stock} left in stock for "${line.productName}".`)
      }
    }

    const applied = data.couponCode
      ? await applyCouponRule(
          data.couponCode,
          summary.subtotalBaseCents,
          summary.subtotalCents,
          prefs,
        )
      : null
    const discountCents = applied?.discountCents ?? 0
    const totalCents = summary.subtotalCents - discountCents
    if (totalCents <= 0) throw new Error('Order total must be greater than zero.')

    const origin = new URL(getRequest().url).origin
    const id = crypto.randomUUID()
    // shortcut: no webhook and no coupon usage limits; add both before running multiple workers.
    const paypal = await createPaypalOrder({
      amountCents: totalCents,
      currency: prefs.currency,
      referenceId: id,
      description: `${SITE_NAME} order`,
      returnUrl: `${origin}/checkout/success`,
      cancelUrl: `${origin}/cart`,
    })

    const statements: BatchItem<'sqlite'>[] = [
      db.insert(order).values({
        id,
        userId: session.user.id,
        email: session.user.email,
        status: 'pending',
        currency: prefs.currency,
        subtotalCents: summary.subtotalCents,
        discountCents,
        couponCode: applied?.code ?? null,
        totalCents,
        paypalOrderId: paypal.id,
        createdAt: new Date().toISOString(),
      }),
      ...summary.lines.map((line) =>
        db.insert(orderItem).values({
          id: crypto.randomUUID(),
          orderId: id,
          variantId: line.variantId,
          productName: line.productName,
          productSlug: line.productSlug,
          variantName: line.variantName,
          sku: line.sku,
          unitPriceCents: line.unitPriceCents,
          quantity: line.quantity,
          lineTotalCents: line.lineTotalCents,
        }),
      ),
    ]
    await db.batch(statements as SqliteBatch)
    return { orderId: id, approveUrl: paypal.approveUrl }
  })

export const capturePaypalPayment = createServerFn({ method: 'POST' })
  .validator(z.object({ token: z.string().min(1) }))
  .handler(async ({ data }) => {
    const [existing] = await db
      .select()
      .from(order)
      .where(eq(order.paypalOrderId, data.token))
      .limit(1)
    if (!existing) throw new Error('No order matches this payment.')

    const items = await db
      .select()
      .from(orderItem)
      .where(eq(orderItem.orderId, existing.id))
      .orderBy(asc(orderItem.sku))

    if (existing.status === 'pending') {
      const capture = await capturePaypalOrder(data.token)
      if (capture.status !== 'COMPLETED') {
        await db.update(order).set({ status: 'failed' }).where(eq(order.id, existing.id))
        throw new Error(`Payment was not completed (${capture.status}).`)
      }
      // shortcut: stock is decremented only when the buyer returns from PayPal; add a webhook + reservation before running multiple workers.
      await db.batch([
        db
          .update(order)
          .set({
            status: 'paid',
            paypalCaptureId: capture.captureId,
            email: existing.email ?? capture.email,
            shippingAddress: capture.shippingAddress,
            paidAt: new Date().toISOString(),
          })
          .where(eq(order.id, existing.id)),
        ...items
          .filter((item) => item.variantId)
          .map((item) =>
            db
              .update(productVariant)
              .set({ stock: sql`max(0, ${productVariant.stock} - ${item.quantity})` })
              .where(eq(productVariant.id, item.variantId as string)),
          ),
      ] as SqliteBatch)
      await sendOrderConfirmationEmail({
        to: existing.email ?? capture.email,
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
    }

    const [current] = await db.select().from(order).where(eq(order.id, existing.id)).limit(1)
    return {
      orderId: existing.id,
      status: current?.status ?? existing.status,
      totalCents: existing.totalCents,
      currency: existing.currency,
      lines: items.map((item) => ({
        productName: item.productName,
        productSlug: item.productSlug,
        variantName: item.variantName,
        quantity: item.quantity,
        lineTotalCents: item.lineTotalCents,
      })),
    }
  })

export const fetchMyOrder = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const session = requireUser(context.session)
    const [row] = await db
      .select()
      .from(order)
      .where(and(eq(order.id, data.id), eq(order.userId, session.user.id)))
      .limit(1)
    if (!row) return null
    const items = await db
      .select()
      .from(orderItem)
      .where(eq(orderItem.orderId, row.id))
      .orderBy(asc(orderItem.sku))
    return { ...row, items }
  })

export const fetchMyOrders = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => {
    const session = requireUser(context.session)
    const orders = await db
      .select({
        id: order.id,
        status: order.status,
        totalCents: order.totalCents,
        currency: order.currency,
        createdAt: order.createdAt,
        paidAt: order.paidAt,
        paypalOrderId: order.paypalOrderId,
      })
      .from(order)
      .where(eq(order.userId, session.user.id))
      .orderBy(desc(order.createdAt))
    const items = orders.length
      ? await db
          .select({
            orderId: orderItem.orderId,
            productName: orderItem.productName,
            productSlug: orderItem.productSlug,
            variantName: orderItem.variantName,
            quantity: orderItem.quantity,
          })
          .from(orderItem)
          .where(
            inArray(
              orderItem.orderId,
              orders.map((row) => row.id),
            ),
          )
      : []
    return orders.map((row) => ({
      ...row,
      items: items
        .filter((item) => item.orderId === row.id)
        .map(({ orderId: _orderId, ...item }) => item),
    }))
  })
