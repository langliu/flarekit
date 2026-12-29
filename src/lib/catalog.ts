import { category, product, productImage, productVariant } from '@schema'
import { createServerFn } from '@tanstack/react-start'
import { and, asc, count, eq, inArray } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

export type CategoryData = {
  id: string
  slug: string
  nameEn: string
  nameZh: string
  productCount: number
}

export type ProductCardData = {
  id: string
  slug: string
  nameEn: string
  nameZh: string
  priceCents: number
  compareAtCents: number | null
  categoryNameEn: string
  categoryNameZh: string
  imageUrl: string | null
  imageAlt: string
}

async function selectCategories(): Promise<CategoryData[]> {
  return db
    .select({
      id: category.id,
      slug: category.slug,
      nameEn: category.nameEn,
      nameZh: category.nameZh,
      productCount: count(product.id),
    })
    .from(category)
    .leftJoin(product, and(eq(product.categoryId, category.id), eq(product.status, 'active')))
    .groupBy(category.id)
    .orderBy(asc(category.position), asc(category.id))
}

async function selectProducts(options: {
  categorySlug?: string
  featured?: boolean
}): Promise<ProductCardData[]> {
  const filters = [eq(product.status, 'active')]
  if (options.categorySlug) filters.push(eq(category.slug, options.categorySlug))
  if (options.featured) filters.push(eq(product.featured, true))

  const rows = await db
    .select({
      id: product.id,
      slug: product.slug,
      nameEn: product.nameEn,
      nameZh: product.nameZh,
      priceCents: product.priceCents,
      compareAtCents: product.compareAtCents,
      categoryNameEn: category.nameEn,
      categoryNameZh: category.nameZh,
    })
    .from(product)
    .innerJoin(category, eq(product.categoryId, category.id))
    .where(and(...filters))
    .orderBy(asc(category.position), asc(product.createdAt), asc(product.id))

  if (rows.length === 0) return []

  const ids = rows.map((row) => row.id)
  // shortcut: all ids in one IN clause and no pagination; add limit/offset when the catalog outgrows D1's bind limit
  const images = await db
    .select({ productId: productImage.productId, url: productImage.url, alt: productImage.alt })
    .from(productImage)
    .where(inArray(productImage.productId, ids))
    .orderBy(asc(productImage.position))

  const firstImage = new Map<string, { url: string; alt: string }>()
  for (const image of images) {
    if (!firstImage.has(image.productId)) {
      firstImage.set(image.productId, { url: image.url, alt: image.alt })
    }
  }

  return rows.map((row) => ({
    ...row,
    imageUrl: firstImage.get(row.id)?.url ?? null,
    imageAlt: firstImage.get(row.id)?.alt ?? row.nameEn,
  }))
}

export const fetchHome = createServerFn({ method: 'GET' }).handler(async () => {
  const [categories, featured] = await Promise.all([
    selectCategories(),
    selectProducts({ featured: true }),
  ])
  return { categories, featured }
})

export const fetchProducts = createServerFn({ method: 'GET' })
  .validator(z.object({ categorySlug: z.string().optional() }))
  .handler(async ({ data }) => {
    const [categories, items] = await Promise.all([
      selectCategories(),
      selectProducts({ categorySlug: data.categorySlug }),
    ])
    return { categories, items }
  })

export const fetchProduct = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string() }))
  .handler(async ({ data }) => {
    const [row] = await db
      .select({
        id: product.id,
        slug: product.slug,
        nameEn: product.nameEn,
        nameZh: product.nameZh,
        descriptionEn: product.descriptionEn,
        descriptionZh: product.descriptionZh,
        priceCents: product.priceCents,
        compareAtCents: product.compareAtCents,
        categoryNameEn: category.nameEn,
        categoryNameZh: category.nameZh,
        categorySlug: category.slug,
      })
      .from(product)
      .innerJoin(category, eq(product.categoryId, category.id))
      .where(and(eq(product.slug, data.slug), eq(product.status, 'active')))
      .limit(1)

    if (!row) return null

    const [images, variants] = await Promise.all([
      db
        .select({ id: productImage.id, url: productImage.url, alt: productImage.alt })
        .from(productImage)
        .where(eq(productImage.productId, row.id))
        .orderBy(asc(productImage.position)),
      db
        .select({
          id: productVariant.id,
          name: productVariant.name,
          priceCents: productVariant.priceCents,
          stock: productVariant.stock,
        })
        .from(productVariant)
        .where(eq(productVariant.productId, row.id))
        .orderBy(asc(productVariant.position)),
    ])

    return { ...row, images, variants }
  })
