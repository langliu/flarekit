import { category, product, productImage, productVariant } from '@schema'
import { createServerFn } from '@tanstack/react-start'
import { and, asc, eq, inArray, notInArray, sql, type BatchItem } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { productInputSchema, type ProductCategoryOption } from './product-input'
import { requireAdmin, withSession } from './session'

export const fetchAdminProducts = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => {
    requireAdmin(context.session)
    const [rows, images, stocks] = await Promise.all([
      db
        .select({
          id: product.id,
          slug: product.slug,
          nameEn: product.nameEn,
          status: product.status,
          featured: product.featured,
          priceCents: product.priceCents,
          categoryNameEn: category.nameEn,
        })
        .from(product)
        .innerJoin(category, eq(product.categoryId, category.id))
        .orderBy(asc(product.createdAt), asc(product.id)),
      db
        .select({ productId: productImage.productId, url: productImage.url })
        .from(productImage)
        .orderBy(asc(productImage.position)),
      db
        .select({
          productId: productVariant.productId,
          stock: sql<number>`sum(${productVariant.stock})`,
        })
        .from(productVariant)
        .groupBy(productVariant.productId),
    ])

    const thumb = new Map<string, string>()
    for (const image of images) {
      if (!thumb.has(image.productId)) thumb.set(image.productId, image.url)
    }
    const stock = new Map(stocks.map((row) => [row.productId, Number(row.stock)]))

    return rows.map((row) => ({
      ...row,
      imageUrl: thumb.get(row.id) ?? null,
      stock: stock.get(row.id) ?? 0,
    }))
  })

export const fetchAdminProduct = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().nullable() }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const categories: ProductCategoryOption[] = await db
      .select({ id: category.id, nameEn: category.nameEn })
      .from(category)
      .orderBy(asc(category.position), asc(category.id))
    if (data.id === null) return { categories, product: null }

    const [row] = await db.select().from(product).where(eq(product.id, data.id)).limit(1)
    if (!row) return { categories, product: null }

    const [images, variants] = await Promise.all([
      db
        .select({ url: productImage.url })
        .from(productImage)
        .where(eq(productImage.productId, row.id))
        .orderBy(asc(productImage.position)),
      db
        .select({
          id: productVariant.id,
          name: productVariant.name,
          sku: productVariant.sku,
          priceCents: productVariant.priceCents,
          stock: productVariant.stock,
        })
        .from(productVariant)
        .where(eq(productVariant.productId, row.id))
        .orderBy(asc(productVariant.position)),
    ])

    return {
      categories,
      product: {
        id: row.id,
        slug: row.slug,
        categoryId: row.categoryId,
        status: row.status,
        featured: row.featured,
        priceCents: row.priceCents,
        compareAtCents: row.compareAtCents,
        nameEn: row.nameEn,
        nameZh: row.nameZh,
        descriptionEn: row.descriptionEn,
        descriptionZh: row.descriptionZh,
        images: images.map((image) => image.url),
        variants,
      },
    }
  })

export const saveProduct = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(productInputSchema)
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const now = new Date().toISOString()
    const id = data.id ?? crypto.randomUUID()

    const [slugOwner] = await db
      .select({ id: product.id })
      .from(product)
      .where(eq(product.slug, data.slug))
      .limit(1)
    if (slugOwner && slugOwner.id !== id)
      throw new Error('That slug is already used by another product.')

    const skus = data.variants.map((variant) => variant.sku)
    if (new Set(skus).size !== skus.length) throw new Error('Variant SKUs must be unique.')
    const skuOwners = await db
      .select({ productId: productVariant.productId, sku: productVariant.sku })
      .from(productVariant)
      .where(inArray(productVariant.sku, skus))
    const foreignSku = skuOwners.find((owner) => owner.productId !== id)
    if (foreignSku) throw new Error(`SKU "${foreignSku.sku}" is already used by another product.`)

    const fields = {
      slug: data.slug,
      categoryId: data.categoryId,
      status: data.status,
      featured: data.featured,
      priceCents: data.priceCents,
      compareAtCents: data.compareAtCents,
      nameEn: data.nameEn,
      nameZh: data.nameZh,
      descriptionEn: data.descriptionEn,
      descriptionZh: data.descriptionZh,
      updatedAt: now,
    }

    const statements: BatchItem<'sqlite'>[] = [
      data.id === null
        ? db.insert(product).values({ id, ...fields, createdAt: now })
        : db.update(product).set(fields).where(eq(product.id, id)),
      db.delete(productImage).where(eq(productImage.productId, id)),
      ...data.images.map((url, index) =>
        db.insert(productImage).values({
          id: crypto.randomUUID(),
          productId: id,
          url,
          alt: data.nameEn,
          position: index,
        }),
      ),
    ]

    const keptIds = data.variants.flatMap((variant) => (variant.id ? [variant.id] : []))
    statements.push(
      keptIds.length > 0
        ? db
            .delete(productVariant)
            .where(and(eq(productVariant.productId, id), notInArray(productVariant.id, keptIds)))
        : db.delete(productVariant).where(eq(productVariant.productId, id)),
    )

    data.variants.forEach((variant, index) => {
      const values = {
        name: variant.name,
        sku: variant.sku,
        priceCents: variant.priceCents,
        stock: variant.stock,
        position: index,
      }
      statements.push(
        variant.id
          ? db
              .update(productVariant)
              .set(values)
              .where(and(eq(productVariant.id, variant.id), eq(productVariant.productId, id)))
          : db.insert(productVariant).values({ id: crypto.randomUUID(), productId: id, ...values }),
      )
    })

    await db.batch(statements as [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]])
    return { id }
  })

export const deleteProduct = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    await db.batch([
      db.delete(productImage).where(eq(productImage.productId, data.id)),
      db.delete(productVariant).where(eq(productVariant.productId, data.id)),
      db.delete(product).where(eq(product.id, data.id)),
    ])
  })
