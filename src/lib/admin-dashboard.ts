import { createServerFn } from '@tanstack/react-start'
import { asc, eq, inArray, lte, sql } from 'void/db'
import { db } from 'void/db'

import { order, product, productVariant, user } from '#/db/schema'
import { expireStaleOrders } from '#/lib/order-server'
import { requireAdmin, withSession } from '#/lib/session'

export const LOW_STOCK_THRESHOLD = 5

const PAID_STATUSES = ['paid', 'shipped', 'delivered'] as const

export const fetchAdminDashboard = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => {
    requireAdmin(context.session)
    await expireStaleOrders()
    const [statusRows, revenueRows, stockRows, customerRows] = await Promise.all([
      db
        .select({ status: order.status, count: sql<number>`count(*)` })
        .from(order)
        .groupBy(order.status),
      db
        .select({
          currency: order.currency,
          totalCents: sql<number>`coalesce(sum(${order.totalCents}), 0)`,
        })
        .from(order)
        .where(inArray(order.status, [...PAID_STATUSES]))
        .groupBy(order.currency),
      db
        .select({
          productId: product.id,
          productName: product.nameEn,
          variantName: productVariant.name,
          sku: productVariant.sku,
          stock: productVariant.stock,
        })
        .from(productVariant)
        .innerJoin(product, eq(productVariant.productId, product.id))
        .where(lte(productVariant.stock, LOW_STOCK_THRESHOLD))
        .orderBy(asc(productVariant.stock))
        .limit(20),
      db.select({ count: sql<number>`count(*)` }).from(user),
    ])
    return {
      lowStockThreshold: LOW_STOCK_THRESHOLD,
      statuses: statusRows.map((row) => ({ status: row.status, count: Number(row.count) })),
      revenue: revenueRows.map((row) => ({
        currency: row.currency,
        totalCents: Number(row.totalCents),
      })),
      lowStock: stockRows.map((row) => ({ ...row, stock: Number(row.stock) })),
      customers: Number(customerRows[0]?.count ?? 0),
    }
  })
