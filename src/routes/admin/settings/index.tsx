import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { fetchSettings, saveRates, saveShopSettings } from '#/lib/admin-settings'
import { useErrorMessage, useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/admin/settings/')({
  head: () => ({ meta: [{ title: `Settings · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchSettings(),
  component: AdminSettings,
})

function AdminSettings() {
  const { rates, shop } = Route.useLoaderData()
  const router = useRouter()
  const t = useT()
  const errorMessage = useErrorMessage()
  const [cny, setCny] = useState(String(rates.CNY))
  const [eur, setEur] = useState(String(rates.EUR))
  const [gbp, setGbp] = useState(String(rates.GBP))
  const [jpy, setJpy] = useState(String(rates.JPY))
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const payload = {
      CNY: Number(cny),
      EUR: Number(eur),
      GBP: Number(gbp),
      JPY: Number(jpy),
    }
    if (Object.values(payload).some((value) => !Number.isFinite(value) || value <= 0)) {
      setMessage(t('admin.settings.ratesInvalid'))
      return
    }
    setPending(true)
    setMessage(null)
    try {
      await saveRates({ data: payload })
      await router.invalidate()
      setMessage(t('admin.settings.saved'))
    } catch (cause) {
      setMessage(errorMessage(cause, 'admin.settings.saveFailed'))
    } finally {
      setPending(false)
    }
  }

  return (
    <section>
      <h1 className='page-title m-0'>{t('admin.settings.title')}</h1>
      <p className='text-ink-soft mt-2 max-w-xl text-sm'>{t('admin.settings.intro')}</p>
      <form onSubmit={onSubmit} className='surface mt-6 grid max-w-xl gap-4 p-6 sm:grid-cols-2'>
        <div className='grid gap-2'>
          <Label htmlFor='rate-usd'>{t('admin.settings.usdBase')}</Label>
          <Input id='rate-usd' value='1' disabled />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='rate-cny'>CNY</Label>
          <Input
            id='rate-cny'
            value={cny}
            onChange={(event) => setCny(event.target.value)}
            inputMode='decimal'
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='rate-eur'>EUR</Label>
          <Input
            id='rate-eur'
            value={eur}
            onChange={(event) => setEur(event.target.value)}
            inputMode='decimal'
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='rate-gbp'>GBP</Label>
          <Input
            id='rate-gbp'
            value={gbp}
            onChange={(event) => setGbp(event.target.value)}
            inputMode='decimal'
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='rate-jpy'>JPY</Label>
          <Input
            id='rate-jpy'
            value={jpy}
            onChange={(event) => setJpy(event.target.value)}
            inputMode='decimal'
          />
        </div>
        <div className='flex items-end gap-3 sm:col-span-2'>
          <Button type='submit' disabled={pending}>
            {pending ? t('admin.common.saving') : t('admin.settings.saveRates')}
          </Button>
          {message && <span className='text-ink-soft text-sm'>{message}</span>}
        </div>
      </form>

      <ShopSettingsForm
        initialShipping={shop.flatShippingUsdCents}
        initialTax={shop.taxRatePercent}
      />
    </section>
  )
}

function ShopSettingsForm({
  initialShipping,
  initialTax,
}: {
  initialShipping: number
  initialTax: number
}) {
  const router = useRouter()
  const t = useT()
  const errorMessage = useErrorMessage()
  const [shipping, setShipping] = useState((initialShipping / 100).toFixed(2))
  const [tax, setTax] = useState(String(initialTax))
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const shippingValue = Number(shipping)
    const taxValue = Number(tax)
    if (!Number.isFinite(shippingValue) || shippingValue < 0) {
      setMessage(t('admin.settings.shippingInvalid'))
      return
    }
    if (!Number.isFinite(taxValue) || taxValue < 0 || taxValue > 100) {
      setMessage(t('admin.settings.taxInvalid'))
      return
    }
    setPending(true)
    setMessage(null)
    try {
      await saveShopSettings({
        data: {
          flatShippingUsdCents: Math.round(shippingValue * 100),
          taxRatePercent: taxValue,
        },
      })
      await router.invalidate()
      setMessage(t('admin.settings.saved'))
    } catch (cause) {
      setMessage(errorMessage(cause, 'admin.settings.saveFailed'))
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className='surface mt-6 grid max-w-xl gap-4 p-6 sm:grid-cols-2'>
      <h2 className='subsection-title m-0 sm:col-span-2'>{t('admin.settings.shippingTax')}</h2>
      <p className='text-ink-soft m-0 text-sm sm:col-span-2'>
        {t('admin.settings.shippingTaxHint')}
      </p>
      <div className='grid gap-2'>
        <Label htmlFor='shop-shipping'>{t('admin.settings.flatShipping')}</Label>
        <Input
          id='shop-shipping'
          value={shipping}
          onChange={(event) => setShipping(event.target.value)}
          inputMode='decimal'
        />
      </div>
      <div className='grid gap-2'>
        <Label htmlFor='shop-tax'>{t('admin.settings.taxRate')}</Label>
        <Input
          id='shop-tax'
          value={tax}
          onChange={(event) => setTax(event.target.value)}
          inputMode='decimal'
        />
      </div>
      <div className='flex items-end gap-3 sm:col-span-2'>
        <Button type='submit' disabled={pending}>
          {pending ? t('admin.common.saving') : t('admin.settings.saveShippingTax')}
        </Button>
        {message && <span className='text-ink-soft text-sm'>{message}</span>}
      </div>
    </form>
  )
}
