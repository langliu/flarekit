import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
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
import { ORDER_STATUSES, exportOrdersCsv, fetchAdminOrders } from '#/lib/admin-orders'
import { formatMoney } from '#/lib/format'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/admin/orders/')({
  head: () => ({ meta: [{ title: `Orders · Admin · ${SITE_NAME}` }] }),
  validateSearch: (search): { status?: string; q?: string } => ({
    status:
      typeof search.status === 'string' &&
      (ORDER_STATUSES as readonly string[]).includes(search.status)
        ? search.status
        : undefined,
    q: typeof search.q === 'string' && search.q.trim() ? search.q.trim() : undefined,
  }),
  loaderDeps: ({ search }) => ({ status: search.status, q: search.q }),
  loader: ({ deps }) =>
    fetchAdminOrders({
      data: {
        status: deps.status as (typeof ORDER_STATUSES)[number] | undefined,
        q: deps.q,
      },
    }),
  component: AdminOrders,
})

function AdminOrders() {
  const orders = Route.useLoaderData()
  const { status, q } = Route.useSearch()
  const navigate = useNavigate()
  const t = useT()
  const [exporting, setExporting] = useState(false)
  const [qValue, setQValue] = useState(q ?? '')
  const [statusValue, setStatusValue] = useState(status ?? 'all')

  async function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await navigate({
      to: '/admin/orders',
      search: {
        q: qValue.trim() || undefined,
        status: statusValue === 'all' ? undefined : statusValue,
      },
    })
  }

  async function downloadCsv() {
    setExporting(true)
    try {
      const { csv, filename } = await exportOrdersCsv({
        data: {
          status: status as (typeof ORDER_STATUSES)[number] | undefined,
          q,
        },
      })
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      link.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  return (
    <section>
      <h1 className='page-title m-0'>{t('admin.orders.title')}</h1>

      <form onSubmit={applyFilters} className='surface mt-6 flex flex-wrap items-center gap-3 p-4'>
        <Input
          value={qValue}
          onChange={(event) => setQValue(event.target.value)}
          placeholder={t('admin.orders.searchPlaceholder')}
          className='w-56'
          aria-label={t('admin.orders.searchAria')}
        />
        <Select value={statusValue} onValueChange={(value) => setStatusValue(String(value))}>
          <SelectTrigger className='w-40' aria-label={t('admin.orders.filterStatusAria')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>{t('admin.orders.allStatuses')}</SelectItem>
            {ORDER_STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {t(`admin.status.${value}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type='submit' variant='outline'>
          {t('admin.orders.filter')}
        </Button>
        <Button type='button' variant='outline' disabled={exporting} onClick={downloadCsv}>
          {exporting ? t('admin.orders.exporting') : t('admin.orders.exportCsv')}
        </Button>
      </form>

      {orders.length === 0 ? (
        <p className='muted mt-6'>
          {q || status ? t('admin.orders.noMatch') : t('admin.orders.noOrders')}
        </p>
      ) : (
        <Table className='mt-6'>
          <TableHeader>
            <TableRow className='text-left'>
              <TableHead>{t('admin.orders.order')}</TableHead>
              <TableHead>{t('admin.orders.date')}</TableHead>
              <TableHead>{t('admin.common.email')}</TableHead>
              <TableHead>{t('admin.orders.items')}</TableHead>
              <TableHead>{t('admin.common.total')}</TableHead>
              <TableHead>{t('admin.common.status')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell className='font-mono text-xs'>
                  <Link to='/admin/orders/$id' params={{ id: order.id }} className='text-link'>
                    {order.id.slice(0, 8)}
                  </Link>
                </TableCell>
                <TableCell>{new Date(order.createdAt).toLocaleString()}</TableCell>
                <TableCell>{order.email ?? '—'}</TableCell>
                <TableCell>{order.itemCount}</TableCell>
                <TableCell>{formatMoney(order.totalCents, order.currency)}</TableCell>
                <TableCell>{t(`admin.status.${order.status}`)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}
