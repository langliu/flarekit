import { createFileRoute } from '@tanstack/react-router'
import { storage } from 'void/storage'

export const Route = createFileRoute('/api/files/$')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const key = params._splat
        if (!key || !key.startsWith('products/')) {
          return new Response('Not found', { status: 404 })
        }
        const object = await storage.get(key)
        if (!object) return new Response('Not found', { status: 404 })
        const headers = new Headers()
        object.writeHttpMetadata(headers)
        headers.set('etag', object.httpEtag)
        headers.set('Cache-Control', 'public, max-age=31536000, immutable')
        headers.set('X-Content-Type-Options', 'nosniff')
        return new Response(object.body, { headers })
      },
    },
  },
})
