import { Link, createFileRoute, notFound, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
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
import { ORDER_STATUSES, fetchAdminOrder, refundOrder, updateOrderStatus } from '#/lib/admin-orders'
import { formatMoney } from '#/lib/format'
import { useErrorMessage, useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/admin/orders/$id')({
  loader: async ({ params }) => {
    const order = await fetchAdminOrder({ data: { id: params.id } })
    if (!order) throw notFound()
    return order
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `Order ${loaderData?.id.slice(0, 8) ?? ''} · Admin · ${SITE_NAME}` }],
  }),
  component: AdminOrderDetail,
})

type OrderStatus = (typeof ORDER_STATUSES)[number]

function AdminOrderDetail() {
  const order = Route.useLoaderData()
  const router = useRouter()
  const t = useT()
  const errorMessage = useErrorMessage()
  const [status, setStatus] = useState<OrderStatus>(order.status)
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber ?? '')
  const [saving, setSaving] = useState(false)
  const [refunding, setRefunding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const canRefund = ['paid', 'shipped', 'delivered'].includes(order.status)

  async function saveStatus() {
    setSaving(true)
    setError(null)
    try {
      await updateOrderStatus({ data: { id: order.id, status, trackingNumber } })
      await router.invalidate()
    } catch (cause) {
      setError(errorMessage(cause, 'admin.orders.statusFailed'))
    } finally {
      setSaving(false)
    }
  }

  async function onRefund() {
    if (!window.confirm(t('admin.orders.refundConfirm'))) return
    setRefunding(true)
    setError(null)
    try {
      await refundOrder({ data: { id: order.id } })
      await router.invalidate()
    } catch (cause) {
      setError(errorMessage(cause, 'admin.orders.refundFailed'))
    } finally {
      setRefunding(false)
    }
  }

  return (
    <section>
      <p className='m-0 text-sm'>
        <Link to='/admin/orders' className='text-link text-sm'>
          {t('admin.orders.back')}
        </Link>
      </p>
      <h1 className='page-title m-0 mt-4'>{t('admin.orders.detailTitle')}</h1>
      <p className='text-ink-soft m-0 mt-1 font-mono text-sm'>{order.id}</p>

      <dl className='surface m-0 mt-6 grid max-w-xl gap-3 p-6 text-sm'>
        <div className='flex gap-3'>
          <dt className='text-ink-soft w-28'>{t('admin.common.created')}</dt>
          <dd className='m-0'>{new Date(order.createdAt).toLocaleString()}</dd>
        </div>
        {order.paidAt && (
          <div className='flex gap-3'>
            <dt className='text-ink-soft w-28'>{t('admin.common.paid')}</dt>
            <dd className='m-0'>{new Date(order.paidAt).toLocaleString()}</dd>
          </div>
        )}
        <div className='flex gap-3'>
          <dt className='text-ink-soft w-28'>{t('admin.common.email')}</dt>
          <dd className='m-0'>{order.email ?? '—'}</dd>
        </div>
        <div className='flex gap-3'>
          <dt className='text-ink-soft w-28'>{t('admin.orders.paypalOrder')}</dt>
          <dd className='m-0 font-mono text-xs'>{order.paypalOrderId ?? '—'}</dd>
        </div>
        <div className='flex gap-3'>
          <dt className='text-ink-soft w-28'>{t('admin.orders.capture')}</dt>
          <dd className='m-0 font-mono text-xs'>{order.paypalCaptureId ?? '—'}</dd>
        </div>
        <div className='flex gap-3'>
          <dt className='text-ink-soft w-28 shrink-0'>{t('admin.common.shipping')}</dt>
          <dd className='m-0 whitespace-pre-line'>{order.shippingAddress ?? '—'}</dd>
        </div>
        {order.shippedAt && (
          <div className='flex gap-3'>
            <dt className='text-ink-soft w-28'>{t('admin.common.shipped')}</dt>
            <dd className='m-0'>{new Date(order.shippedAt).toLocaleString()}</dd>
          </div>
        )}
        {order.refundedAt && (
          <div className='flex gap-3'>
            <dt className='text-ink-soft w-28'>{t('admin.common.refunded')}</dt>
            <dd className='m-0'>{new Date(order.refundedAt).toLocaleString()}</dd>
          </div>
        )}
      </dl>

      <Table className='mt-8'>
        <TableHeader>
          <TableRow className='text-left'>
            <TableHead>{t('admin.dashboard.product')}</TableHead>
            <TableHead>{t('admin.dashboard.variant')}</TableHead>
            <TableHead>{t('admin.dashboard.sku')}</TableHead>
            <TableHead>{t('admin.common.qty')}</TableHead>
            <TableHead className='text-right'>{t('admin.common.total')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {order.items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <Link
                  to='/products/$slug'
                  params={{ slug: item.productSlug }}
                  className='text-link'
                >
                  {item.productName}
                </Link>
              </TableCell>
              <TableCell>{item.variantName}</TableCell>
              <TableCell className='font-mono text-xs'>{item.sku}</TableCell>
              <TableCell>{item.quantity}</TableCell>
              <TableCell className='text-right'>
                {formatMoney(item.lineTotalCents, order.currency)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className='text-ink-soft mt-4 text-right text-sm'>
        {t('admin.common.subtotal')}: {formatMoney(order.subtotalCents, order.currency)} ·{' '}
        {t('admin.common.discount')}: {formatMoney(order.discountCents, order.currency)} ·{' '}
        {t('admin.orders.shippingCost')}: {formatMoney(order.shippingCents, order.currency)} ·{' '}
        {t('admin.orders.tax')}: {formatMoney(order.taxCents, order.currency)}
      </p>
      <p className='mt-1 text-right font-semibold'>
        {t('admin.common.total')}: {formatMoney(order.totalCents, order.currency)}
      </p>

      <div className='mt-8 flex flex-wrap items-center gap-3'>
        <label className='flex items-center gap-2 text-sm'>
          {t('admin.common.status')}
          <Select
            items={ORDER_STATUSES.map((value) => ({ value, label: t(`admin.status.${value}`) }))}
            value={status}
            onValueChange={(value) => value && setStatus(value as OrderStatus)}
          >
            <SelectTrigger className='w-32'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ORDER_STATUSES.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`admin.status.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className='flex items-center gap-2 text-sm'>
          {t('admin.orders.tracking')}
          <Input
            value={trackingNumber}
            onChange={(event) => setTrackingNumber(event.target.value)}
            placeholder={t('admin.orders.trackingPlaceholder')}
            className='w-48'
          />
        </label>
        <Button type='button' disabled={saving} onClick={saveStatus}>
          {saving ? t('admin.common.saving') : t('admin.orders.saveStatus')}
        </Button>
        {canRefund && (
          <Button type='button' variant='destructive' disabled={refunding} onClick={onRefund}>
            {refunding ? t('admin.orders.refunding') : t('admin.orders.refundPaypal')}
          </Button>
        )}
        {error && <span className='text-danger text-sm'>{error}</span>}
      </div>
    </section>
  )
}
