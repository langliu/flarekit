import { Link, createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/checkbox'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { EMPTY_ADDRESS, type AddressFields } from '#/lib/address'
import { fetchAddresses } from '#/lib/addresses'
import { fetchCart } from '#/lib/cart'
import { useCart } from '#/lib/cart-store'
import type { CartSummary } from '#/lib/cart-types'
import { createPaypalCheckout } from '#/lib/checkout'
import { applyCoupon } from '#/lib/coupons'
import { formatMoney } from '#/lib/format'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'
import { computeOrderTotals } from '#/lib/totals'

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
  const [email, setEmail] = useState(session?.user.email ?? '')
  const [address, setAddress] = useState<AddressFields>(EMPTY_ADDRESS)
  const [saveAddress, setSaveAddress] = useState(true)

  useEffect(() => {
    if (!session) return
    let cancelled = false
    fetchAddresses()
      .then((list) => {
        if (cancelled) return
        const preferred = list.find((item) => item.isDefault) ?? list[0]
        if (preferred) {
          setAddress({
            fullName: preferred.fullName,
            line1: preferred.line1,
            line2: preferred.line2,
            city: preferred.city,
            region: preferred.region,
            postalCode: preferred.postalCode,
            country: preferred.country,
          })
        } else {
          setAddress((current) => ({
            ...current,
            fullName: current.fullName || (session.user.name ?? ''),
          }))
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [session])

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
    try {
      const applied = await applyCoupon({ data: { items, code } })
      setCoupon(applied)
      setCouponError(null)
    } catch (cause) {
      setCoupon(null)
      setCouponError(cause instanceof Error ? cause.message : 'Coupon is not valid.')
    } finally {
      setApplying(false)
    }
  }

  async function payWithPaypal() {
    if (!summary) return
    if (!session && !email.trim()) {
      setError(t('checkout.emailRequired'))
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const result = await createPaypalCheckout({
        data: {
          items,
          couponCode: coupon?.code,
          shippingAddress: address,
          email: session ? undefined : email.trim(),
          saveAddress: session ? saveAddress : undefined,
        },
      })
      window.location.href = result.approveUrl
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('checkout.startFailed'))
      setSubmitting(false)
    }
  }

  if (!loaded) {
    return (
      <section className='page-wrap py-12'>
        <h1 className='page-title m-0'>{t('checkout.title')}</h1>
        <p className='muted mt-4'>{t('checkout.loading')}</p>
      </section>
    )
  }

  if (items.length === 0) {
    return (
      <section className='page-wrap py-16'>
        <h1 className='page-title m-0'>{t('checkout.empty')}</h1>
        <p className='mt-4'>
          <Link to='/products' className='text-link'>
            {t('cart.browse')}
          </Link>
        </p>
      </section>
    )
  }

  const totals = summary
    ? computeOrderTotals({
        subtotalCents: summary.subtotalCents,
        discountCents: coupon?.discountCents ?? 0,
        shippingCents: summary.shippingCents,
        taxRatePercent: summary.taxRatePercent,
      })
    : null

  const setField = (field: keyof AddressFields) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setAddress((current) => ({ ...current, [field]: event.target.value }))

  return (
    <section className='page-wrap py-12'>
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <h1 className='page-title m-0'>{t('checkout.title')}</h1>
        <Link to='/cart' className='text-link text-sm'>
          {t('checkout.backToCart')}
        </Link>
      </div>

      {!session && (
        <p className='muted mt-4 text-sm'>
          {t('checkout.guestHint')}{' '}
          <Link to='/login' search={{ redirect: '/checkout' }} className='text-link'>
            {t('checkout.signIn')}
          </Link>
        </p>
      )}

      {!summary && !error && <p className='muted mt-4'>{t('checkout.loading')}</p>}
      {summary && totals && (
        <div className='mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start'>
          <div className='surface p-6'>
            {!session && (
              <div className='grid gap-2'>
                <Label htmlFor='checkout-email'>{t('checkout.email')}</Label>
                <Input
                  id='checkout-email'
                  type='email'
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete='email'
                />
              </div>
            )}

            {session && (
              <div className='grid gap-2'>
                <span className='eyebrow'>{t('checkout.email')}</span>
                <p className='text-ink m-0 text-sm'>{session.user.email}</p>
              </div>
            )}

            <fieldset className='border-line m-0 mt-6 grid gap-4 border-0 border-t p-0 pt-6'>
              <legend className='float-left mb-4 w-full p-0 text-lg font-semibold'>
                {t('checkout.shipTo')}
              </legend>
              <div className='clear-both grid gap-4'>
                <div className='grid gap-2'>
                  <Label htmlFor='addr-name'>{t('checkout.fullName')}</Label>
                  <Input
                    id='addr-name'
                    value={address.fullName}
                    onChange={setField('fullName')}
                    autoComplete='name'
                  />
                </div>
                <div className='grid gap-2'>
                  <Label htmlFor='addr-line1'>{t('checkout.address1')}</Label>
                  <Input
                    id='addr-line1'
                    value={address.line1}
                    onChange={setField('line1')}
                    autoComplete='address-line1'
                  />
                </div>
                <div className='grid gap-2'>
                  <Label htmlFor='addr-line2'>{t('checkout.address2')}</Label>
                  <Input
                    id='addr-line2'
                    value={address.line2}
                    onChange={setField('line2')}
                    autoComplete='address-line2'
                  />
                </div>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <div className='grid gap-2'>
                    <Label htmlFor='addr-city'>{t('checkout.city')}</Label>
                    <Input
                      id='addr-city'
                      value={address.city}
                      onChange={setField('city')}
                      autoComplete='address-level2'
                    />
                  </div>
                  <div className='grid gap-2'>
                    <Label htmlFor='addr-region'>{t('checkout.region')}</Label>
                    <Input
                      id='addr-region'
                      value={address.region}
                      onChange={setField('region')}
                      autoComplete='address-level1'
                    />
                  </div>
                  <div className='grid gap-2'>
                    <Label htmlFor='addr-postal'>{t('checkout.postalCode')}</Label>
                    <Input
                      id='addr-postal'
                      value={address.postalCode}
                      onChange={setField('postalCode')}
                      autoComplete='postal-code'
                    />
                  </div>
                  <div className='grid gap-2'>
                    <Label htmlFor='addr-country'>{t('checkout.country')}</Label>
                    <Input
                      id='addr-country'
                      value={address.country}
                      onChange={setField('country')}
                      autoComplete='country-name'
                    />
                  </div>
                </div>
                {session && (
                  <label className='flex items-center gap-2 text-sm'>
                    <Checkbox
                      checked={saveAddress}
                      onCheckedChange={(next) => setSaveAddress(next === true)}
                    />
                    {t('checkout.saveAddress')}
                  </label>
                )}
              </div>
            </fieldset>
          </div>

          <aside className='surface p-6 lg:sticky lg:top-24'>
            <h2 className='subsection-title m-0'>{t('success.order')}</h2>
            <ul className='divide-line m-0 mt-4 list-none divide-y p-0'>
              {summary.lines.map((line) => (
                <li key={line.variantId} className='flex items-start justify-between gap-4 py-3'>
                  <span className='text-sm'>
                    <span className='text-ink font-medium'>{line.productName}</span>
                    <span className='muted block text-xs'>
                      {line.variantName} × {line.quantity}
                    </span>
                  </span>
                  <span className='price text-sm font-medium'>
                    {formatMoney(line.lineTotalCents, summary.currency)}
                  </span>
                </li>
              ))}
            </ul>

            <div className='border-line border-t pt-4'>
              {coupon ? (
                <div className='bg-brand-soft flex flex-wrap items-center justify-between gap-2 rounded-md px-3 py-2 text-sm'>
                  <span>
                    <strong className='font-mono'>{coupon.code}</strong> −
                    {formatMoney(coupon.discountCents, summary.currency)}
                  </span>
                  <Button
                    type='button'
                    variant='ghost'
                    size='xs'
                    onClick={() => {
                      setCoupon(null)
                      setCouponCode('')
                    }}
                  >
                    {t('checkout.removeCoupon')}
                  </Button>
                </div>
              ) : (
                <form className='flex gap-2' onSubmit={onApplyCoupon}>
                  <Input
                    aria-label={t('checkout.couponCode')}
                    placeholder={t('checkout.couponCode')}
                    value={couponCode}
                    onChange={(event) => setCouponCode(event.target.value)}
                    className='flex-1'
                  />
                  <Button type='submit' variant='outline' disabled={applying}>
                    {applying ? t('checkout.applying') : t('checkout.apply')}
                  </Button>
                </form>
              )}
              {couponError && <p className='text-danger mt-2 text-sm'>{couponError}</p>}
            </div>

            <dl className='border-line m-0 mt-6 grid gap-2 border-t pt-4 text-sm'>
              <div className='flex justify-between'>
                <dt className='muted'>{t('checkout.subtotal')}</dt>
                <dd className='price m-0'>{formatMoney(totals.subtotalCents, summary.currency)}</dd>
              </div>
              {totals.discountCents > 0 && (
                <div className='flex justify-between'>
                  <dt className='muted'>{t('checkout.discount')}</dt>
                  <dd className='price text-brand m-0'>
                    −{formatMoney(totals.discountCents, summary.currency)}
                  </dd>
                </div>
              )}
              <div className='flex justify-between'>
                <dt className='muted'>{t('checkout.shipping')}</dt>
                <dd className='price m-0'>{formatMoney(totals.shippingCents, summary.currency)}</dd>
              </div>
              <div className='flex justify-between'>
                <dt className='muted'>{t('checkout.tax')}</dt>
                <dd className='price m-0'>{formatMoney(totals.taxCents, summary.currency)}</dd>
              </div>
              <div className='border-line mt-2 flex items-baseline justify-between border-t pt-4 text-lg font-semibold'>
                <dt>{t('checkout.total')}</dt>
                <dd className='price m-0'>{formatMoney(totals.totalCents, summary.currency)}</dd>
              </div>
            </dl>

            <Button
              type='button'
              size='lg'
              className='mt-6 w-full'
              disabled={submitting || summary.lines.length === 0}
              onClick={payWithPaypal}
            >
              {submitting ? t('checkout.redirecting') : t('checkout.payWithPaypal')}
            </Button>
            {error && <p className='text-danger mt-4 text-sm'>{error}</p>}
          </aside>
        </div>
      )}
      {error && !summary && <p className='text-danger mt-4 text-sm'>{error}</p>}
    </section>
  )
}
