import { Link, createFileRoute } from '@tanstack/react-router'

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../components/ui/table'
import { fetchAdminDashboard } from '../../lib/admin-dashboard'
import { formatMoney } from '../../lib/format'
import { SITE_NAME } from '../../lib/site'
import { fetchUsers } from '../../lib/users'

export const Route = createFileRoute('/admin/')({
  head: () => ({ meta: [{ title: `Admin · ${SITE_NAME}` }] }),
  loader: async () => {
    const [users, dashboard] = await Promise.all([fetchUsers(), fetchAdminDashboard()])
    return { users, dashboard }
  },
  component: AdminHome,
})

function AdminHome() {
  const { users, dashboard } = Route.useLoaderData()
  const totalOrders = dashboard.statuses.reduce((sum, row) => sum + row.count, 0)

  return (
    <section>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>Dashboard</h1>

      <div className='mt-6 grid gap-4 sm:grid-cols-3'>
        <div className='rounded-xl border border-[var(--line)] p-4'>
          <p className='m-0 text-xs tracking-wide text-[var(--sea-ink-soft)] uppercase'>Orders</p>
          <p className='m-0 mt-1 text-2xl font-bold'>{totalOrders}</p>
          <p className='m-0 mt-1 text-xs text-[var(--sea-ink-soft)]'>
            {dashboard.statuses.map((row) => `${row.status}: ${row.count}`).join(' · ') ||
              'None yet'}
          </p>
        </div>
        <div className='rounded-xl border border-[var(--line)] p-4'>
          <p className='m-0 text-xs tracking-wide text-[var(--sea-ink-soft)] uppercase'>
            Paid revenue
          </p>
          {dashboard.revenue.length === 0 ? (
            <p className='m-0 mt-1 text-2xl font-bold'>—</p>
          ) : (
            dashboard.revenue.map((row) => (
              <p key={row.currency} className='m-0 mt-1 text-2xl font-bold'>
                {formatMoney(row.totalCents, row.currency)}
              </p>
            ))
          )}
        </div>
        <div className='rounded-xl border border-[var(--line)] p-4'>
          <p className='m-0 text-xs tracking-wide text-[var(--sea-ink-soft)] uppercase'>
            Customers
          </p>
          <p className='m-0 mt-1 text-2xl font-bold'>{dashboard.customers}</p>
        </div>
      </div>

      <h2 className='mt-10 text-xl font-bold tracking-tight'>
        Low stock (≤ {dashboard.lowStockThreshold})
      </h2>
      {dashboard.lowStock.length === 0 ? (
        <p className='mt-4 text-[var(--sea-ink-soft)]'>All variants are well stocked.</p>
      ) : (
        <Table className='mt-4 w-full border-collapse text-sm'>
          <TableHeader>
            <TableRow className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
              <TableHead className='py-2 font-medium'>Product</TableHead>
              <TableHead className='py-2 font-medium'>Variant</TableHead>
              <TableHead className='py-2 font-medium'>SKU</TableHead>
              <TableHead className='py-2 font-medium'>Stock</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dashboard.lowStock.map((row) => (
              <TableRow key={row.sku} className='border-b border-[var(--line)]'>
                <TableCell className='py-2'>
                  <Link
                    to='/admin/products/$id'
                    params={{ id: row.productId }}
                    className='underline'
                  >
                    {row.productName}
                  </Link>
                </TableCell>
                <TableCell className='py-2'>{row.variantName}</TableCell>
                <TableCell className='py-2 font-mono text-xs'>{row.sku}</TableCell>
                <TableCell className='py-2'>{row.stock}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <h2 className='mt-10 text-xl font-bold tracking-tight'>Customers</h2>
      <Table className='mt-4 w-full border-collapse text-sm'>
        <TableHeader>
          <TableRow className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <TableHead className='py-2 font-medium'>Name</TableHead>
            <TableHead className='py-2 font-medium'>Email</TableHead>
            <TableHead className='py-2 font-medium'>Role</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id} className='border-b border-[var(--line)]'>
              <TableCell className='py-2'>{user.name}</TableCell>
              <TableCell className='py-2'>{user.email}</TableCell>
              <TableCell className='py-2'>{user.role}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}
