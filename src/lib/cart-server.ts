import { and, asc, eq, inArray } from 'void/db'
import { db } from 'void/db'

import { product, productImage, productVariant } from '#/db/schema'
import type { CartItem, CartLine, CartSummary } from '#/lib/cart-types'
import { convertCents } from '#/lib/currency'
import type { ServerPrefs } from '#/lib/prefs-server'

// Server-side source of truth for prices and stock; the browser cart only stores ids and quantities.
export async function resolveCart(items: CartItem[], prefs: ServerPrefs): Promise<CartSummary> {
  if (items.length === 0) {
    return {
      lines: [],
      currency: prefs.currency,
      subtotalCents: 0,
      subtotalBaseCents: 0,
      shippingCents: 0,
      taxRatePercent: prefs.taxRatePercent,
      itemCount: 0,
    }
  }
  const variantIds = items.map((item) => item.variantId)
  const rows = await db
    .select({
      variantId: productVariant.id,
      variantName: productVariant.name,
      sku: productVariant.sku,
      priceCents: productVariant.priceCents,
      stock: productVariant.stock,
      nameEn: product.nameEn,
      nameZh: product.nameZh,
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
  let subtotalBaseCents = 0
  for (const item of items) {
    const row = rowByVariant.get(item.variantId)
    // Missing/unavailable variants are dropped so the displayed total matches what checkout can order.
    if (!row) continue
    const baseUnitCents = row.priceCents ?? row.productPriceCents
    const unitPriceCents = convertCents(baseUnitCents, prefs.currency, prefs.rates)
    lines.push({
      variantId: row.variantId,
      productName: prefs.locale === 'zh' ? row.nameZh : row.nameEn,
      productSlug: row.productSlug,
      variantName: row.variantName,
      sku: row.sku,
      unitPriceCents,
      quantity: item.quantity,
      stock: row.stock,
      lineTotalCents: unitPriceCents * item.quantity,
      imageUrl: imageByProduct.get(row.productId) ?? null,
    })
    subtotalBaseCents += baseUnitCents * item.quantity
  }
  const subtotalCents = lines.reduce((total, line) => total + line.lineTotalCents, 0)
  return {
    lines,
    currency: prefs.currency,
    subtotalCents,
    subtotalBaseCents,
    shippingCents:
      lines.length > 0 ? convertCents(prefs.flatShippingUsdCents, prefs.currency, prefs.rates) : 0,
    taxRatePercent: prefs.taxRatePercent,
    itemCount: lines.reduce((total, line) => total + line.quantity, 0),
  }
}
