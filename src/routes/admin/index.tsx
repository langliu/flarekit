import { Link, createFileRoute } from '@tanstack/react-router'

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '#/components/ui/table'
import { fetchAdminDashboard } from '#/lib/admin-dashboard'
import { formatMoney } from '#/lib/format'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'
import { fetchUsers } from '#/lib/users'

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
  const t = useT()
  const totalOrders = dashboard.statuses.reduce((sum, row) => sum + row.count, 0)

  return (
    <section>
      <h1 className='page-title m-0'>{t('admin.dashboard.title')}</h1>

      <div className='mt-6 grid gap-4 sm:grid-cols-3'>
        <div className='surface p-6'>
          <p className='eyebrow m-0'>{t('admin.dashboard.orders')}</p>
          <p className='price m-0 mt-1 text-3xl font-semibold tracking-tight'>{totalOrders}</p>
          <p className='muted m-0 mt-1 text-xs'>
            {dashboard.statuses
              .map((row) => `${t(`admin.status.${row.status}`)}: ${row.count}`)
              .join(' · ') || t('admin.dashboard.noneYet')}
          </p>
        </div>
        <div className='surface p-6'>
          <p className='eyebrow m-0'>{t('admin.dashboard.revenue')}</p>
          {dashboard.revenue.length === 0 ? (
            <p className='price m-0 mt-1 text-3xl font-semibold tracking-tight'>—</p>
          ) : (
            dashboard.revenue.map((row) => (
              <p
                key={row.currency}
                className='price m-0 mt-1 text-3xl font-semibold tracking-tight'
              >
                {formatMoney(row.totalCents, row.currency)}
              </p>
            ))
          )}
        </div>
        <div className='surface p-6'>
          <p className='eyebrow m-0'>{t('admin.dashboard.customers')}</p>
          <p className='price m-0 mt-1 text-3xl font-semibold tracking-tight'>
            {dashboard.customers}
          </p>
        </div>
      </div>

      <h2 className='section-title mt-8'>
        {t('admin.dashboard.lowStock', { threshold: dashboard.lowStockThreshold })}
      </h2>
      {dashboard.lowStock.length === 0 ? (
        <p className='muted mt-4'>{t('admin.dashboard.wellStocked')}</p>
      ) : (
        <Table className='mt-4'>
          <TableHeader>
            <TableRow className='text-left'>
              <TableHead>{t('admin.dashboard.product')}</TableHead>
              <TableHead>{t('admin.dashboard.variant')}</TableHead>
              <TableHead>{t('admin.dashboard.sku')}</TableHead>
              <TableHead>{t('admin.dashboard.stock')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {dashboard.lowStock.map((row) => (
              <TableRow key={row.sku}>
                <TableCell>
                  <Link
                    to='/admin/products/$id'
                    params={{ id: row.productId }}
                    className='text-link'
                  >
                    {row.productName}
                  </Link>
                </TableCell>
                <TableCell>{row.variantName}</TableCell>
                <TableCell className='font-mono text-xs'>{row.sku}</TableCell>
                <TableCell>{row.stock}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <h2 className='section-title mt-8'>{t('admin.dashboard.customers')}</h2>
      <Table className='mt-4'>
        <TableHeader>
          <TableRow className='text-left'>
            <TableHead>{t('admin.dashboard.name')}</TableHead>
            <TableHead>{t('admin.common.email')}</TableHead>
            <TableHead>{t('admin.dashboard.role')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell>{user.name}</TableCell>
              <TableCell>{user.email}</TableCell>
              <TableCell>{user.role}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  )
}
