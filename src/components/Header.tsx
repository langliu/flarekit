import { Link, useRouter } from '@tanstack/react-router'
import { LogOut, ShoppingBag, User } from 'lucide-react'

import LocaleSelect from '#/components/LocaleSelect'
import ThemeToggle from '#/components/ThemeToggle'
import { Button } from '#/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { authClient } from '#/lib/auth-client'
import { useCart } from '#/lib/cart-store'
import { CURRENCY_CODES } from '#/lib/currency'
import { usePrefs, useT } from '#/lib/prefs-context'
import type { Session } from '#/lib/session'
import { SITE_NAME } from '#/lib/site'

function PrefsControls() {
  const { currency } = usePrefs()
  const t = useT()

  function setPref(name: 'currency', value: string) {
    document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`
    window.location.reload()
  }

  return (
    <div className='flex items-center gap-1'>
      <LocaleSelect />
      <Select
        items={CURRENCY_CODES.map((code) => ({ value: code, label: code }))}
        value={currency}
        onValueChange={(value) => value && setPref('currency', value)}
      >
        <SelectTrigger
          aria-label={t('footer.currency')}
          size='sm'
          className='border-transparent bg-transparent'
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent align='end'>
          {CURRENCY_CODES.map((code) => (
            <SelectItem key={code} value={code}>
              {code}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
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
    <header className='border-line bg-header sticky top-0 z-50 border-b backdrop-blur-lg'>
      <nav className='page-wrap flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 py-3'>
        <Link to='/' className='text-ink inline-flex items-center gap-2'>
          <span className='bg-brand size-2 rounded-full' aria-hidden />
          <span className='text-lg leading-6 font-semibold tracking-tight'>{SITE_NAME}</span>
        </Link>

        <Link to='/products' className='nav-link ml-2'>
          {t('nav.shop')}
        </Link>

        <div className='ml-auto flex items-center gap-1'>
          <Link
            to='/cart'
            aria-label={count > 0 ? t('nav.cartCount', { count }) : t('nav.cart')}
            title={count > 0 ? t('nav.cartCount', { count }) : t('nav.cart')}
            className='nav-link'
          >
            <ShoppingBag aria-hidden className='size-4' />
            <span className='hidden sm:inline'>{t('nav.cart')}</span>
            {count > 0 && (
              <span className='bg-brand text-brand-ink price grid size-5 place-items-center rounded-full text-xs leading-none font-medium'>
                {count}
              </span>
            )}
          </Link>

          {session ? (
            <>
              {session.isAdmin && (
                // An absolute URL (ADMIN_HOST set) leaves the shop's origin, so it is a plain link.
                <a href={session.adminUrl ?? '/admin'} className='nav-link' title={t('nav.admin')}>
                  {t('nav.admin')}
                </a>
              )}
              <Link
                to='/account'
                aria-label={t('nav.account')}
                title={t('nav.account')}
                className='nav-link'
              >
                <User aria-hidden className='size-4' />
                <span className='hidden sm:inline'>{t('nav.account')}</span>
              </Link>
              <Button
                type='button'
                variant='ghost'
                size='icon-sm'
                className='nav-link'
                onClick={signOut}
                aria-label={t('nav.signOut')}
                title={t('nav.signOut')}
              >
                <LogOut aria-hidden />
              </Button>
            </>
          ) : (
            <Link to='/login' aria-label={t('nav.signIn')} className='nav-link'>
              <User aria-hidden className='size-4' />
              <span className='hidden sm:inline'>{t('nav.signIn')}</span>
            </Link>
          )}

          <ThemeToggle />
          <PrefsControls />
        </div>
      </nav>
    </header>
  )
}
