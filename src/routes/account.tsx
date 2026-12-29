import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'

import Header from '../components/Header'
import { fetchSession } from '../lib/session'

// User account. The guard is navigation UX only; the data checks live in the
// server functions each page calls.
export const Route = createFileRoute('/account')({
  beforeLoad: async ({ location }) => {
    const session = await fetchSession()
    if (!session) throw redirect({ to: '/login', search: { redirect: location.href } })
    return { session }
  },
  component: AccountLayout,
})

function AccountLayout() {
  const { session } = Route.useRouteContext()

  return (
    <>
      <Header session={session} />
      <main className='page-wrap px-4 py-10'>
        <Outlet />
      </main>
    </>
  )
}
