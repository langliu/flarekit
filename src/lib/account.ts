import { account as authAccount, session as authSession, user } from '@schema'
import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { eq } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { getAuth } from './auth'
import { requireUser, withSession } from './session'

// Deletes the signed-in user after re-checking their password. Sessions and
// credentials go first; addresses cascade from the user row, orders keep their
// snapshot with user_id set null.
export const deleteAccount = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ password: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const session = requireUser(context.session)
    const request = getRequest()
    try {
      await getAuth(request).api.verifyPassword({
        headers: request.headers,
        body: { password: data.password },
      })
    } catch {
      throw new Error('Incorrect password.')
    }
    await db.delete(authSession).where(eq(authSession.userId, session.user.id))
    await db.delete(authAccount).where(eq(authAccount.userId, session.user.id))
    await db.delete(user).where(eq(user.id, session.user.id))
    return { ok: true }
  })
