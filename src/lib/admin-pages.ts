import { createServerFn } from '@tanstack/react-start'
import { asc, eq, ne } from 'void/db'
import { and } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { page } from '#/db/schema'
import { type PageInput, pageInputSchema } from '#/lib/page-input'
import { requireAdmin, withSession } from '#/lib/session'

export const fetchAdminPages = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => {
    requireAdmin(context.session)
    return db
      .select({
        id: page.id,
        slug: page.slug,
        titleEn: page.titleEn,
        published: page.published,
        updatedAt: page.updatedAt,
      })
      .from(page)
      .orderBy(asc(page.slug))
  })

export const fetchAdminPage = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const [row] = await db.select().from(page).where(eq(page.id, data.id)).limit(1)
    if (!row) return null
    return {
      id: row.id,
      slug: row.slug,
      titleEn: row.titleEn,
      titleZh: row.titleZh,
      bodyEn: row.bodyEn,
      bodyZh: row.bodyZh,
      published: row.published,
    }
  })

export const savePage = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(pageInputSchema)
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const input: PageInput = data
    const duplicate = await db
      .select({ id: page.id })
      .from(page)
      .where(
        input.id
          ? and(eq(page.slug, input.slug), ne(page.id, input.id))
          : eq(page.slug, input.slug),
      )
      .limit(1)
    if (duplicate.length > 0) throw new Error('admin.error.pageSlugTaken')
    const now = new Date().toISOString()
    if (input.id) {
      await db
        .update(page)
        .set({
          slug: input.slug,
          titleEn: input.titleEn,
          titleZh: input.titleZh,
          bodyEn: input.bodyEn,
          bodyZh: input.bodyZh,
          published: input.published,
          updatedAt: now,
        })
        .where(eq(page.id, input.id))
      return { id: input.id }
    }
    const id = crypto.randomUUID()
    await db.insert(page).values({
      id,
      slug: input.slug,
      titleEn: input.titleEn,
      titleZh: input.titleZh,
      bodyEn: input.bodyEn,
      bodyZh: input.bodyZh,
      published: input.published,
      updatedAt: now,
    })
    return { id }
  })

export const deletePage = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    await db.delete(page).where(eq(page.id, data.id))
  })
