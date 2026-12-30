import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { admin } from 'better-auth/plugins'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { db } from 'void/db'
import { env } from 'void/env'

import * as schema from '#/db/schema'
import { sendAuthEmail } from '#/lib/email'
import { SITE_NAME } from '#/lib/site'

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
    // shortcut: default in-memory storage is per-worker, so limits are best-effort until a shared store is wired
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      customRules: {
        '/sign-in/email': { window: 60, max: 10 },
        '/sign-up/email': { window: 60, max: 5 },
        '/request-password-reset': { window: 60, max: 5 },
      },
    },
    plugins: [admin(), tanstackStartCookies()],
  })
}

export type Auth = ReturnType<typeof getAuth>

// Roles are stored comma-joined when a user has several.
export function isAdmin(role: string | null | undefined) {
  return role?.split(',').includes('admin') ?? false
}
