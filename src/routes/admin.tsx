import { Link, Outlet, createFileRoute, notFound, redirect } from '@tanstack/react-router'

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
        <nav className='mb-6 flex flex-wrap gap-4 text-sm'>
          <Link
            to='/admin'
            activeOptions={{ exact: true }}
            activeProps={{ className: 'underline' }}
            className='no-underline'
          >
            Customers
          </Link>
          <Link
            to='/admin/products'
            activeProps={{ className: 'underline' }}
            className='no-underline'
          >
            Products
          </Link>
          <Link
            to='/admin/orders'
            activeProps={{ className: 'underline' }}
            className='no-underline'
          >
            Orders
          </Link>
          <Link
            to='/admin/categories'
            activeProps={{ className: 'underline' }}
            className='no-underline'
          >
            Categories
          </Link>
          <Link
            to='/admin/reviews'
            activeProps={{ className: 'underline' }}
            className='no-underline'
          >
            Reviews
          </Link>
          <Link
            to='/admin/coupons'
            activeProps={{ className: 'underline' }}
            className='no-underline'
          >
            Coupons
          </Link>
          <Link to='/admin/pages' activeProps={{ className: 'underline' }} className='no-underline'>
            Pages
          </Link>
          <Link
            to='/admin/settings'
            activeProps={{ className: 'underline' }}
            className='no-underline'
          >
            Settings
          </Link>
        </nav>
        <Outlet />
      </main>
    </>
  )
}
