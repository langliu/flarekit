import { Link, createFileRoute, notFound } from '@tanstack/react-router'

import { fetchMyOrder } from '../../../lib/checkout'
import { formatMoney } from '../../../lib/format'
import { useT } from '../../../lib/prefs-context'
import { SITE_NAME } from '../../../lib/site'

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
        <Link to='/account' className='text-[var(--sea-ink-soft)] underline'>
          {t('account.back')}
        </Link>
      </p>
      <h1 className='m-0 mt-3 text-2xl font-bold tracking-tight'>{t('account.orderTitle')}</h1>
      <p className='m-0 mt-1 font-mono text-sm text-[var(--sea-ink-soft)]'>{order.id}</p>

      <dl className='mt-6 grid max-w-xl gap-2 text-sm'>
        <div className='flex gap-3'>
          <dt className='w-28 text-[var(--sea-ink-soft)]'>{t('account.placed')}</dt>
          <dd className='m-0'>{new Date(order.createdAt).toLocaleString()}</dd>
        </div>
        <div className='flex gap-3'>
          <dt className='w-28 text-[var(--sea-ink-soft)]'>{t('account.status')}</dt>
          <dd className='m-0 font-semibold'>{order.status}</dd>
        </div>
        {order.shippingAddress && (
          <div className='flex gap-3'>
            <dt className='w-28 shrink-0 text-[var(--sea-ink-soft)]'>{t('account.shipping')}</dt>
            <dd className='m-0 whitespace-pre-line'>{order.shippingAddress}</dd>
          </div>
        )}
      </dl>

      {order.status === 'pending' && order.paypalOrderId && (
        <p className='mt-4 text-sm text-[var(--sea-ink-soft)]'>
          {t('account.paymentNotCompleted')}{' '}
          <Link
            to='/checkout/success'
            search={{ token: order.paypalOrderId }}
            className='underline'
          >
            {t('account.checkPayment')}
          </Link>
        </p>
      )}

      <table className='mt-8 w-full max-w-xl border-collapse text-sm'>
        <thead>
          <tr className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <th className='py-2 font-medium'>{t('account.product')}</th>
            <th className='py-2 font-medium'>{t('account.variant')}</th>
            <th className='py-2 font-medium'>{t('account.qty')}</th>
            <th className='py-2 text-right font-medium'>{t('account.total')}</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.id} className='border-b border-[var(--line)]'>
              <td className='py-2'>
                <Link
                  to='/products/$slug'
                  params={{ slug: item.productSlug }}
                  className='underline'
                >
                  {item.productName}
                </Link>
              </td>
              <td className='py-2'>{item.variantName}</td>
              <td className='py-2'>{item.quantity}</td>
              <td className='py-2 text-right'>
                {formatMoney(item.lineTotalCents, order.currency)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className='mt-4 text-right font-semibold'>
        {t('account.total')}: {formatMoney(order.totalCents, order.currency)}
      </p>
    </section>
  )
}
