import { createContext, useContext } from 'react'

import { type CurrencyRates, DEFAULT_RATES, convertCents } from '#/lib/currency'
import { formatMoney } from '#/lib/format'
import { type Locale, type MessageKey, isMessageKey, translate } from '#/lib/i18n'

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

// Server functions throw either a message key, `key|param`, or a JSON array of zod issues.
export function useErrorMessage() {
  const { locale } = usePrefs()
  return (cause: unknown, fallbackKey: MessageKey) => {
    const fallback = translate(locale, fallbackKey)
    if (!(cause instanceof Error) || !cause.message) return fallback
    if (cause.message.startsWith('[')) {
      try {
        const issues: { path?: (string | number)[]; message: string }[] = JSON.parse(cause.message)
        return issues
          .map((issue) => {
            const text = isMessageKey(issue.message)
              ? translate(locale, issue.message)
              : issue.message
            return issue.path?.length ? `${issue.path.join('.')}: ${text}` : text
          })
          .join('; ')
      } catch {
        // Fall through and show the raw server message.
      }
    }
    const [key, ...rest] = cause.message.split('|')
    if (isMessageKey(key))
      return translate(locale, key, { sku: rest.join('|'), name: rest.join('|') })
    return cause.message
  }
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
