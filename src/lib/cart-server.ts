import { product, productImage, productVariant } from '@schema'
import { and, asc, eq, inArray } from 'void/db'
import { db } from 'void/db'

import type { CartItem, CartLine, CartSummary } from './cart-types'

// Server-side source of truth for prices and stock; the browser cart only stores ids and quantities.
export async function resolveCart(items: CartItem[]): Promise<CartSummary> {
  if (items.length === 0) return { lines: [], subtotalCents: 0, itemCount: 0 }
  const variantIds = items.map((item) => item.variantId)
  const rows = await db
    .select({
      variantId: productVariant.id,
      variantName: productVariant.name,
      sku: productVariant.sku,
      priceCents: productVariant.priceCents,
      stock: productVariant.stock,
      productName: product.nameEn,
      productSlug: product.slug,
      productId: product.id,
      productPriceCents: product.priceCents,
    })
    .from(productVariant)
    .innerJoin(product, eq(productVariant.productId, product.id))
    .where(and(inArray(productVariant.id, variantIds), eq(product.status, 'active')))

  const productIds = [...new Set(rows.map((row) => row.productId))]
  const images = productIds.length
    ? await db
        .select({ productId: productImage.productId, url: productImage.url })
        .from(productImage)
        .where(inArray(productImage.productId, productIds))
        .orderBy(asc(productImage.position))
    : []
  const imageByProduct = new Map<string, string>()
  for (const image of images) {
    if (!imageByProduct.has(image.productId)) imageByProduct.set(image.productId, image.url)
  }

  const rowByVariant = new Map(rows.map((row) => [row.variantId, row]))
  const lines: CartLine[] = []
  for (const item of items) {
    const row = rowByVariant.get(item.variantId)
    // Missing/unavailable variants are dropped so the displayed total matches what checkout can order.
    if (!row) continue
    const unitPriceCents = row.priceCents ?? row.productPriceCents
    lines.push({
      variantId: row.variantId,
      productName: row.productName,
      productSlug: row.productSlug,
      variantName: row.variantName,
      sku: row.sku,
      unitPriceCents,
      quantity: item.quantity,
      stock: row.stock,
      lineTotalCents: unitPriceCents * item.quantity,
      imageUrl: imageByProduct.get(row.productId) ?? null,
    })
  }
  const subtotalCents = lines.reduce((total, line) => total + line.lineTotalCents, 0)
  return {
    lines,
    subtotalCents,
    itemCount: lines.reduce((total, line) => total + line.quantity, 0),
  }
}
