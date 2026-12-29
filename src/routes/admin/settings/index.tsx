import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'
import { fetchSettings, saveRates } from '../../../lib/admin-settings'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/admin/settings/')({
  head: () => ({ meta: [{ title: `Settings · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchSettings(),
  component: AdminSettings,
})

function AdminSettings() {
  const { rates } = Route.useLoaderData()
  const router = useRouter()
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
      setMessage('All rates must be positive numbers.')
      return
    }
    setPending(true)
    setMessage(null)
    try {
      await saveRates({ data: payload })
      await router.invalidate()
      setMessage('Saved.')
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Could not save settings.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>Settings</h1>
      <p className='mt-2 max-w-xl text-sm text-[var(--sea-ink-soft)]'>
        Product prices are stored in USD. These rates convert display and checkout prices into the
        other shop currencies (1 USD = rate).
      </p>
      <form onSubmit={onSubmit} className='mt-6 grid max-w-xl gap-3 sm:grid-cols-2'>
        <div className='grid gap-1'>
          <Label htmlFor='rate-usd'>USD (base)</Label>
          <Input id='rate-usd' value='1' disabled />
        </div>
        <div className='grid gap-1'>
          <Label htmlFor='rate-cny'>CNY</Label>
          <Input
            id='rate-cny'
            value={cny}
            onChange={(event) => setCny(event.target.value)}
            inputMode='decimal'
          />
        </div>
        <div className='grid gap-1'>
          <Label htmlFor='rate-eur'>EUR</Label>
          <Input
            id='rate-eur'
            value={eur}
            onChange={(event) => setEur(event.target.value)}
            inputMode='decimal'
          />
        </div>
        <div className='grid gap-1'>
          <Label htmlFor='rate-gbp'>GBP</Label>
          <Input
            id='rate-gbp'
            value={gbp}
            onChange={(event) => setGbp(event.target.value)}
            inputMode='decimal'
          />
        </div>
        <div className='grid gap-1'>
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
            {pending ? 'Saving…' : 'Save rates'}
          </Button>
          {message && <span className='text-sm text-[var(--sea-ink-soft)]'>{message}</span>}
        </div>
      </form>
    </section>
  )
}
