import { Link, createFileRoute, notFound, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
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
  ORDER_STATUSES,
  fetchAdminOrder,
  refundOrder,
  updateOrderStatus,
} from '../../../lib/admin-orders'
import { formatMoney } from '../../../lib/format'
import { SITE_NAME } from '../../../lib/site'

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
  const [status, setStatus] = useState<OrderStatus>(order.status)
  const [trackingNumber, setTrackingNumber] = useState(order.trackingNumber ?? '')
  const [saving, setSaving] = useState(false)
  const [refunding, setRefunding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const canRefund = ['paid', 'shipped', 'delivered'].includes(order.status)

  const errorMessage = (cause: unknown, fallback: string) =>
    cause instanceof Error ? cause.message : fallback

  async function saveStatus() {
    setSaving(true)
    setError(null)
    try {
      await updateOrderStatus({ data: { id: order.id, status, trackingNumber } })
      await router.invalidate()
    } catch (cause) {
      setError(errorMessage(cause, 'Could not update status.'))
    } finally {
      setSaving(false)
    }
  }

  async function onRefund() {
    if (
      !window.confirm(
        'Refund this order through PayPal and return the items to stock? This cannot be undone.',
      )
    )
      return
    setRefunding(true)
    setError(null)
    try {
      await refundOrder({ data: { id: order.id } })
      await router.invalidate()
    } catch (cause) {
      setError(errorMessage(cause, 'Could not refund the order.'))
    } finally {
      setRefunding(false)
    }
  }

  return (
    <section>
      <p className='m-0 text-sm'>
        <Link to='/admin/orders' className='text-[var(--sea-ink-soft)] underline'>
          ← Orders
        </Link>
      </p>
      <h1 className='m-0 mt-3 text-2xl font-bold tracking-tight'>Order</h1>
      <p className='m-0 mt-1 font-mono text-sm text-[var(--sea-ink-soft)]'>{order.id}</p>

      <dl className='mt-6 grid max-w-xl gap-2 text-sm'>
        <div className='flex gap-3'>
          <dt className='w-28 text-[var(--sea-ink-soft)]'>Created</dt>
          <dd className='m-0'>{new Date(order.createdAt).toLocaleString()}</dd>
        </div>
        {order.paidAt && (
          <div className='flex gap-3'>
            <dt className='w-28 text-[var(--sea-ink-soft)]'>Paid</dt>
            <dd className='m-0'>{new Date(order.paidAt).toLocaleString()}</dd>
          </div>
        )}
        <div className='flex gap-3'>
          <dt className='w-28 text-[var(--sea-ink-soft)]'>Email</dt>
          <dd className='m-0'>{order.email ?? '—'}</dd>
        </div>
        <div className='flex gap-3'>
          <dt className='w-28 text-[var(--sea-ink-soft)]'>PayPal order</dt>
          <dd className='m-0 font-mono text-xs'>{order.paypalOrderId ?? '—'}</dd>
        </div>
        <div className='flex gap-3'>
          <dt className='w-28 text-[var(--sea-ink-soft)]'>Capture</dt>
          <dd className='m-0 font-mono text-xs'>{order.paypalCaptureId ?? '—'}</dd>
        </div>
        <div className='flex gap-3'>
          <dt className='w-28 shrink-0 text-[var(--sea-ink-soft)]'>Shipping</dt>
          <dd className='m-0 whitespace-pre-line'>{order.shippingAddress ?? '—'}</dd>
        </div>
        {order.shippedAt && (
          <div className='flex gap-3'>
            <dt className='w-28 text-[var(--sea-ink-soft)]'>Shipped</dt>
            <dd className='m-0'>{new Date(order.shippedAt).toLocaleString()}</dd>
          </div>
        )}
        {order.refundedAt && (
          <div className='flex gap-3'>
            <dt className='w-28 text-[var(--sea-ink-soft)]'>Refunded</dt>
            <dd className='m-0'>{new Date(order.refundedAt).toLocaleString()}</dd>
          </div>
        )}
      </dl>

      <Table className='mt-8 w-full max-w-xl border-collapse text-sm'>
        <TableHeader>
          <TableRow className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <TableHead className='py-2 font-medium'>Product</TableHead>
            <TableHead className='py-2 font-medium'>Variant</TableHead>
            <TableHead className='py-2 font-medium'>SKU</TableHead>
            <TableHead className='py-2 font-medium'>Qty</TableHead>
            <TableHead className='py-2 text-right font-medium'>Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {order.items.map((item) => (
            <TableRow key={item.id} className='border-b border-[var(--line)]'>
              <TableCell className='py-2'>
                <Link
                  to='/products/$slug'
                  params={{ slug: item.productSlug }}
                  className='underline'
                >
                  {item.productName}
                </Link>
              </TableCell>
              <TableCell className='py-2'>{item.variantName}</TableCell>
              <TableCell className='py-2 font-mono text-xs'>{item.sku}</TableCell>
              <TableCell className='py-2'>{item.quantity}</TableCell>
              <TableCell className='py-2 text-right'>
                {formatMoney(item.lineTotalCents, order.currency)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className='mt-4 text-right text-sm text-[var(--sea-ink-soft)]'>
        Subtotal: {formatMoney(order.subtotalCents, order.currency)} · Discount:{' '}
        {formatMoney(order.discountCents, order.currency)} · Shipping:{' '}
        {formatMoney(order.shippingCents, order.currency)} · Tax:{' '}
        {formatMoney(order.taxCents, order.currency)}
      </p>
      <p className='mt-1 text-right font-semibold'>
        Total: {formatMoney(order.totalCents, order.currency)}
      </p>

      <div className='mt-8 flex flex-wrap items-center gap-3'>
        <label className='flex items-center gap-2 text-sm'>
          Status
          <Select
            items={ORDER_STATUSES.map((value) => ({ value, label: value }))}
            value={status}
            onValueChange={(value) => value && setStatus(value as OrderStatus)}
          >
            <SelectTrigger className='w-32'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ORDER_STATUSES.map((value) => (
                <SelectItem key={value} value={value}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className='flex items-center gap-2 text-sm'>
          Tracking
          <Input
            value={trackingNumber}
            onChange={(event) => setTrackingNumber(event.target.value)}
            placeholder='Tracking number'
            className='w-48'
          />
        </label>
        <Button type='button' disabled={saving} onClick={saveStatus}>
          {saving ? 'Saving…' : 'Save status'}
        </Button>
        {canRefund && (
          <Button type='button' variant='destructive' disabled={refunding} onClick={onRefund}>
            {refunding ? 'Refunding…' : 'Refund via PayPal'}
          </Button>
        )}
        {error && <span className='text-destructive text-sm'>{error}</span>}
      </div>
    </section>
  )
}
