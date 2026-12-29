import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { fetchCart } from '../../lib/cart'
import { useCart } from '../../lib/cart-store'
import type { CartSummary } from '../../lib/cart-types'
import { formatMoney } from '../../lib/format'
import { useT } from '../../lib/prefs-context'
import { SITE_NAME } from '../../lib/site'

export const Route = createFileRoute('/_shop/cart')({
  head: () => ({ meta: [{ title: `Cart · ${SITE_NAME}` }] }),
  component: CartPage,
})

function CartPage() {
  const { items, loaded, setQuantity, removeItem } = useCart()
  const t = useT()
  const [summary, setSummary] = useState<CartSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!loaded || items.length === 0) return
    let cancelled = false
    fetchCart({ data: { items } })
      .then((result) => {
        if (cancelled) return
        setSummary(result)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : t('cart.loadFailed'))
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, loaded])

  if (!loaded) return null

  if (items.length === 0) {
    return (
      <section className='page-wrap px-4 py-16'>
        <h1 className='m-0 text-2xl font-bold tracking-tight'>{t('cart.empty')}</h1>
        <p className='mt-4'>
          <Link to='/products' className='underline'>
            {t('cart.browse')}
          </Link>
        </p>
      </section>
    )
  }

  const unavailable = summary ? items.length - summary.lines.length : 0

  return (
    <section className='page-wrap px-4 py-10'>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>{t('cart.title')}</h1>
      {error && <p className='text-destructive mt-4'>{error}</p>}
      {!summary && !error && <p className='mt-4 text-[var(--sea-ink-soft)]'>{t('cart.loading')}</p>}
      {summary && summary.lines.length > 0 && (
        <>
          {unavailable > 0 && (
            <p className='mt-4 text-sm text-[var(--sea-ink-soft)]'>
              {t('cart.unavailable', { count: unavailable })}
            </p>
          )}
          <ul className='mt-6 grid gap-4'>
            {summary.lines.map((line) => (
              <li
                key={line.variantId}
                className='flex flex-wrap items-center gap-4 rounded-2xl border border-[var(--line)] p-4'
              >
                {line.imageUrl ? (
                  <img src={line.imageUrl} alt='' className='h-20 w-20 rounded-xl object-cover' />
                ) : (
                  <div className='h-20 w-20 rounded-xl bg-[var(--line)]' />
                )}
                <div className='min-w-40 flex-1'>
                  <Link
                    to='/products/$slug'
                    params={{ slug: line.productSlug }}
                    className='font-semibold text-[var(--sea-ink)] underline-offset-4 hover:underline'
                  >
                    {line.productName}
                  </Link>
                  <p className='m-0 mt-1 text-sm text-[var(--sea-ink-soft)]'>
                    {line.variantName} · {formatMoney(line.unitPriceCents, summary.currency)}
                  </p>
                  {line.quantity > line.stock && (
                    <p className='text-destructive m-0 mt-1 text-sm'>
                      {t('cart.onlyLeft', { count: line.stock })}
                    </p>
                  )}
                </div>
                <label className='flex items-center gap-2 text-sm text-[var(--sea-ink-soft)]'>
                  {t('product.qty')}
                  <Input
                    type='number'
                    min={1}
                    max={Math.max(1, Math.min(99, line.stock))}
                    value={String(line.quantity)}
                    onChange={(event) =>
                      setQuantity(
                        line.variantId,
                        Math.max(1, Math.trunc(Number(event.target.value) || 1)),
                      )
                    }
                    className='w-16 px-2'
                  />
                </label>
                <span className='w-24 text-right font-semibold text-[var(--sea-ink)]'>
                  {formatMoney(line.lineTotalCents, summary.currency)}
                </span>
                <Button
                  type='button'
                  variant='link'
                  size='xs'
                  onClick={() => removeItem(line.variantId)}
                  className='h-auto p-0 text-[var(--sea-ink-soft)] underline'
                >
                  {t('cart.remove')}
                </Button>
              </li>
            ))}
          </ul>
          <div className='mt-8 flex flex-wrap items-center justify-end gap-4'>
            <span className='text-lg font-semibold text-[var(--sea-ink)]'>
              {t('cart.subtotal')}: {formatMoney(summary.subtotalCents, summary.currency)}
            </span>
            <Button render={<Link to='/checkout' />}>{t('cart.checkout')}</Button>
          </div>
        </>
      )}
    </section>
  )
}
