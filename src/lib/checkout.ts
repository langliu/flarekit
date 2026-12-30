import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { and, asc, desc, eq, inArray, type BatchItem } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { order, orderItem } from '#/db/schema'
import { addressFieldsSchema, formatAddress } from '#/lib/address'
import { saveUserAddress } from '#/lib/address-server'
import { cartItemsSchema } from '#/lib/cart'
import { resolveCart } from '#/lib/cart-server'
import { applyCouponRule } from '#/lib/coupon-server'
import {
  ORDER_RESERVATION_MS,
  expireStaleOrders,
  failPendingOrder,
  markOrderPaid,
  releaseStock,
  reserveStock,
} from '#/lib/order-server'
import { capturePaypalOrder, createPaypalOrder, getPaypalOrder } from '#/lib/paypal'
import { getServerPrefs } from '#/lib/prefs-server'
import { requireUser, withSession } from '#/lib/session'
import { SITE_NAME } from '#/lib/site'
import { computeOrderTotals } from '#/lib/totals'

type SqliteBatch = [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]]

export const createPaypalCheckout = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(
    z.object({
      items: cartItemsSchema,
      couponCode: z.string().trim().max(50).optional(),
      shippingAddress: addressFieldsSchema,
      email: z.string().trim().email().optional(),
      saveAddress: z.boolean().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const session = context.session
    const email = session?.user.email ?? data.email
    if (!email) throw new Error('Email is required for guest checkout.')
    await expireStaleOrders()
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
          session?.user.id,
        )
      : null
    const totals = computeOrderTotals({
      subtotalCents: summary.subtotalCents,
      discountCents: applied?.discountCents ?? 0,
      shippingCents: summary.shippingCents,
      taxRatePercent: summary.taxRatePercent,
    })
    const totalCents = totals.totalCents
    if (totalCents <= 0) throw new Error('Order total must be greater than zero.')
    if (session && data.saveAddress) {
      await saveUserAddress(session.user.id, data.shippingAddress, { isDefault: false })
    }

    const origin = new URL(getRequest().url).origin
    const id = crypto.randomUUID()
    const reserved = await reserveStock(
      summary.lines.map((line) => ({
        variantId: line.variantId,
        quantity: line.quantity,
        productName: line.productName,
      })),
    )

    const statements: BatchItem<'sqlite'>[] = [
      db.insert(order).values({
        id,
        userId: session?.user.id ?? null,
        email,
        status: 'pending',
        currency: prefs.currency,
        subtotalCents: totals.subtotalCents,
        discountCents: totals.discountCents,
        shippingCents: totals.shippingCents,
        taxCents: totals.taxCents,
        couponCode: applied?.code ?? null,
        totalCents: totals.totalCents,
        shippingAddress: formatAddress(data.shippingAddress),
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
    try {
      await db.batch(statements as SqliteBatch)
    } catch (cause) {
      await releaseStock(reserved)
      throw cause
    }

    let paypal: Awaited<ReturnType<typeof createPaypalOrder>>
    try {
      paypal = await createPaypalOrder({
        amountCents: totalCents,
        currency: prefs.currency,
        referenceId: id,
        description: `${SITE_NAME} order`,
        returnUrl: `${origin}/checkout/success`,
        cancelUrl: `${origin}/cart`,
      })
    } catch (cause) {
      await failPendingOrder(id)
      throw cause
    }
    await db
      .update(order)
      .set({
        paypalOrderId: paypal.id,
        expiresAt: new Date(Date.now() + ORDER_RESERVATION_MS).toISOString(),
      })
      .where(eq(order.id, id))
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
      let capture: Awaited<ReturnType<typeof capturePaypalOrder>>
      try {
        capture = await capturePaypalOrder(data.token)
      } catch (cause) {
        // The webhook may have captured it already; verify before failing the order.
        const details = await getPaypalOrder(data.token).catch(() => null)
        if (!details?.captureId) throw cause
        capture = { ...details, status: 'COMPLETED' }
      }
      if (capture.status !== 'COMPLETED') {
        await failPendingOrder(existing.id)
        throw new Error(`Payment was not completed (${capture.status}).`)
      }
      await markOrderPaid(existing.id, {
        captureId: capture.captureId,
        email: capture.email,
        shippingAddress: capture.shippingAddress,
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
