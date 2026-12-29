import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../../components/ui/table'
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
  const [maxUses, setMaxUses] = useState('')
  const [maxUsesPerUser, setMaxUsesPerUser] = useState('')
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
    const parseLimit = (raw: string) => {
      if (!raw.trim()) return null
      const parsed = Number(raw)
      return Number.isInteger(parsed) && parsed > 0 ? parsed : NaN
    }
    const maxUsesValue = parseLimit(maxUses)
    const maxPerUserValue = parseLimit(maxUsesPerUser)
    if (Number.isNaN(maxUsesValue) || Number.isNaN(maxPerUserValue)) {
      setError('Usage limits must be positive whole numbers.')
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
          maxUses: maxUsesValue,
          maxUsesPerUser: maxPerUserValue,
          expiresAt: expires ? new Date(`${expires}T23:59:59.999Z`).toISOString() : null,
        },
      })
      setCode('')
      setValue('')
      setMinSubtotal('0')
      setMaxUses('')
      setMaxUsesPerUser('')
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
          <Select
            items={[
              { value: 'percent', label: 'Percent off' },
              { value: 'fixed', label: 'Fixed amount off (USD)' },
            ]}
            value={type}
            onValueChange={(value) => value && setType(value as 'percent' | 'fixed')}
          >
            <SelectTrigger id='coupon-type' className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='percent'>Percent off</SelectItem>
              <SelectItem value='fixed'>Fixed amount off (USD)</SelectItem>
            </SelectContent>
          </Select>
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
          <Label htmlFor='coupon-max-uses'>Total uses (optional)</Label>
          <Input
            id='coupon-max-uses'
            value={maxUses}
            onChange={(event) => setMaxUses(event.target.value)}
            inputMode='numeric'
            placeholder='Unlimited'
          />
        </div>
        <div className='grid gap-1'>
          <Label htmlFor='coupon-max-per-user'>Uses per customer (optional)</Label>
          <Input
            id='coupon-max-per-user'
            value={maxUsesPerUser}
            onChange={(event) => setMaxUsesPerUser(event.target.value)}
            inputMode='numeric'
            placeholder='Unlimited'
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

      <Table className='mt-8 w-full border-collapse text-sm'>
        <TableHeader>
          <TableRow className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <TableHead className='py-2 font-medium'>Code</TableHead>
            <TableHead className='py-2 font-medium'>Discount</TableHead>
            <TableHead className='py-2 font-medium'>Min subtotal</TableHead>
            <TableHead className='py-2 font-medium'>Expires</TableHead>
            <TableHead className='py-2 font-medium'>Used</TableHead>
            <TableHead className='py-2 font-medium'>Active</TableHead>
            <TableHead className='py-2 font-medium'> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {coupons.map((item) => (
            <TableRow key={item.id} className='border-b border-[var(--line)]'>
              <TableCell className='py-2 font-mono'>{item.code}</TableCell>
              <TableCell className='py-2'>
                {item.type === 'percent' ? `${item.value}%` : formatUsd(item.value)}
              </TableCell>
              <TableCell className='py-2'>{formatUsd(item.minSubtotalCents)}</TableCell>
              <TableCell className='py-2'>
                {item.expiresAt ? new Date(item.expiresAt).toLocaleDateString() : '—'}
              </TableCell>
              <TableCell className='py-2'>
                {item.usageCount}
                {item.maxUses !== null ? ` / ${item.maxUses}` : ''}
                {item.maxUsesPerUser !== null ? ` (${item.maxUsesPerUser}/customer)` : ''}
              </TableCell>
              <TableCell className='py-2'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => onToggle(item.id, item.active)}
                >
                  {item.active ? 'Active' : 'Inactive'}
                </Button>
              </TableCell>
              <TableCell className='py-2 text-right'>
                <Button
                  type='button'
                  variant='destructive'
                  size='sm'
                  onClick={() => onDelete(item.id, item.code)}
                >
                  Delete
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {coupons.length === 0 && <p className='mt-4 text-sm'>No coupons yet.</p>}
    </section>
  )
}
