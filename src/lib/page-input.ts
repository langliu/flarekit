import { z } from 'zod'

export const pageInputSchema = z.object({
  id: z.string().nullable(),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.'),
  titleEn: z.string().trim().min(1).max(200),
  titleZh: z.string().trim().min(1).max(200),
  bodyEn: z.string().trim().min(1),
  bodyZh: z.string().trim().min(1),
  published: z.boolean(),
})

export type PageInput = z.infer<typeof pageInputSchema>

export type AdminPageData = PageInput & { id: string }
