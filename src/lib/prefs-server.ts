import { setting } from '@schema'
import { getCookie } from '@tanstack/react-start/server'
import { eq } from 'void/db'
import { db } from 'void/db'

import { type CurrencyRates, DEFAULT_RATES, isCurrencyCode, normalizeRates } from './currency'
import { type Locale, isLocale } from './i18n'

export async function getRates(): Promise<CurrencyRates> {
  const [row] = await db.select().from(setting).where(eq(setting.key, 'currency_rates')).limit(1)
  if (!row) return { ...DEFAULT_RATES }
  try {
    return normalizeRates(JSON.parse(row.value))
  } catch {
    return { ...DEFAULT_RATES }
  }
}

export type ServerPrefs = {
  locale: Locale
  currency: string
  rates: CurrencyRates
}

export async function getServerPrefs(): Promise<ServerPrefs> {
  const localeCookie = getCookie('locale')
  const currencyCookie = getCookie('currency')
  return {
    locale: isLocale(localeCookie) ? localeCookie : 'en',
    currency: isCurrencyCode(currencyCookie) ? currencyCookie : 'USD',
    rates: await getRates(),
  }
}
