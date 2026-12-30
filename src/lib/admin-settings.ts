import { createServerFn } from '@tanstack/react-start'
import { eq } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { setting } from '#/db/schema'
import { CURRENCY_CODES } from '#/lib/currency'
import { getRates, getShopSettings } from '#/lib/prefs-server'
import { requireAdmin, withSession } from '#/lib/session'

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
    return {
      rates: await getRates(),
      currencyCodes: CURRENCY_CODES,
      shop: await getShopSettings(),
    }
  })

const shopSettingsInputSchema = z.object({
  flatShippingUsdCents: z.number().int().min(0).max(1_000_000),
  taxRatePercent: z.number().min(0).max(100),
})

export const saveShopSettings = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(shopSettingsInputSchema)
  .handler(async ({ data, context }) => {
    requireAdmin(context.session)
    const value = JSON.stringify(data)
    const [existing] = await db
      .select({ key: setting.key })
      .from(setting)
      .where(eq(setting.key, 'shop_settings'))
      .limit(1)
    if (existing) {
      await db.update(setting).set({ value }).where(eq(setting.key, 'shop_settings'))
    } else {
      await db.insert(setting).values({ key: 'shop_settings', value })
    }
    return getShopSettings()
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
