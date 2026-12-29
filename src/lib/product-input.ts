import { z } from 'zod'

export const productInputSchema = z.object({
  id: z.string().nullable(),
  slug: z
    .string()
    .trim()
    .min(1)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes only'),
  categoryId: z.string().min(1),
  status: z.enum(['draft', 'active']),
  featured: z.boolean(),
  priceCents: z.number().int().nonnegative(),
  compareAtCents: z.number().int().nonnegative().nullable(),
  nameEn: z.string().trim().min(1),
  nameZh: z.string().trim().min(1),
  descriptionEn: z.string().trim(),
  descriptionZh: z.string().trim(),
  images: z.array(z.string().trim().min(1)),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1),
        sku: z.string().trim().min(1),
        priceCents: z.number().int().nonnegative().nullable(),
        stock: z.number().int().nonnegative(),
      }),
    )
    .min(1),
})

export type ProductInput = z.infer<typeof productInputSchema>
export type AdminVariantData = ProductInput['variants'][number]
export type ProductCategoryOption = { id: string; nameEn: string }

export type AdminProductData = {
  id: string
  slug: string
  categoryId: string
  status: 'draft' | 'active'
  featured: boolean
  priceCents: number
  compareAtCents: number | null
  nameEn: string
  nameZh: string
  descriptionEn: string
  descriptionZh: string
  images: string[]
  variants: AdminVariantData[]
}
