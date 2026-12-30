import { Link, createFileRoute, notFound } from '@tanstack/react-router'

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '#/components/ui/table'
import { fetchMyOrder } from '#/lib/checkout'
import { formatMoney } from '#/lib/format'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/account/orders/$id')({
  loader: async ({ params }) => {
    const order = await fetchMyOrder({ data: { id: params.id } })
    if (!order) throw notFound()
    return order
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `Order ${loaderData?.id.slice(0, 8) ?? ''} · ${SITE_NAME}` }],
  }),
  component: AccountOrderDetail,
})

function AccountOrderDetail() {
  const order = Route.useLoaderData()
  const t = useT()

  return (
    <section>
      <p className='m-0 text-sm'>
        <Link to='/account' className='text-link'>
          {t('account.back')}
        </Link>
      </p>
      <h1 className='page-title m-0 mt-4'>{t('account.orderTitle')}</h1>
      <p className='muted m-0 mt-2 font-mono text-sm'>#{order.id}</p>

      <dl className='surface m-0 mt-8 grid gap-4 p-6 text-sm'>
        <div className='grid gap-1 sm:grid-cols-[160px_1fr]'>
          <dt className='muted'>{t('account.placed')}</dt>
          <dd className='m-0'>{new Date(order.createdAt).toLocaleString()}</dd>
        </div>
        <div className='grid gap-1 sm:grid-cols-[160px_1fr]'>
          <dt className='muted'>{t('account.status')}</dt>
          <dd className='text-ink m-0 font-medium capitalize'>{order.status}</dd>
        </div>
        {order.trackingNumber && (
          <div className='grid gap-1 sm:grid-cols-[160px_1fr]'>
            <dt className='muted'>{t('account.tracking')}</dt>
            <dd className='m-0 font-mono'>{order.trackingNumber}</dd>
          </div>
        )}
        {order.shippingAddress && (
          <div className='grid gap-1 sm:grid-cols-[160px_1fr]'>
            <dt className='muted'>{t('account.shipping')}</dt>
            <dd className='m-0 whitespace-pre-line'>{order.shippingAddress}</dd>
          </div>
        )}
      </dl>

      {order.status === 'pending' && order.paypalOrderId && (
        <p className='muted mt-4 text-sm'>
          {t('account.paymentNotCompleted')}{' '}
          <Link
            to='/checkout/success'
            search={{ token: order.paypalOrderId }}
            className='text-link'
          >
            {t('account.checkPayment')}
          </Link>
        </p>
      )}

      <h2 className='section-title m-0 mt-8'>{t('account.orders')}</h2>
      <Table className='mt-4'>
        <TableHeader>
          <TableRow>
            <TableHead>{t('account.product')}</TableHead>
            <TableHead>{t('account.variant')}</TableHead>
            <TableHead>{t('account.qty')}</TableHead>
            <TableHead className='text-right'>{t('account.total')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {order.items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>
                <Link
                  to='/products/$slug'
                  params={{ slug: item.productSlug }}
                  className='text-ink hover:text-brand font-medium'
                >
                  {item.productName}
                </Link>
              </TableCell>
              <TableCell className='muted'>{item.variantName}</TableCell>
              <TableCell className='price'>{item.quantity}</TableCell>
              <TableCell className='price text-right'>
                {formatMoney(item.lineTotalCents, order.currency)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className='price mt-6 flex items-baseline justify-end gap-3 text-sm'>
        <span className='muted'>{t('account.total')}</span>
        <span className='text-lg font-semibold'>
          {formatMoney(order.totalCents, order.currency)}
        </span>
      </div>
    </section>
  )
}
