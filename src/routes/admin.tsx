import {
  Link,
  Outlet,
  createFileRoute,
  notFound,
  redirect,
  useRouter,
  useRouterState,
} from '@tanstack/react-router'
import { useEffect } from 'react'

import LocaleSelect from '#/components/LocaleSelect'
import ThemeToggle from '#/components/ThemeToggle'
import { Button } from '#/components/ui/button'
import { canOpenAdmin } from '#/lib/admin-host'
import { authClient } from '#/lib/auth-client'
import { translate } from '#/lib/i18n'
import { usePrefs, useT } from '#/lib/prefs-context'
import { fetchSession } from '#/lib/session'
import { SITE_NAME } from '#/lib/site'

// Merchant admin. Visitors and regular customers get a 404 so the panel's
// existence is not revealed. As everywhere, the guard is UX only: every admin
// server function must call `requireAdmin` itself.
export const Route = createFileRoute('/admin')({
  beforeLoad: async ({ location }) => {
    const session = await fetchSession()
    if (!session) throw redirect({ to: '/login', search: { redirect: location.href } })
    if (!canOpenAdmin(session)) throw notFound()
  },
  component: AdminLayout,
})

const NAV = [
  { to: '/admin', label: 'admin.nav.dashboard' },
  { to: '/admin/products', label: 'admin.nav.products' },
  { to: '/admin/orders', label: 'admin.nav.orders' },
  { to: '/admin/categories', label: 'admin.nav.categories' },
  { to: '/admin/reviews', label: 'admin.nav.reviews' },
  { to: '/admin/coupons', label: 'admin.nav.coupons' },
  { to: '/admin/pages', label: 'admin.nav.pages' },
  { to: '/admin/settings', label: 'admin.nav.settings' },
] as const

function AdminLayout() {
  const router = useRouter()
  const t = useT()
  const { locale } = usePrefs()
  const pathname = useRouterState({ select: (state) => state.location.pathname })

  useEffect(() => {
    const titleKey =
      pathname === '/admin'
        ? 'admin.nav.dashboard'
        : pathname === '/admin/products'
          ? 'admin.nav.products'
          : pathname === '/admin/products/new'
            ? 'admin.products.new'
            : pathname.startsWith('/admin/products/')
              ? 'admin.products.edit'
              : pathname === '/admin/orders'
                ? 'admin.nav.orders'
                : pathname.startsWith('/admin/orders/')
                  ? 'admin.orders.detailTitle'
                  : pathname === '/admin/categories'
                    ? 'admin.nav.categories'
                    : pathname === '/admin/reviews'
                      ? 'admin.nav.reviews'
                      : pathname === '/admin/coupons'
                        ? 'admin.nav.coupons'
                        : pathname === '/admin/pages'
                          ? 'admin.nav.pages'
                          : pathname === '/admin/pages/new'
                            ? 'admin.pages.new'
                            : pathname.startsWith('/admin/pages/')
                              ? 'admin.pages.edit'
                              : 'admin.nav.settings'
    document.title = `${translate(locale, titleKey)} · ${translate(locale, 'admin.badge')} · ${SITE_NAME}`
  }, [locale, pathname])

  async function signOut() {
    await authClient.signOut()
    router.navigate({ to: '/login' })
  }

  return (
    <div className='bg-bg min-h-screen'>
      <header className='border-line bg-surface border-b'>
        <div className='mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-6'>
          <div className='flex min-w-0 items-center gap-3'>
            <Link to='/' className='text-ink flex items-center gap-2 font-semibold tracking-tight'>
              <span className='bg-brand text-brand-ink flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold'>
                F
              </span>
              <span className='truncate'>{SITE_NAME}</span>
            </Link>
            <span className='eyebrow hidden sm:inline'>{t('admin.badge')}</span>
          </div>
          <div className='flex items-center gap-2'>
            <ThemeToggle />
            <LocaleSelect />
            <Link to='/' className='nav-link'>
              {t('admin.storefront')}
            </Link>
            <Button type='button' variant='outline' size='sm' onClick={signOut}>
              {t('admin.signOut')}
            </Button>
          </div>
        </div>
      </header>
      <main className='mx-auto w-full max-w-7xl px-6 py-8'>
        <nav
          aria-label={t('admin.badge')}
          className='border-line mb-8 flex flex-wrap items-center gap-1 border-b pb-4'
        >
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === '/admin' }}
              className='account-tab'
            >
              {t(item.label)}
            </Link>
          ))}
        </nav>
        <Outlet />
      </main>
    </div>
  )
}
