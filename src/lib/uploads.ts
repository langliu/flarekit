import { createServerFn } from '@tanstack/react-start'
import { storage } from 'void/storage'
import { z } from 'zod'

import { requireAdmin, withSession } from './session'

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'] as const
const EXT_BY_TYPE: Record<(typeof IMAGE_TYPES)[number], string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
}
const MAX_IMAGE_BYTES = 2 * 1024 * 1024

export const uploadProductImage = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(
    z.object({
      contentType: z.enum(IMAGE_TYPES),
      dataBase64: z.string().min(1),
    }),
  )
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const binary = atob(data.dataBase64)
    if (binary.length > MAX_IMAGE_BYTES) throw new Error('Image must be 2 MB or smaller.')
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
    const key = `products/${crypto.randomUUID()}.${EXT_BY_TYPE[data.contentType]}`
    await storage.put(key, bytes, { httpMetadata: { contentType: data.contentType } })
    return { url: `/api/files/${key}` }
  })
