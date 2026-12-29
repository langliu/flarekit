import { Link, createFileRoute } from '@tanstack/react-router'

import { fetchAdminOrders } from '../../../lib/admin-orders'
import { formatMoney } from '../../../lib/format'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/admin/orders/')({
  head: () => ({ meta: [{ title: `Orders · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminOrders(),
  component: AdminOrders,
})

function AdminOrders() {
  const orders = Route.useLoaderData()

  return (
    <section>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>Orders</h1>
      {orders.length === 0 ? (
        <p className='mt-6 text-[var(--sea-ink-soft)]'>No orders yet.</p>
      ) : (
        <table className='mt-6 w-full border-collapse text-sm'>
          <thead>
            <tr className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
              <th className='py-2 font-medium'>Order</th>
              <th className='py-2 font-medium'>Date</th>
              <th className='py-2 font-medium'>Email</th>
              <th className='py-2 font-medium'>Items</th>
              <th className='py-2 font-medium'>Total</th>
              <th className='py-2 font-medium'>Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id} className='border-b border-[var(--line)]'>
                <td className='py-2 font-mono text-xs'>
                  <Link to='/admin/orders/$id' params={{ id: order.id }} className='underline'>
                    {order.id.slice(0, 8)}
                  </Link>
                </td>
                <td className='py-2'>{new Date(order.createdAt).toLocaleString()}</td>
                <td className='py-2'>{order.email ?? '—'}</td>
                <td className='py-2'>{order.itemCount}</td>
                <td className='py-2'>{formatMoney(order.totalCents, order.currency)}</td>
                <td className='py-2'>{order.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
