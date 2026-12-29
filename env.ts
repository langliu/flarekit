import { defineEnv, string } from 'void/env'

export default defineEnv({
  BETTER_AUTH_SECRET: string(),
  PAYPAL_CLIENT_ID: string().optional(),
  PAYPAL_CLIENT_SECRET: string().optional(),
  PAYPAL_API_BASE: string().default('https://api-m.sandbox.paypal.com'),
})
