import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '#/components/ui/table'
import { createCoupon, deleteCoupon, fetchAdminCoupons, setCouponActive } from '#/lib/admin-coupons'
import { formatUsd } from '#/lib/format'
import { useErrorMessage, useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/admin/coupons/')({
  head: () => ({ meta: [{ title: `Coupons · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminCoupons(),
  component: AdminCoupons,
})

function AdminCoupons() {
  const coupons = Route.useLoaderData()
  const router = useRouter()
  const t = useT()
  const errorMessage = useErrorMessage()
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
      setError(
        type === 'percent' ? t('admin.coupons.percentInvalid') : t('admin.coupons.amountInvalid'),
      )
      return
    }
    if (!Number.isFinite(minSubtotalCents) || minSubtotalCents < 0) {
      setError(t('admin.coupons.minSubtotalInvalid'))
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
      setError(t('admin.coupons.limitsInvalid'))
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
      setError(errorMessage(cause, 'admin.coupons.createFailed'))
    } finally {
      setPending(false)
    }
  }

  async function onToggle(id: string, active: boolean) {
    await setCouponActive({ data: { id, active: !active } })
    await router.invalidate()
  }

  async function onDelete(id: string, couponCode: string) {
    if (!window.confirm(t('admin.coupons.deleteConfirm', { code: couponCode }))) return
    await deleteCoupon({ data: { id } })
    await router.invalidate()
  }

  return (
    <section>
      <h1 className='page-title m-0'>{t('admin.coupons.title')}</h1>

      <form onSubmit={onCreate} className='surface mt-6 grid max-w-2xl gap-4 p-6 sm:grid-cols-2'>
        <div className='grid gap-2'>
          <Label htmlFor='coupon-code'>{t('admin.coupons.code')}</Label>
          <Input
            id='coupon-code'
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder='WELCOME10'
            required
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='coupon-type'>{t('admin.coupons.type')}</Label>
          <Select
            items={[
              { value: 'percent', label: t('admin.coupons.percentOff') },
              { value: 'fixed', label: t('admin.coupons.fixedOff') },
            ]}
            value={type}
            onValueChange={(value) => value && setType(value as 'percent' | 'fixed')}
          >
            <SelectTrigger id='coupon-type' className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='percent'>{t('admin.coupons.percentOff')}</SelectItem>
              <SelectItem value='fixed'>{t('admin.coupons.fixedOff')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='coupon-value'>
            {type === 'percent' ? t('admin.coupons.percent') : t('admin.coupons.amount')}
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
        <div className='grid gap-2'>
          <Label htmlFor='coupon-min'>{t('admin.coupons.minSubtotal')}</Label>
          <Input
            id='coupon-min'
            value={minSubtotal}
            onChange={(event) => setMinSubtotal(event.target.value)}
            inputMode='decimal'
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='coupon-max-uses'>{t('admin.coupons.totalUses')}</Label>
          <Input
            id='coupon-max-uses'
            value={maxUses}
            onChange={(event) => setMaxUses(event.target.value)}
            inputMode='numeric'
            placeholder={t('admin.coupons.unlimited')}
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='coupon-max-per-user'>{t('admin.coupons.usesPerCustomer')}</Label>
          <Input
            id='coupon-max-per-user'
            value={maxUsesPerUser}
            onChange={(event) => setMaxUsesPerUser(event.target.value)}
            inputMode='numeric'
            placeholder={t('admin.coupons.unlimited')}
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='coupon-expires'>{t('admin.coupons.expires')}</Label>
          <Input
            id='coupon-expires'
            type='date'
            value={expires}
            onChange={(event) => setExpires(event.target.value)}
          />
        </div>
        <div className='flex items-end'>
          <Button type='submit' disabled={pending}>
            {pending ? t('admin.coupons.creating') : t('admin.coupons.create')}
          </Button>
        </div>
      </form>
      {error && (
        <p role='alert' className='text-danger mt-3 text-sm'>
          {error}
        </p>
      )}

      <Table className='mt-8'>
        <TableHeader>
          <TableRow className='text-left'>
            <TableHead>{t('admin.coupons.code')}</TableHead>
            <TableHead>{t('admin.common.discount')}</TableHead>
            <TableHead>{t('admin.coupons.minSubtotalCol')}</TableHead>
            <TableHead>{t('admin.coupons.expires')}</TableHead>
            <TableHead>{t('admin.coupons.used')}</TableHead>
            <TableHead>{t('admin.coupons.active')}</TableHead>
            <TableHead> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {coupons.map((item) => (
            <TableRow key={item.id}>
              <TableCell className='font-mono'>{item.code}</TableCell>
              <TableCell>
                {item.type === 'percent' ? `${item.value}%` : formatUsd(item.value)}
              </TableCell>
              <TableCell>{formatUsd(item.minSubtotalCents)}</TableCell>
              <TableCell>
                {item.expiresAt ? new Date(item.expiresAt).toLocaleDateString() : '—'}
              </TableCell>
              <TableCell>
                {item.usageCount}
                {item.maxUses !== null ? ` / ${item.maxUses}` : ''}
                {item.maxUsesPerUser !== null
                  ? ` ${t('admin.coupons.perCustomer', { count: item.maxUsesPerUser })}`
                  : ''}
              </TableCell>
              <TableCell>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => onToggle(item.id, item.active)}
                >
                  {item.active ? t('admin.coupons.active') : t('admin.coupons.inactive')}
                </Button>
              </TableCell>
              <TableCell className='text-right'>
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
      {coupons.length === 0 && <p className='muted mt-4 text-sm'>{t('admin.coupons.noCoupons')}</p>}
    </section>
  )
}
