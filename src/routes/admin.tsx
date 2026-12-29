import { Outlet, createFileRoute, notFound, redirect } from '@tanstack/react-router'

import Header from '../components/Header'
import { fetchSession } from '../lib/session'

// Merchant admin. Visitors and regular customers get a 404 so the panel's
// existence is not revealed. As everywhere, the guard is UX only: every admin
// server function must call `requireAdmin` itself.
export const Route = createFileRoute('/admin')({
  beforeLoad: async ({ location }) => {
    const session = await fetchSession()
    if (!session) throw redirect({ to: '/login', search: { redirect: location.href } })
    if (!session.isAdmin) throw notFound()
    return { session }
  },
  component: AdminLayout,
})

function AdminLayout() {
  const { session } = Route.useRouteContext()

  return (
    <>
      <Header session={session} />
      <main className='px-4 py-10 sm:px-8'>
        <Outlet />
      </main>
    </>
  )
}
