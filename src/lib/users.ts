import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'

import { getAuth } from '#/lib/auth'
import { requireAdmin, withSession } from '#/lib/session'

export const fetchUsers = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => {
    requireAdmin(context.session)
    const request = getRequest()
    const result = await getAuth(request).api.listUsers({
      headers: request.headers,
      query: {},
    })
    return result.users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role ?? 'user',
    }))
  })
