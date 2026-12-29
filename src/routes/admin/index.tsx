import { createFileRoute } from '@tanstack/react-router'

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../components/ui/table'
import { SITE_NAME } from '../../lib/site'
import { fetchUsers } from '../../lib/users'

export const Route = createFileRoute('/admin/')({
  head: () => ({ meta: [{ title: `Admin · ${SITE_NAME}` }] }),
  loader: () => fetchUsers(),
  component: AdminHome,
})

function AdminHome() {
  const users = Route.useLoaderData()

  return (
    <section>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>Customers</h1>
      <Table className='mt-6 w-full border-collapse text-sm'>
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
