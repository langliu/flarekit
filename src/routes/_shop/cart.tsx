import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { fetchCart } from '#/lib/cart'
import { useCart } from '#/lib/cart-store'
import type { CartSummary } from '#/lib/cart-types'
import { formatMoney } from '#/lib/format'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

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

  if (!loaded) {
    return (
      <section className='page-wrap py-12'>
        <h1 className='page-title m-0'>{t('cart.title')}</h1>
        <p className='muted mt-4'>{t('cart.loading')}</p>
      </section>
    )
  }

  if (items.length === 0) {
    return (
      <section className='page-wrap py-16'>
        <h1 className='page-title m-0'>{t('cart.empty')}</h1>
        <p className='mt-4'>
          <Link to='/products' className='text-link'>
            {t('cart.browse')}
          </Link>
        </p>
      </section>
    )
  }

  const unavailable = summary ? items.length - summary.lines.length : 0

  return (
    <section className='page-wrap py-12'>
      <h1 className='page-title m-0'>{t('cart.title')}</h1>
      {error && <p className='text-danger mt-4 text-sm'>{error}</p>}
      {!summary && !error && <p className='muted mt-4'>{t('cart.loading')}</p>}
      {summary && summary.lines.length > 0 && (
        <div className='mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start'>
          <div className='surface px-6'>
            {unavailable > 0 && (
              <p className='muted border-line border-b py-4 text-sm'>
                {t('cart.unavailable', { count: unavailable })}
              </p>
            )}
            <ul className='divide-line m-0 list-none divide-y p-0'>
              {summary.lines.map((line) => (
                <li key={line.variantId} className='flex flex-wrap items-center gap-4 py-6'>
                  {line.imageUrl ? (
                    <img
                      src={line.imageUrl}
                      alt=''
                      className='bg-surface-2 size-24 rounded-lg object-cover'
                    />
                  ) : (
                    <div className='bg-surface-2 size-24 rounded-lg' />
                  )}
                  <div className='min-w-40 flex-1'>
                    <Link
                      to='/products/$slug'
                      params={{ slug: line.productSlug }}
                      className='text-ink hover:text-brand font-medium'
                    >
                      {line.productName}
                    </Link>
                    <p className='muted m-0 mt-1 text-sm'>
                      {line.variantName} · {formatMoney(line.unitPriceCents, summary.currency)}
                    </p>
                    {line.quantity > line.stock && (
                      <p className='text-danger m-0 mt-1 text-sm'>
                        {t('cart.onlyLeft', { count: line.stock })}
                      </p>
                    )}
                  </div>
                  <label className='muted flex items-center gap-2 text-sm'>
                    <span className='sr-only'>{t('product.qty')}</span>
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
                      className='w-20 px-2 text-center'
                    />
                  </label>
                  <span className='price text-ink w-24 text-right text-sm font-medium'>
                    {formatMoney(line.lineTotalCents, summary.currency)}
                  </span>
                  <Button
                    type='button'
                    variant='ghost'
                    size='sm'
                    onClick={() => removeItem(line.variantId)}
                    className='text-ink-soft hover:text-danger'
                  >
                    {t('cart.remove')}
                  </Button>
                </li>
              ))}
            </ul>
          </div>

          <aside className='surface p-6 lg:sticky lg:top-24'>
            <h2 className='subsection-title m-0'>{t('cart.subtotal')}</h2>
            <div className='price border-line mt-4 flex items-baseline justify-between border-t pt-4 text-xl font-semibold'>
              <span>{formatMoney(summary.subtotalCents, summary.currency)}</span>
            </div>
            <p className='muted mt-2 text-sm'>
              {t('checkout.shipping')} · {t('checkout.tax')}
            </p>
            <Button className='mt-6 w-full' size='lg' render={<Link to='/checkout' />}>
              {t('cart.checkout')}
            </Button>
          </aside>
        </div>
      )}
    </section>
  )
}
