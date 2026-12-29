import { Link, createFileRoute } from '@tanstack/react-router'

import { fetchMyOrders } from '../../lib/checkout'
import { formatMoney } from '../../lib/format'
import { SITE_NAME } from '../../lib/site'

export const Route = createFileRoute('/account/')({
  loader: () => fetchMyOrders(),
  head: () => ({ meta: [{ title: `Your account · ${SITE_NAME}` }] }),
  component: AccountHome,
})

function AccountHome() {
  const { session } = Route.useRouteContext()
  const orders = Route.useLoaderData()

  return (
    <>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>Your account</h1>
      <p className='mt-2 text-[var(--sea-ink-soft)]'>
        Signed in as{' '}
        <strong className='font-semibold text-[var(--sea-ink)]'>{session.user.email}</strong>
      </p>
      {session.isAdmin && (
        <p className='mt-4'>
          <Link to='/admin' className='underline'>
            Open the admin panel
          </Link>
        </p>
      )}

      <h2 className='mt-10 text-xl font-bold tracking-tight'>Orders</h2>
      {orders.length === 0 ? (
        <p className='mt-3 text-[var(--sea-ink-soft)]'>
          You have no orders yet.{' '}
          <Link to='/products' className='underline'>
            Start shopping
          </Link>
        </p>
      ) : (
        <ul className='mt-4 grid gap-4'>
          {orders.map((order) => (
            <li key={order.id} className='rounded-2xl border border-[var(--line)] p-4'>
              <div className='flex flex-wrap items-baseline justify-between gap-2'>
                <span className='font-mono text-sm text-[var(--sea-ink-soft)]'>{order.id}</span>
                <span className='text-sm text-[var(--sea-ink-soft)]'>
                  {new Date(order.createdAt).toLocaleString()}
                </span>
              </div>
              <ul className='mt-3 grid gap-1 text-sm'>
                {order.items.map((item, index) => (
                  <li key={index}>
                    <Link
                      to='/products/$slug'
                      params={{ slug: item.productSlug }}
                      className='text-[var(--sea-ink)] underline-offset-4 hover:underline'
                    >
                      {item.productName}
                    </Link>{' '}
                    — {item.variantName} × {item.quantity}
                  </li>
                ))}
              </ul>
              <div className='mt-3 flex flex-wrap items-center justify-between gap-2'>
                <span
                  className={`text-sm font-semibold ${
                    order.status === 'paid'
                      ? 'text-[var(--sea-ink)]'
                      : order.status === 'failed'
                        ? 'text-destructive'
                        : 'text-[var(--sea-ink-soft)]'
                  }`}
                >
                  {order.status}
                </span>
                <span className='font-semibold'>
                  {formatMoney(order.totalCents, order.currency)}
                </span>
              </div>
              {order.status === 'pending' && order.paypalOrderId && (
                <p className='mt-2 text-sm text-[var(--sea-ink-soft)]'>
                  Payment not completed.{' '}
                  <Link
                    to='/checkout/success'
                    search={{ token: order.paypalOrderId }}
                    className='underline'
                  >
                    Check payment status
                  </Link>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
