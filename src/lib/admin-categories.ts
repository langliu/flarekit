import { category, product } from '@schema'
import { createServerFn } from '@tanstack/react-start'
import { and, asc, count, eq, ne } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { requireAdmin, withSession } from './session'

const categoryInputSchema = z.object({
  id: z.string().min(1).optional(),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug may only contain lowercase letters, numbers and dashes.',
    ),
  nameEn: z.string().trim().min(1).max(120),
  nameZh: z.string().trim().min(1).max(120),
  position: z.number().int().min(0).max(10_000),
})

export const fetchAdminCategories = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => {
    requireAdmin(context.session)
    return db
      .select({
        id: category.id,
        slug: category.slug,
        nameEn: category.nameEn,
        nameZh: category.nameZh,
        position: category.position,
        productCount: count(product.id),
      })
      .from(category)
      .leftJoin(product, eq(product.categoryId, category.id))
      .groupBy(category.id)
      .orderBy(asc(category.position), asc(category.id))
  })

export const saveCategory = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(categoryInputSchema)
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const slugFilters = [eq(category.slug, data.slug)]
    if (data.id) slugFilters.push(ne(category.id, data.id))
    const [duplicate] = await db
      .select({ id: category.id })
      .from(category)
      .where(and(...slugFilters))
      .limit(1)
    if (duplicate) throw new Error('Another category already uses this slug.')
    if (data.id) {
      const updated = await db
        .update(category)
        .set({ slug: data.slug, nameEn: data.nameEn, nameZh: data.nameZh, position: data.position })
        .where(eq(category.id, data.id))
        .returning({ id: category.id })
      if (updated.length === 0) throw new Error('Category not found.')
      return { id: data.id }
    }
    const id = crypto.randomUUID()
    await db.insert(category).values({
      id,
      slug: data.slug,
      nameEn: data.nameEn,
      nameZh: data.nameZh,
      position: data.position,
    })
    return { id }
  })

export const deleteCategory = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const [used] = await db
      .select({ id: product.id })
      .from(product)
      .where(eq(product.categoryId, data.id))
      .limit(1)
    if (used) throw new Error('Cannot delete a category that still has products.')
    const deleted = await db
      .delete(category)
      .where(eq(category.id, data.id))
      .returning({ id: category.id })
    if (deleted.length === 0) throw new Error('Category not found.')
    return { id: data.id }
  })
