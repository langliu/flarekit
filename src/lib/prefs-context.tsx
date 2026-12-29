import { createContext, useContext } from 'react'

import { type CurrencyRates, DEFAULT_RATES, convertCents } from './currency'
import { formatMoney } from './format'
import { type Locale, type MessageKey, translate } from './i18n'

export type Prefs = {
  locale: Locale
  currency: string
  rates: CurrencyRates
}

const defaultPrefs: Prefs = { locale: 'en', currency: 'USD', rates: { ...DEFAULT_RATES } }
const PrefsContext = createContext<Prefs>(defaultPrefs)

export function PrefsProvider({ value, children }: { value: Prefs; children: React.ReactNode }) {
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>
}

export function usePrefs(): Prefs {
  return useContext(PrefsContext)
}

export function useT() {
  const { locale } = usePrefs()
  return (key: MessageKey, params?: Record<string, string | number>) =>
    translate(locale, key, params)
}

// Pick the localized half of a bilingual record.
export function useLocalized() {
  const { locale } = usePrefs()
  return (text: { en: string; zh: string }) => (locale === 'zh' ? text.zh : text.en)
}

// Format a base (USD cents) price in the shopper's selected currency.
export function usePrice() {
  const { currency, rates } = usePrefs()
  return (usdCents: number) => formatMoney(convertCents(usdCents, currency, rates), currency)
}
