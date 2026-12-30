import { describe, expect, it } from 'vite-plus/test'

import { convertCents, DEFAULT_RATES, isCurrencyCode, normalizeRates } from '#/lib/currency'

describe('currency', () => {
  it('recognizes supported currency codes', () => {
    expect(isCurrencyCode('CNY')).toBe(true)
    expect(isCurrencyCode('usd')).toBe(false)
    expect(isCurrencyCode(undefined)).toBe(false)
  })

  it('normalizes rates with defaults and USD pinned to 1', () => {
    expect(normalizeRates(null)).toEqual(DEFAULT_RATES)
    expect(normalizeRates({ CNY: 7, USD: 5, EUR: -1, GBP: 'x' })).toEqual({
      ...DEFAULT_RATES,
      CNY: 7,
    })
  })

  it('converts USD cents into currency minor units', () => {
    const rates = normalizeRates({ CNY: 7.2, JPY: 150, EUR: 0.9 })
    expect(convertCents(1000, 'USD', rates)).toBe(1000)
    expect(convertCents(1000, 'CNY', rates)).toBe(7200)
    expect(convertCents(1000, 'JPY', rates)).toBe(1500)
    expect(convertCents(999, 'EUR', rates)).toBe(899)
    expect(convertCents(1000, 'XXX', rates)).toBe(1000)
  })
})
