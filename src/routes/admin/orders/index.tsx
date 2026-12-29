import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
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
import { ORDER_STATUSES, exportOrdersCsv, fetchAdminOrders } from '../../../lib/admin-orders'
import { formatMoney } from '../../../lib/format'
import { SITE_NAME } from '../../../lib/site'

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
      <h1 className='m-0 text-2xl font-bold tracking-tight'>Orders</h1>

      <form onSubmit={applyFilters} className='mt-4 flex flex-wrap items-center gap-3'>
        <Input
          value={qValue}
          onChange={(event) => setQValue(event.target.value)}
          placeholder='Order id or email'
          className='w-56'
          aria-label='Search orders'
        />
        <Select value={statusValue} onValueChange={(value) => setStatusValue(String(value))}>
          <SelectTrigger className='w-40' aria-label='Filter by status'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>All statuses</SelectItem>
            {ORDER_STATUSES.map((value) => (
              <SelectItem key={value} value={value}>
                {value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type='submit' variant='outline'>
          Filter
        </Button>
        <Button type='button' variant='outline' disabled={exporting} onClick={downloadCsv}>
          {exporting ? 'Exporting…' : 'Export CSV'}
        </Button>
      </form>

      {orders.length === 0 ? (
        <p className='mt-6 text-[var(--sea-ink-soft)]'>
          {q || status ? 'No orders match these filters.' : 'No orders yet.'}
        </p>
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
