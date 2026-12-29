import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { fetchCart } from '../../../lib/cart'
import { useCart } from '../../../lib/cart-store'
import type { CartSummary } from '../../../lib/cart-types'
import { createPaypalCheckout } from '../../../lib/checkout'
import { applyCoupon } from '../../../lib/coupons'
import { formatMoney } from '../../../lib/format'
import { useT } from '../../../lib/prefs-context'
import { SITE_NAME } from '../../../lib/site'

type AppliedCoupon = Awaited<ReturnType<typeof applyCoupon>>

export const Route = createFileRoute('/_shop/checkout/')({
  head: () => ({ meta: [{ title: `Checkout · ${SITE_NAME}` }] }),
  component: CheckoutPage,
})

function CheckoutPage() {
  const { session } = Route.useRouteContext()
  const { items, loaded } = useCart()
  const t = useT()
  const [summary, setSummary] = useState<CartSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null)
  const [couponCode, setCouponCode] = useState('')
  const [couponError, setCouponError] = useState<string | null>(null)
  const [applying, setApplying] = useState(false)

  useEffect(() => {
    if (!loaded || items.length === 0) return
    let cancelled = false
    fetchCart({ data: { items } })
      .then((result) => {
        if (cancelled) return
        setSummary(result)
        setCoupon(null)
        setCouponError(null)
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : t('cart.loadFailed'))
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, loaded])

  async function onApplyCoupon(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = couponCode.trim()
    if (!code) return
    setApplying(true)
    setCouponError(null)
    try {
      const applied = await applyCoupon({ data: { items, code } })
      setCoupon(applied)
    } catch (cause) {
      setCoupon(null)
      setCouponError(cause instanceof Error ? cause.message : 'Coupon is not valid.')
    } finally {
      setApplying(false)
    }
  }

  async function payWithPaypal() {
    setSubmitting(true)
    setError(null)
    try {
      const result = await createPaypalCheckout({
        data: { items, couponCode: coupon?.code },
      })
      window.location.href = result.approveUrl
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('checkout.startFailed'))
      setSubmitting(false)
    }
  }

  if (!loaded) return null

  if (items.length === 0) {
    return (
      <section className='page-wrap px-4 py-16'>
        <h1 className='m-0 text-2xl font-bold tracking-tight'>{t('checkout.empty')}</h1>
        <p className='mt-4'>
          <Link to='/products' className='underline'>
            {t('cart.browse')}
          </Link>
        </p>
      </section>
    )
  }

  const totalCents = coupon?.totalCents ?? summary?.subtotalCents ?? 0

  return (
    <section className='page-wrap max-w-2xl px-4 py-10'>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>{t('checkout.title')}</h1>

      {!session ? (
        <p className='mt-4 text-[var(--sea-ink-soft)]'>
          <Link to='/login' search={{ redirect: '/checkout' }} className='underline'>
            {t('checkout.signIn')}
          </Link>{' '}
          {t('checkout.signInPrompt')}
        </p>
      ) : (
        <>
          {!summary && !error && (
            <p className='mt-4 text-[var(--sea-ink-soft)]'>{t('checkout.loading')}</p>
          )}
          {summary && (
            <>
              <ul className='mt-6 grid gap-3'>
                {summary.lines.map((line) => (
                  <li
                    key={line.variantId}
                    className='flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] px-4 py-3'
                  >
                    <span>
                      {line.productName} — {line.variantName} × {line.quantity}
                    </span>
                    <span className='font-semibold'>
                      {formatMoney(line.lineTotalCents, summary.currency)}
                    </span>
                  </li>
                ))}
              </ul>

              {coupon ? (
                <div className='mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] px-4 py-3 text-sm'>
                  <span>
                    {t('checkout.couponCode')}: <strong className='font-mono'>{coupon.code}</strong>{' '}
                    ({t('checkout.discount')} −{formatMoney(coupon.discountCents, summary.currency)}
                    )
                  </span>
                  <Button
                    type='button'
                    variant='link'
                    size='xs'
                    className='h-auto p-0 underline'
                    onClick={() => {
                      setCoupon(null)
                      setCouponCode('')
                    }}
                  >
                    {t('checkout.removeCoupon')}
                  </Button>
                </div>
              ) : (
                <form className='mt-4 flex gap-2' onSubmit={onApplyCoupon}>
                  <Input
                    aria-label={t('checkout.couponCode')}
                    placeholder={t('checkout.couponCode')}
                    value={couponCode}
                    onChange={(event) => setCouponCode(event.target.value)}
                    className='flex-1'
                  />
                  <Button type='submit' variant='outline' size='sm' disabled={applying}>
                    {applying ? t('checkout.applying') : t('checkout.apply')}
                  </Button>
                </form>
              )}
              {couponError && <p className='text-destructive mt-2 text-sm'>{couponError}</p>}

              <dl className='mt-6 grid gap-1 text-sm'>
                <div className='flex justify-between'>
                  <dt>{t('checkout.subtotal')}</dt>
                  <dd className='m-0'>{formatMoney(summary.subtotalCents, summary.currency)}</dd>
                </div>
                {coupon && coupon.discountCents > 0 && (
                  <div className='flex justify-between'>
                    <dt>{t('checkout.discount')}</dt>
                    <dd className='m-0'>−{formatMoney(coupon.discountCents, summary.currency)}</dd>
                  </div>
                )}
                <div className='mt-1 flex justify-between text-lg font-semibold'>
                  <dt>{t('checkout.total')}</dt>
                  <dd className='m-0'>{formatMoney(totalCents, summary.currency)}</dd>
                </div>
              </dl>

              <div className='mt-6 flex justify-end'>
                <Button
                  type='button'
                  disabled={submitting || summary.lines.length === 0}
                  onClick={payWithPaypal}
                >
                  {submitting ? t('checkout.redirecting') : t('checkout.payWithPaypal')}
                </Button>
              </div>
            </>
          )}
        </>
      )}

      {error && <p className='text-destructive mt-4'>{error}</p>}
      <p className='mt-8 text-sm'>
        <Link to='/cart' className='underline'>
          {t('checkout.backToCart')}
        </Link>
      </p>
    </section>
  )
}
