import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'
import {
  createCoupon,
  deleteCoupon,
  fetchAdminCoupons,
  setCouponActive,
} from '../../../lib/admin-coupons'
import { formatUsd } from '../../../lib/format'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/admin/coupons/')({
  head: () => ({ meta: [{ title: `Coupons · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminCoupons(),
  component: AdminCoupons,
})

function AdminCoupons() {
  const coupons = Route.useLoaderData()
  const router = useRouter()
  const [code, setCode] = useState('')
  const [type, setType] = useState<'percent' | 'fixed'>('percent')
  const [value, setValue] = useState('')
  const [minSubtotal, setMinSubtotal] = useState('0')
  const [expires, setExpires] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const numericValue = type === 'percent' ? Number(value) : Math.round(Number(value) * 100)
    const minSubtotalCents = Math.round(Number(minSubtotal) * 100)
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      setError(type === 'percent' ? 'Percent must be 1-100.' : 'Value must be a positive amount.')
      return
    }
    if (!Number.isFinite(minSubtotalCents) || minSubtotalCents < 0) {
      setError('Minimum subtotal must be zero or positive.')
      return
    }
    setPending(true)
    setError(null)
    try {
      await createCoupon({
        data: {
          code,
          type,
          value: numericValue,
          minSubtotalCents,
          expiresAt: expires ? new Date(`${expires}T23:59:59.999Z`).toISOString() : null,
        },
      })
      setCode('')
      setValue('')
      setMinSubtotal('0')
      setExpires('')
      await router.invalidate()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the coupon.')
    } finally {
      setPending(false)
    }
  }

  async function onToggle(id: string, active: boolean) {
    await setCouponActive({ data: { id, active: !active } })
    await router.invalidate()
  }

  async function onDelete(id: string, couponCode: string) {
    if (!window.confirm(`Delete coupon "${couponCode}"? This cannot be undone.`)) return
    await deleteCoupon({ data: { id } })
    await router.invalidate()
  }

  return (
    <section>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>Coupons</h1>

      <form onSubmit={onCreate} className='mt-6 grid max-w-2xl gap-3 sm:grid-cols-2'>
        <div className='grid gap-1'>
          <Label htmlFor='coupon-code'>Code</Label>
          <Input
            id='coupon-code'
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder='WELCOME10'
            required
          />
        </div>
        <div className='grid gap-1'>
          <Label htmlFor='coupon-type'>Type</Label>
          <select
            id='coupon-type'
            className='border-input h-8 w-full rounded-lg border bg-transparent px-2 text-sm'
            value={type}
            onChange={(event) => setType(event.target.value as 'percent' | 'fixed')}
          >
            <option value='percent'>Percent off</option>
            <option value='fixed'>Fixed amount off (USD)</option>
          </select>
        </div>
        <div className='grid gap-1'>
          <Label htmlFor='coupon-value'>
            {type === 'percent' ? 'Percent (1-100)' : 'Amount (USD)'}
          </Label>
          <Input
            id='coupon-value'
            value={value}
            onChange={(event) => setValue(event.target.value)}
            inputMode='decimal'
            placeholder={type === 'percent' ? '10' : '5.00'}
            required
          />
        </div>
        <div className='grid gap-1'>
          <Label htmlFor='coupon-min'>Minimum subtotal (USD)</Label>
          <Input
            id='coupon-min'
            value={minSubtotal}
            onChange={(event) => setMinSubtotal(event.target.value)}
            inputMode='decimal'
          />
        </div>
        <div className='grid gap-1'>
          <Label htmlFor='coupon-expires'>Expires (optional)</Label>
          <Input
            id='coupon-expires'
            type='date'
            value={expires}
            onChange={(event) => setExpires(event.target.value)}
          />
        </div>
        <div className='flex items-end'>
          <Button type='submit' disabled={pending}>
            {pending ? 'Creating…' : 'Create coupon'}
          </Button>
        </div>
      </form>
      {error && (
        <p role='alert' className='text-destructive mt-3 text-sm'>
          {error}
        </p>
      )}

      <table className='mt-8 w-full border-collapse text-sm'>
        <thead>
          <tr className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <th className='py-2 font-medium'>Code</th>
            <th className='py-2 font-medium'>Discount</th>
            <th className='py-2 font-medium'>Min subtotal</th>
            <th className='py-2 font-medium'>Expires</th>
            <th className='py-2 font-medium'>Active</th>
            <th className='py-2 font-medium'> </th>
          </tr>
        </thead>
        <tbody>
          {coupons.map((item) => (
            <tr key={item.id} className='border-b border-[var(--line)]'>
              <td className='py-2 font-mono'>{item.code}</td>
              <td className='py-2'>
                {item.type === 'percent' ? `${item.value}%` : formatUsd(item.value)}
              </td>
              <td className='py-2'>{formatUsd(item.minSubtotalCents)}</td>
              <td className='py-2'>
                {item.expiresAt ? new Date(item.expiresAt).toLocaleDateString() : '—'}
              </td>
              <td className='py-2'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => onToggle(item.id, item.active)}
                >
                  {item.active ? 'Active' : 'Inactive'}
                </Button>
              </td>
              <td className='py-2 text-right'>
                <Button
                  type='button'
                  variant='destructive'
                  size='sm'
                  onClick={() => onDelete(item.id, item.code)}
                >
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {coupons.length === 0 && <p className='mt-4 text-sm'>No coupons yet.</p>}
    </section>
  )
}
