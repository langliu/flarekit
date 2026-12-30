import { getCookie } from '@tanstack/react-start/server'
import { eq } from 'void/db'
import { db } from 'void/db'

import { setting } from '#/db/schema'
import { type CurrencyRates, DEFAULT_RATES, isCurrencyCode, normalizeRates } from '#/lib/currency'
import { type Locale, isLocale } from '#/lib/i18n'

export async function getRates(): Promise<CurrencyRates> {
  const [row] = await db.select().from(setting).where(eq(setting.key, 'currency_rates')).limit(1)
  if (!row) return { ...DEFAULT_RATES }
  try {
    return normalizeRates(JSON.parse(row.value))
  } catch {
    return { ...DEFAULT_RATES }
  }
}

export type ShopSettings = {
  // Flat shipping fee in USD cents, applied once per order.
  flatShippingUsdCents: number
  // Percentage applied to (subtotal - discount + shipping).
  taxRatePercent: number
}

export const DEFAULT_SHOP_SETTINGS: ShopSettings = { flatShippingUsdCents: 0, taxRatePercent: 0 }

export async function getShopSettings(): Promise<ShopSettings> {
  const [row] = await db.select().from(setting).where(eq(setting.key, 'shop_settings')).limit(1)
  if (!row) return { ...DEFAULT_SHOP_SETTINGS }
  try {
    const parsed = JSON.parse(row.value) as Partial<ShopSettings>
    return {
      flatShippingUsdCents:
        typeof parsed.flatShippingUsdCents === 'number' && parsed.flatShippingUsdCents >= 0
          ? Math.round(parsed.flatShippingUsdCents)
          : 0,
      taxRatePercent:
        typeof parsed.taxRatePercent === 'number' && parsed.taxRatePercent >= 0
          ? parsed.taxRatePercent
          : 0,
    }
  } catch {
    return { ...DEFAULT_SHOP_SETTINGS }
  }
}

export type ServerPrefs = {
  locale: Locale
  currency: string
  rates: CurrencyRates
  flatShippingUsdCents: number
  taxRatePercent: number
}

export async function getServerPrefs(): Promise<ServerPrefs> {
  const localeCookie = getCookie('locale')
  const currencyCookie = getCookie('currency')
  const shop = await getShopSettings()
  return {
    locale: isLocale(localeCookie) ? localeCookie : 'en',
    currency: isCurrencyCode(currencyCookie) ? currencyCookie : 'USD',
    rates: await getRates(),
    ...shop,
  }
}
