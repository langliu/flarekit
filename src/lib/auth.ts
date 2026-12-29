import * as schema from '@schema'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { admin } from 'better-auth/plugins'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { db } from 'void/db'
import { env } from 'void/env'

import { sendAuthEmail } from './email'
import { SITE_NAME } from './site'

// Built per request: env is only readable inside a request, and baseURL follows
// the request origin so it is correct on preview and production domains too.
export function getAuth(request: Request) {
  return betterAuth({
    baseURL: new URL(request.url).origin,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: 'sqlite', schema }),
    emailAndPassword: {
      enabled: true,
      sendResetPassword: async ({ user, url }) => {
        await sendAuthEmail({
          to: user.email,
          subject: `Reset your ${SITE_NAME} password`,
          text: `Open this link to choose a new password:\n${url}`,
        })
      },
    },
    emailVerification: {
      // shortcut: verification emails are sent but sign-in is not blocked until verified
      sendOnSignUp: true,
      sendVerificationEmail: async ({ user, url }) => {
        await sendAuthEmail({
          to: user.email,
          subject: `Verify your ${SITE_NAME} email`,
          text: `Open this link to verify your email:\n${url}`,
        })
      },
    },
    advanced: { ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] } },
    plugins: [admin(), tanstackStartCookies()],
  })
}

export type Auth = ReturnType<typeof getAuth>

// Roles are stored comma-joined when a user has several.
export function isAdmin(role: string | null | undefined) {
  return role?.split(',').includes('admin') ?? false
}
