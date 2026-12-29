import { setting } from '@schema'
import { createServerFn } from '@tanstack/react-start'
import { eq } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { CURRENCY_CODES } from './currency'
import { getRates } from './prefs-server'
import { requireAdmin, withSession } from './session'

const ratesInputSchema = z.object({
  CNY: z.number().positive().max(1_000_000),
  EUR: z.number().positive().max(1_000_000),
  GBP: z.number().positive().max(1_000_000),
  JPY: z.number().positive().max(1_000_000),
})

export const fetchSettings = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => {
    requireAdmin(context.session)
    return { rates: await getRates(), currencyCodes: CURRENCY_CODES }
  })

export const saveRates = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(ratesInputSchema)
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const value = JSON.stringify({ USD: 1, ...data })
    const [existing] = await db
      .select({ key: setting.key })
      .from(setting)
      .where(eq(setting.key, 'currency_rates'))
      .limit(1)
    if (existing) {
      await db.update(setting).set({ value }).where(eq(setting.key, 'currency_rates'))
    } else {
      await db.insert(setting).values({ key: 'currency_rates', value })
    }
    return getRates()
  })
