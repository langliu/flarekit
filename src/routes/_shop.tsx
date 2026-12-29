import { Outlet, createFileRoute } from '@tanstack/react-router'

import Footer from '../components/Footer'
import Header from '../components/Header'
import { fetchSession } from '../lib/session'

// Storefront pages. `session` only drives the header links; it guards nothing.
export const Route = createFileRoute('/_shop')({
  beforeLoad: async () => ({ session: await fetchSession() }),
  component: ShopLayout,
})

function ShopLayout() {
  const { session } = Route.useRouteContext()

  return (
    <>
      <Header session={session} />
      <main>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
