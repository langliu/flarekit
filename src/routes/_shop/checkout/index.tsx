import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { Button } from '../../../components/ui/button'
import { fetchCart } from '../../../lib/cart'
import { useCart } from '../../../lib/cart-store'
import type { CartSummary } from '../../../lib/cart-types'
import { createPaypalCheckout } from '../../../lib/checkout'
import { formatUsd } from '../../../lib/format'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/_shop/checkout/')({
  head: () => ({ meta: [{ title: `Checkout · ${SITE_NAME}` }] }),
  component: CheckoutPage,
})

function CheckoutPage() {
  const { session } = Route.useRouteContext()
  const { items, loaded } = useCart()
  const [summary, setSummary] = useState<CartSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!loaded || items.length === 0) return
    let cancelled = false
    fetchCart({ data: { items } })
      .then((result) => {
        if (!cancelled) setSummary(result)
      })
      .catch((cause: unknown) => {
        if (!cancelled)
          setError(cause instanceof Error ? cause.message : 'Could not load your cart.')
      })
    return () => {
      cancelled = true
    }
  }, [items, loaded])

  async function payWithPaypal() {
    setSubmitting(true)
    setError(null)
    try {
      const result = await createPaypalCheckout({ data: { items } })
      window.location.href = result.approveUrl
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not start checkout.')
      setSubmitting(false)
    }
  }

  if (!loaded) return null

  if (items.length === 0) {
    return (
      <section className='page-wrap px-4 py-16'>
        <h1 className='m-0 text-2xl font-bold tracking-tight'>Your cart is empty</h1>
        <p className='mt-4'>
          <Link to='/products' className='underline'>
            Browse products
          </Link>
        </p>
      </section>
    )
  }

  return (
    <section className='page-wrap max-w-2xl px-4 py-10'>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>Checkout</h1>

      {!session ? (
        <p className='mt-4 text-[var(--sea-ink-soft)]'>
          <Link to='/login' search={{ redirect: '/checkout' }} className='underline'>
            Sign in
          </Link>{' '}
          to place your order.
        </p>
      ) : (
        <>
          {!summary && !error && <p className='mt-4 text-[var(--sea-ink-soft)]'>Loading…</p>}
          {summary && (
            <ul className='mt-6 grid gap-3'>
              {summary.lines.map((line) => (
                <li
                  key={line.variantId}
                  className='flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] px-4 py-3'
                >
                  <span>
                    {line.productName} — {line.variantName} × {line.quantity}
                  </span>
                  <span className='font-semibold'>{formatUsd(line.lineTotalCents)}</span>
                </li>
              ))}
            </ul>
          )}
          {summary && (
            <div className='mt-6 flex flex-wrap items-center justify-between gap-4'>
              <span className='text-lg font-semibold'>
                Total: {formatUsd(summary.subtotalCents)}
              </span>
              <Button
                type='button'
                disabled={submitting || summary.lines.length === 0}
                onClick={payWithPaypal}
              >
                {submitting ? 'Redirecting to PayPal…' : 'Pay with PayPal'}
              </Button>
            </div>
          )}
        </>
      )}

      {error && <p className='text-destructive mt-4'>{error}</p>}
      <p className='mt-8 text-sm'>
        <Link to='/cart' className='underline'>
          ← Back to cart
        </Link>
      </p>
    </section>
  )
}
