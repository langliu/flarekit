import { useNavigate } from '@tanstack/react-router'
import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { authClient } from '../lib/auth-client'
import { useT } from '../lib/prefs-context'
import { fetchSession } from '../lib/session'
import { SITE_NAME } from '../lib/site'

// Only same-app paths: "//host" would leave the site after login.
const safeRedirect = (value: unknown) =>
  typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : undefined

export const Route = createFileRoute('/login')({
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

  return (
    <main className='page-wrap flex justify-center px-4 py-16'>
      <Card className='w-full max-w-sm'>
        <CardHeader>
          <CardTitle>
            {isSignIn ? t('login.signInTitle', { site: SITE_NAME }) : t('login.createTitle')}
          </CardTitle>
          <CardDescription>
            <Button
              type='button'
              variant='link'
              size='xs'
              className='h-auto p-0 underline'
              onClick={() => {
                setMode(isSignIn ? 'sign-up' : 'sign-in')
                setError(null)
              }}
            >
              {isSignIn ? t('login.signUp') : t('login.signInInstead')}
            </Button>
            {isSignIn ? t('login.ifNew') : t('login.ifHave')}
          </CardDescription>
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
              <Label htmlFor='password'>{t('login.password')}</Label>
              <Input
                id='password'
                name='password'
                type='password'
                autoComplete={isSignIn ? 'current-password' : 'new-password'}
                minLength={8}
                required
              />
              {isSignIn && (
                <Link to='/forgot-password' className='text-sm underline'>
                  {t('login.forgot')}
                </Link>
              )}
            </div>
            {error && (
              <p role='alert' className='text-destructive m-0 text-sm'>
                {error}
              </p>
            )}
            <Button type='submit' className='w-full' disabled={pending}>
              {isSignIn ? t('login.signIn') : t('login.signUp')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
