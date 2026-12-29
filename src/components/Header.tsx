import { Link, useRouter } from '@tanstack/react-router'

import { authClient } from '../lib/auth-client'
import { useCart } from '../lib/cart-store'
import { CURRENCY_CODES } from '../lib/currency'
import { usePrefs, useT } from '../lib/prefs-context'
import type { Session } from '../lib/session'
import { SITE_NAME } from '../lib/site'
import ThemeToggle from './ThemeToggle'
import { Button } from './ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

function PrefsControls() {
  const { locale, currency } = usePrefs()
  const t = useT()

  function setPref(name: 'locale' | 'currency', value: string) {
    document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`
    window.location.reload()
  }

  return (
    <>
      <Select
        items={[
          { value: 'en', label: 'English' },
          { value: 'zh', label: '中文' },
        ]}
        value={locale}
        onValueChange={(value) => value && setPref('locale', value)}
      >
        <SelectTrigger aria-label={t('footer.language')} size='sm'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='en'>English</SelectItem>
          <SelectItem value='zh'>中文</SelectItem>
        </SelectContent>
      </Select>
      <Select
        items={CURRENCY_CODES.map((code) => ({ value: code, label: code }))}
        value={currency}
        onValueChange={(value) => value && setPref('currency', value)}
      >
        <SelectTrigger aria-label={t('footer.currency')} size='sm'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {CURRENCY_CODES.map((code) => (
            <SelectItem key={code} value={code}>
              {code}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  )
}

export default function Header({ session }: { session: Session | null }) {
  const router = useRouter()
  const { count } = useCart()
  const t = useT()

  async function signOut() {
    await authClient.signOut()
    router.navigate({ to: '/' })
  }

  return (
    <header className='sticky top-0 z-50 border-b border-[var(--line)] bg-[var(--header-bg)] px-4 backdrop-blur-lg'>
      <nav className='page-wrap flex flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:py-4'>
        <h2 className='m-0 flex-shrink-0 text-base font-semibold tracking-tight'>
          <Link
            to='/'
            className='inline-flex items-center gap-2 rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-3 py-1.5 text-sm text-[var(--sea-ink)] no-underline shadow-[0_8px_24px_rgba(30,90,72,0.08)] sm:px-4 sm:py-2'
          >
            <span className='h-2 w-2 rounded-full bg-[linear-gradient(90deg,#56c6be,#7ed3bf)]' />
            {SITE_NAME}
          </Link>
        </h2>

        <Link to='/products' className='nav-link' activeProps={{ className: 'nav-link is-active' }}>
          {t('nav.shop')}
        </Link>

        <div className='ml-auto flex items-center gap-x-4 gap-y-1 text-sm font-semibold'>
          <Link to='/cart' className='nav-link' activeProps={{ className: 'nav-link is-active' }}>
            {count > 0 ? t('nav.cartCount', { count }) : t('nav.cart')}
          </Link>
          {session ? (
            <>
              {session.isAdmin && (
                <Link
                  to='/admin'
                  className='nav-link'
                  activeProps={{ className: 'nav-link is-active' }}
                >
                  {t('nav.admin')}
                </Link>
              )}
              <Link
                to='/account'
                className='nav-link'
                activeProps={{ className: 'nav-link is-active' }}
              >
                {t('nav.account')}
              </Link>
              <Button
                type='button'
                variant='link'
                size='xs'
                className='nav-link h-auto p-0'
                onClick={signOut}
              >
                {t('nav.signOut')}
              </Button>
            </>
          ) : (
            <Link
              to='/login'
              className='nav-link'
              activeProps={{ className: 'nav-link is-active' }}
            >
              {t('nav.signIn')}
            </Link>
          )}
          <PrefsControls />
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
