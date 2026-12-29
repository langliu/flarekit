import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { useCart } from '../../../lib/cart-store'
import { capturePaypalPayment } from '../../../lib/checkout'
import { formatMoney } from '../../../lib/format'
import { useT } from '../../../lib/prefs-context'
import { SITE_NAME } from '../../../lib/site'

type CaptureResult = Awaited<ReturnType<typeof capturePaypalPayment>>

// PayPal can redirect back more than once (reload, back button); share one in-flight capture per token.
const captures = new Map<string, Promise<CaptureResult>>()
function captureOnce(token: string) {
  let pending = captures.get(token)
  if (!pending) {
    pending = capturePaypalPayment({ data: { token } })
    captures.set(token, pending)
    pending.catch(() => captures.delete(token))
  }
  return pending
}

export const Route = createFileRoute('/_shop/checkout/success')({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === 'string' ? search.token : undefined,
  }),
  head: () => ({ meta: [{ title: `Order confirmation · ${SITE_NAME}` }] }),
  component: CheckoutSuccess,
})

function CheckoutSuccess() {
  const { token } = Route.useSearch()
  const { clear } = useCart()
  const t = useT()
  const [result, setResult] = useState<CaptureResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    let cancelled = false
    captureOnce(token)
      .then((captured) => {
        if (cancelled) return
        setResult(captured)
        clear()
      })
      .catch((cause: unknown) => {
        if (!cancelled)
          setError(cause instanceof Error ? cause.message : t('success.confirmFailed'))
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, clear])

  if (!token) {
    return (
      <section className='page-wrap px-4 py-16'>
        <h1 className='m-0 text-2xl font-bold tracking-tight'>{t('success.missingRef')}</h1>
        <p className='mt-4'>
          <Link to='/cart' className='underline'>
            {t('success.backToCart')}
          </Link>
        </p>
      </section>
    )
  }

  return (
    <section className='page-wrap max-w-2xl px-4 py-10'>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>
        {error ? t('success.paymentIssue') : result ? t('success.thanks') : t('success.confirming')}
      </h1>
      {error && (
        <>
          <p className='text-destructive mt-4'>{error}</p>
          <p className='mt-4'>
            <Link to='/cart' className='underline'>
              {t('success.backToCart')}
            </Link>
          </p>
        </>
      )}
      {result && (
        <>
          <p className='mt-3 text-[var(--sea-ink-soft)]'>
            {t('success.order')} <span className='font-mono text-sm'>{result.orderId}</span> —{' '}
            {t('success.status')}:{' '}
            <strong className='font-semibold text-[var(--sea-ink)]'>{result.status}</strong>
          </p>
          <ul className='mt-6 grid gap-3'>
            {result.lines.map((line, index) => (
              <li
                key={index}
                className='flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] px-4 py-3'
              >
                <span>
                  {line.productName} — {line.variantName} × {line.quantity}
                </span>
                <span className='font-semibold'>
                  {formatMoney(line.lineTotalCents, result.currency)}
                </span>
              </li>
            ))}
          </ul>
          <p className='mt-4 text-right text-lg font-semibold'>
            {t('success.total')}: {formatMoney(result.totalCents, result.currency)}
          </p>
          <p className='mt-6'>
            <Link to='/account' className='underline'>
              {t('success.viewOrders')}
            </Link>
          </p>
        </>
      )}
    </section>
  )
}
