import { createMiddleware, createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { env } from 'void/env'

import { adminAccess, canOpenAdmin } from '#/lib/admin-host'
import { getAuth, isAdmin } from '#/lib/auth'

export type Session = {
  user: { id: string; name: string; email: string; image: string | null }
  isAdmin: boolean
  // Absolute when the panel lives on ADMIN_HOST; `onAdminHost` tells whether this request came in there.
  adminUrl: string | null
  onAdminHost: boolean
}

// Attach to every server function that needs to know who is calling.
export const withSession = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const request = getRequest()
  const result = await getAuth(request).api.getSession({
    headers: request.headers,
    asResponse: false,
  })
  const user = result?.user
  return next({
    context: {
      session: user
        ? {
            user: { id: user.id, name: user.name, email: user.email, image: user.image ?? null },
            isAdmin: isAdmin(user.role),
            ...adminAccess(request.url, env.ADMIN_HOST),
          }
        : null,
    },
  })
})

// For route guards (navigation UX only). Guards do not protect data:
// server functions must use `withSession` and call requireUser/requireAdmin.
export const fetchSession = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => context.session)

export function requireUser(session: Session | null): Session {
  if (!session) throw new Error('UNAUTHORIZED')
  return session
}

export function requireAdmin(session: Session | null): Session {
  if (!session || !canOpenAdmin(session)) throw new Error('FORBIDDEN')
  return session
}
