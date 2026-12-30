import { createServerFn } from '@tanstack/react-start'
import { asc, eq } from 'void/db'
import { and } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { page } from '#/db/schema'

export const fetchPublicPage = createServerFn({ method: 'GET' })
  .validator(z.object({ slug: z.string().min(1) }))
  .handler(async ({ data }) => {
    const [row] = await db
      .select({
        slug: page.slug,
        titleEn: page.titleEn,
        titleZh: page.titleZh,
        bodyEn: page.bodyEn,
        bodyZh: page.bodyZh,
      })
      .from(page)
      .where(and(eq(page.slug, data.slug), eq(page.published, true)))
      .limit(1)
    return row ?? null
  })

export const fetchFooterPages = createServerFn({ method: 'GET' }).handler(async () => {
  return db
    .select({ slug: page.slug, titleEn: page.titleEn, titleZh: page.titleZh })
    .from(page)
    .where(eq(page.published, true))
    .orderBy(asc(page.slug))
})
