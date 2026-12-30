import { createServerFn } from '@tanstack/react-start'
import { and, asc, desc, eq } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { product, review } from '#/db/schema'
import { requireAdmin, requireUser, withSession } from '#/lib/session'

export const fetchProductReviews = createServerFn({ method: 'GET' })
  .validator(z.object({ productId: z.string().min(1) }))
  .handler(async ({ data }) => {
    return db
      .select({
        id: review.id,
        authorName: review.authorName,
        rating: review.rating,
        body: review.body,
        createdAt: review.createdAt,
      })
      .from(review)
      .where(and(eq(review.productId, data.productId), eq(review.approved, true)))
      .orderBy(desc(review.createdAt))
  })

export const submitReview = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(
    z.object({
      productId: z.string().min(1),
      rating: z.number().int().min(1).max(5),
      body: z.string().trim().min(3).max(1000),
    }),
  )
  .handler(async ({ data, context }) => {
    const session = requireUser(context.session)
    const [target] = await db
      .select({ id: product.id })
      .from(product)
      .where(and(eq(product.id, data.productId), eq(product.status, 'active')))
      .limit(1)
    if (!target) throw new Error('Product not found.')
    const [existing] = await db
      .select({ id: review.id })
      .from(review)
      .where(and(eq(review.productId, data.productId), eq(review.userId, session.user.id)))
      .limit(1)
    if (existing) throw new Error('You have already reviewed this product.')
    const id = crypto.randomUUID()
    await db.insert(review).values({
      id,
      productId: data.productId,
      userId: session.user.id,
      authorName: session.user.name,
      rating: data.rating,
      body: data.body,
      approved: false,
      createdAt: new Date().toISOString(),
    })
    return { id, pending: true }
  })

export const fetchAdminReviews = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => {
    requireAdmin(context.session)
    return db
      .select({
        id: review.id,
        productId: review.productId,
        productSlug: product.slug,
        productName: product.nameEn,
        authorName: review.authorName,
        rating: review.rating,
        body: review.body,
        approved: review.approved,
        createdAt: review.createdAt,
      })
      .from(review)
      .innerJoin(product, eq(review.productId, product.id))
      .orderBy(asc(review.approved), desc(review.createdAt))
  })

export const setReviewApproved = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1), approved: z.boolean() }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const updated = await db
      .update(review)
      .set({ approved: data.approved })
      .where(eq(review.id, data.id))
      .returning({ id: review.id })
    if (updated.length === 0) throw new Error('admin.error.reviewNotFound')
    return { id: data.id, approved: data.approved }
  })

export const deleteReview = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const deleted = await db
      .delete(review)
      .where(eq(review.id, data.id))
      .returning({ id: review.id })
    if (deleted.length === 0) throw new Error('admin.error.reviewNotFound')
    return { id: data.id }
  })
