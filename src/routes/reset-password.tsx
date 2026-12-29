import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { authClient } from '../lib/auth-client'
import { useT } from '../lib/prefs-context'
import { SITE_NAME } from '../lib/site'

export const Route = createFileRoute('/reset-password')({
  head: () => ({ meta: [{ title: `Reset password · ${SITE_NAME}` }] }),
  validateSearch: (search): { token?: string } => ({
    token: typeof search.token === 'string' && search.token ? search.token : undefined,
  }),
  component: ResetPassword,
})

function ResetPassword() {
  const t = useT()
  const { token } = Route.useSearch()
  const [done, setDone] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!token) return
    const form = new FormData(event.currentTarget)
    const newPassword = String(form.get('newPassword'))
    const confirm = String(form.get('confirm'))
    if (newPassword !== confirm) {
      setError(t('reset.mismatch'))
      return
    }
    setPending(true)
    setError(null)
    const { error: resetError } = await authClient.resetPassword({ newPassword, token })
    setPending(false)
    if (resetError) {
      setError(resetError.message ?? t('reset.invalid'))
      return
    }
    setDone(true)
  }

  return (
    <main className='page-wrap flex justify-center px-4 py-16'>
      <Card className='w-full max-w-sm'>
        <CardHeader>
          <CardTitle>{t('reset.title')}</CardTitle>
          <CardDescription>{done ? t('reset.done') : t('reset.title')}</CardDescription>
        </CardHeader>
        <CardContent>
          {done ? (
            <Button render={<Link to='/login' />} className='w-full'>
              {t('reset.goLogin')}
            </Button>
          ) : !token ? (
            <p role='alert' className='text-destructive m-0 text-sm'>
              {t('reset.invalid')}
            </p>
          ) : (
            <form className='grid gap-4' onSubmit={onSubmit}>
              <div className='grid gap-2'>
                <Label htmlFor='new-password'>{t('reset.newPassword')}</Label>
                <Input
                  id='new-password'
                  name='newPassword'
                  type='password'
                  autoComplete='new-password'
                  minLength={8}
                  required
                />
              </div>
              <div className='grid gap-2'>
                <Label htmlFor='confirm-password'>{t('reset.confirm')}</Label>
                <Input
                  id='confirm-password'
                  name='confirm'
                  type='password'
                  autoComplete='new-password'
                  minLength={8}
                  required
                />
              </div>
              {error && (
                <p role='alert' className='text-destructive m-0 text-sm'>
                  {error}
                </p>
              )}
              <Button type='submit' className='w-full' disabled={pending}>
                {pending ? t('reset.saving') : t('reset.submit')}
              </Button>
            </form>
          )}
          <p className='mt-4 text-sm'>
            <Link to='/login' className='underline'>
              {t('forgot.back')}
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  )
}
