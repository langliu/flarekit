import { z } from 'zod'

export const addressFieldsSchema = z.object({
  fullName: z.string().trim().min(1).max(120),
  line1: z.string().trim().min(1).max(200),
  line2: z.string().trim().max(200).default(''),
  city: z.string().trim().min(1).max(120),
  region: z.string().trim().max(120).default(''),
  postalCode: z.string().trim().max(40).default(''),
  country: z.string().trim().min(1).max(80),
})

export type AddressFields = z.infer<typeof addressFieldsSchema>

export function formatAddress(fields: AddressFields): string {
  return [
    fields.fullName,
    fields.line1,
    fields.line2,
    [fields.city, fields.region, fields.postalCode].filter(Boolean).join(', '),
    fields.country,
  ]
    .filter(Boolean)
    .join('\n')
}

export const EMPTY_ADDRESS: AddressFields = {
  fullName: '',
  line1: '',
  line2: '',
  city: '',
  region: '',
  postalCode: '',
  country: '',
}
