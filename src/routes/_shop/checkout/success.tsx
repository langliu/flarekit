import { Link, createFileRoute } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'

import { Button } from '#/components/ui/button'
import { useCart } from '#/lib/cart-store'
import { capturePaypalPayment } from '#/lib/checkout'
import { formatMoney } from '#/lib/format'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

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
      <section className='page-wrap py-16'>
        <h1 className='page-title m-0'>{t('success.missingRef')}</h1>
        <p className='mt-4'>
          <Link to='/cart' className='text-link'>
            {t('success.backToCart')}
          </Link>
        </p>
      </section>
    )
  }

  return (
    <section className='page-wrap max-w-2xl py-12'>
      <div className='flex flex-col items-center text-center'>
        <span
          className={
            error
              ? 'bg-danger-soft text-danger flex size-12 items-center justify-center rounded-full'
              : 'bg-brand-soft text-brand flex size-12 items-center justify-center rounded-full'
          }
        >
          <Check className='size-5' aria-hidden='true' />
        </span>
        <h1 className='page-title m-0 mt-6'>
          {error
            ? t('success.paymentIssue')
            : result
              ? t('success.thanks')
              : t('success.confirming')}
        </h1>
        {error && (
          <>
            <p className='text-danger mt-4 text-sm'>{error}</p>
            <Button variant='outline' className='mt-6' render={<Link to='/cart' />}>
              {t('success.backToCart')}
            </Button>
          </>
        )}
      </div>

      {result && (
        <div className='surface mt-8 p-6'>
          <div className='flex flex-wrap items-start justify-between gap-2'>
            <p className='muted m-0 text-sm'>
              {t('success.order')} <span className='text-ink font-mono'>{result.orderId}</span>
            </p>
            <p className='m-0 text-sm'>
              <span className='muted'>{t('success.status')}:</span>{' '}
              <strong className='text-ink font-medium'>{result.status}</strong>
            </p>
          </div>
          <ul className='divide-line border-line m-0 mt-4 list-none divide-y border-y p-0'>
            {result.lines.map((line, index) => (
              <li key={index} className='flex items-center justify-between gap-4 py-4'>
                <span className='text-sm'>
                  <span className='text-ink font-medium'>{line.productName}</span>
                  <span className='muted block text-xs'>
                    {line.variantName} × {line.quantity}
                  </span>
                </span>
                <span className='price text-sm font-medium'>
                  {formatMoney(line.lineTotalCents, result.currency)}
                </span>
              </li>
            ))}
          </ul>
          <div className='price mt-4 flex items-baseline justify-between text-lg font-semibold'>
            <span>{t('success.total')}</span>
            <span>{formatMoney(result.totalCents, result.currency)}</span>
          </div>
          <Button variant='outline' className='mt-6 w-full' render={<Link to='/account' />}>
            {t('success.viewOrders')}
          </Button>
        </div>
      )}
    </section>
  )
}
