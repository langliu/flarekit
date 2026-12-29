import { Link, createFileRoute } from '@tanstack/react-router'

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../../components/ui/table'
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
        <Table className='mt-6 w-full border-collapse text-sm'>
          <TableHeader>
            <TableRow className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
              <TableHead className='py-2 font-medium'>Order</TableHead>
              <TableHead className='py-2 font-medium'>Date</TableHead>
              <TableHead className='py-2 font-medium'>Email</TableHead>
              <TableHead className='py-2 font-medium'>Items</TableHead>
              <TableHead className='py-2 font-medium'>Total</TableHead>
              <TableHead className='py-2 font-medium'>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id} className='border-b border-[var(--line)]'>
                <TableCell className='py-2 font-mono text-xs'>
                  <Link to='/admin/orders/$id' params={{ id: order.id }} className='underline'>
                    {order.id.slice(0, 8)}
                  </Link>
                </TableCell>
                <TableCell className='py-2'>{new Date(order.createdAt).toLocaleString()}</TableCell>
                <TableCell className='py-2'>{order.email ?? '—'}</TableCell>
                <TableCell className='py-2'>{order.itemCount}</TableCell>
                <TableCell className='py-2'>
                  {formatMoney(order.totalCents, order.currency)}
                </TableCell>
                <TableCell className='py-2'>{order.status}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}
