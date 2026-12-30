import { Link, Outlet, createFileRoute, redirect } from '@tanstack/react-router'

import Footer from '#/components/Footer'
import Header from '#/components/Header'
import { fetchFooterPages } from '#/lib/pages'
import { useT } from '#/lib/prefs-context'
import { fetchSession } from '#/lib/session'

// User account. The guard is navigation UX only; the data checks live in the
// server functions each page calls.
export const Route = createFileRoute('/account')({
  beforeLoad: async ({ location }) => {
    const session = await fetchSession()
    if (!session) throw redirect({ to: '/login', search: { redirect: location.href } })
    return { session }
  },
  loader: () => fetchFooterPages(),
  component: AccountLayout,
})

function AccountLayout() {
  const { session } = Route.useRouteContext()
  const pages = Route.useLoaderData()
  const t = useT()

  return (
    <div className='flex min-h-screen flex-col'>
      <Header session={session} />
      <main className='page-wrap max-w-4xl flex-1 py-12'>
        <nav aria-label={t('account.title')} className='mb-8 flex items-center gap-2'>
          <Link to='/account' activeOptions={{ exact: true }} className='account-tab'>
            {t('account.title')}
          </Link>
          <Link to='/account/addresses' className='account-tab'>
            {t('addresses.title')}
          </Link>
        </nav>
        <Outlet />
      </main>
      <Footer pages={pages} />
    </div>
  )
}
