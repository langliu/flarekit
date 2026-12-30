import { currencyDigits } from '#/lib/currency'

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export const formatUsd = (cents: number) => usd.format(cents / 100)

export const formatMoney = (cents: number, currency: string) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(
    cents / 10 ** currencyDigits(currency),
  )
