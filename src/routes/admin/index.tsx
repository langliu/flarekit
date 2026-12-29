import { createFileRoute } from '@tanstack/react-router'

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
      <table className='mt-6 w-full border-collapse text-sm'>
        <thead>
          <tr className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <th className='py-2 font-medium'>Name</th>
            <th className='py-2 font-medium'>Email</th>
            <th className='py-2 font-medium'>Role</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className='border-b border-[var(--line)]'>
              <td className='py-2'>{user.name}</td>
              <td className='py-2'>{user.email}</td>
              <td className='py-2'>{user.role}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
