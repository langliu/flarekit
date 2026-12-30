import { createServerFn } from '@tanstack/react-start'
import { and, asc, count, desc, eq, inArray, like, or } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { category, product, productImage, productVariant } from '#/db/schema'
import { CATALOG_PAGE_SIZE, PRODUCT_SORTS, type ProductSort } from '#/lib/catalog-shared'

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

type ProductQuery = {
  categorySlug?: string
  featured?: boolean
  search?: string
  sort?: ProductSort
  page?: number
  pageSize?: number
}

async function selectProducts(options: ProductQuery): Promise<{
  items: ProductCardData[]
  total: number
}> {
  const filters = [eq(product.status, 'active')]
  if (options.categorySlug) filters.push(eq(category.slug, options.categorySlug))
  if (options.featured) filters.push(eq(product.featured, true))
  const term = options.search?.trim().replace(/[%_]/g, '')
  if (term) {
    const pattern = `%${term}%`
    filters.push(
      or(
        like(product.nameEn, pattern),
        like(product.nameZh, pattern),
        like(product.descriptionEn, pattern),
      )!,
    )
  }
  const where = and(...filters)
  const sort = options.sort ?? 'newest'
  const pageSize = options.pageSize ?? CATALOG_PAGE_SIZE
  const page = Math.max(1, Math.trunc(options.page ?? 1))
  const orderBy =
    sort === 'price-asc'
      ? [asc(product.priceCents), asc(product.id)]
      : sort === 'price-desc'
        ? [desc(product.priceCents), desc(product.id)]
        : sort === 'name'
          ? [asc(product.nameEn), asc(product.id)]
          : [desc(product.createdAt), desc(product.id)]

  const [{ total }] = await db
    .select({ total: count(product.id) })
    .from(product)
    .innerJoin(category, eq(product.categoryId, category.id))
    .where(where)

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
    .where(where)
    .orderBy(...orderBy)
    .limit(pageSize)
    .offset((page - 1) * pageSize)

  if (rows.length === 0) return { items: [], total }

  const ids = rows.map((row) => row.id)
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

  return {
    total,
    items: rows.map((row) => ({
      ...row,
      imageUrl: firstImage.get(row.id)?.url ?? null,
      imageAlt: firstImage.get(row.id)?.alt ?? row.nameEn,
    })),
  }
}

export const fetchHome = createServerFn({ method: 'GET' }).handler(async () => {
  const [categories, featured] = await Promise.all([
    selectCategories(),
    selectProducts({ featured: true }),
  ])
  return { categories, featured: featured.items }
})

export const fetchProducts = createServerFn({ method: 'GET' })
  .validator(
    z.object({
      categorySlug: z.string().optional(),
      search: z.string().optional(),
      sort: z.enum(PRODUCT_SORTS).optional(),
      page: z.number().int().min(1).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const [categories, result] = await Promise.all([
      selectCategories(),
      selectProducts({
        categorySlug: data.categorySlug,
        search: data.search,
        sort: data.sort,
        page: data.page,
      }),
    ])
    return {
      categories,
      items: result.items,
      total: result.total,
      page: Math.max(1, data.page ?? 1),
      pageSize: CATALOG_PAGE_SIZE,
      sort: data.sort ?? 'newest',
      search: data.search ?? '',
    }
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

    const [images, variants, relatedResult] = await Promise.all([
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
      selectProducts({ categorySlug: row.categorySlug, pageSize: 5 }),
    ])

    return {
      ...row,
      images,
      variants,
      related: relatedResult.items.filter((item) => item.id !== row.id).slice(0, 4),
    }
  })
