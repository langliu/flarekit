import { Outlet, createFileRoute, notFound } from '@tanstack/react-router'

import Footer from '#/components/Footer'
import Header from '#/components/Header'
import { fetchFooterPages } from '#/lib/pages'
import { fetchSession } from '#/lib/session'

// Storefront pages. `session` only drives the header links; it guards nothing.
export const Route = createFileRoute('/_shop')({
  beforeLoad: async () => {
    const session = await fetchSession()
    // The admin host does not serve the shop: no shop page may run with the merchant's cookie.
    if (session?.onAdminHost) throw notFound()
    return { session }
  },
  loader: () => fetchFooterPages(),
  component: ShopLayout,
})

function ShopLayout() {
  const { session } = Route.useRouteContext()
  const pages = Route.useLoaderData()

  return (
    <div className='flex min-h-screen flex-col'>
      <Header session={session} />
      <main className='flex-1'>
        <Outlet />
      </main>
      <Footer pages={pages} />
    </div>
  )
}
