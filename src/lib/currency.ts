export const CURRENCY_CODES = ['USD', 'CNY', 'EUR', 'GBP', 'JPY'] as const
export type CurrencyCode = (typeof CURRENCY_CODES)[number]

export const BASE_CURRENCY: CurrencyCode = 'USD'

// Rates are "1 USD = rate units of this currency"; product prices are stored in USD cents.
export const DEFAULT_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  CNY: 7.2,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 149,
}

export type CurrencyRates = Record<CurrencyCode, number>

export function isCurrencyCode(value: string | undefined): value is CurrencyCode {
  return CURRENCY_CODES.includes(value as CurrencyCode)
}

export function normalizeRates(raw: unknown): CurrencyRates {
  const rates = { ...DEFAULT_RATES }
  if (raw && typeof raw === 'object') {
    for (const code of CURRENCY_CODES) {
      const value = (raw as Record<string, unknown>)[code]
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) rates[code] = value
    }
  }
  rates.USD = 1
  return rates
}

const digitCache = new Map<string, number>()

export function currencyDigits(code: string): number {
  let digits = digitCache.get(code)
  if (digits === undefined) {
    digits = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions()
      .maximumFractionDigits
    digitCache.set(code, digits ?? 2)
  }
  return digits ?? 2
}

// Convert an amount stored in USD cents into minor units of `currency`.
export function convertCents(usdCents: number, currency: string, rates: CurrencyRates): number {
  const rate = rates[currency as CurrencyCode] ?? 1
  return Math.round(usdCents * rate * 10 ** (currencyDigits(currency) - 2))
}
