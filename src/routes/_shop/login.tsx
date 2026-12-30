import { useNavigate } from '@tanstack/react-router'
import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { authClient } from '#/lib/auth-client'
import { useT } from '#/lib/prefs-context'
import { fetchSession } from '#/lib/session'
import { SITE_NAME } from '#/lib/site'

// Only same-app paths: "//host" would leave the site after login.
const safeRedirect = (value: unknown) =>
  typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : undefined

export const Route = createFileRoute('/_shop/login')({
  head: () => ({ meta: [{ title: `Sign in · ${SITE_NAME}` }] }),
  validateSearch: (search): { redirect?: string } => ({ redirect: safeRedirect(search.redirect) }),
  beforeLoad: async ({ search }) => {
    if (await fetchSession()) throw redirect({ href: search.redirect ?? '/account' })
  },
  component: Login,
})

function Login() {
  const navigate = useNavigate()
  const t = useT()
  const { redirect: redirectTo } = Route.useSearch()
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const isSignIn = mode === 'sign-in'

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email'))
    const password = String(form.get('password'))
    setPending(true)
    const result = isSignIn
      ? await authClient.signIn.email({ email, password })
      : await authClient.signUp.email({ email, password, name: String(form.get('name')) })
    setPending(false)
    if (result.error) {
      setError(result.error.message ?? t('login.genericError'))
      return
    }
    navigate({ href: redirectTo ?? '/account' })
  }

  function switchMode(next: 'sign-in' | 'sign-up') {
    setMode(next)
    setError(null)
  }

  return (
    <section className='page-wrap flex justify-center py-16'>
      <Card className='w-full max-w-md'>
        <CardHeader className='gap-4'>
          <div>
            <CardTitle>
              {isSignIn ? t('login.signInTitle', { site: SITE_NAME }) : t('login.createTitle')}
            </CardTitle>
            <CardDescription className='mt-2'>
              {isSignIn ? t('login.welcome') : t('login.join')}
            </CardDescription>
          </div>
          <div className='bg-surface-2 grid grid-cols-2 gap-1 rounded-lg p-1'>
            {(['sign-in', 'sign-up'] as const).map((value) => (
              <button
                key={value}
                type='button'
                onClick={() => switchMode(value)}
                aria-pressed={mode === value}
                className={
                  mode === value
                    ? 'bg-surface text-ink rounded-md px-3 py-2 text-sm font-medium shadow-sm'
                    : 'text-ink-soft hover:text-ink rounded-md px-3 py-2 text-sm'
                }
              >
                {value === 'sign-in' ? t('login.signIn') : t('login.signUp')}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          <form className='grid gap-4' onSubmit={onSubmit}>
            {!isSignIn && (
              <div className='grid gap-2'>
                <Label htmlFor='name'>{t('login.name')}</Label>
                <Input id='name' name='name' autoComplete='name' required />
              </div>
            )}
            <div className='grid gap-2'>
              <Label htmlFor='email'>{t('login.email')}</Label>
              <Input id='email' name='email' type='email' autoComplete='email' required />
            </div>
            <div className='grid gap-2'>
              <div className='flex items-center justify-between'>
                <Label htmlFor='password'>{t('login.password')}</Label>
                {isSignIn && (
                  <Link to='/forgot-password' className='text-ink-soft hover:text-brand text-xs'>
                    {t('login.forgot')}
                  </Link>
                )}
              </div>
              <Input
                id='password'
                name='password'
                type='password'
                autoComplete={isSignIn ? 'current-password' : 'new-password'}
                minLength={8}
                required
              />
            </div>
            {error && (
              <p role='alert' className='text-danger m-0 text-sm'>
                {error}
              </p>
            )}
            <Button type='submit' className='w-full' size='lg' disabled={pending}>
              {isSignIn ? t('login.signIn') : t('login.signUp')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </section>
  )
}
