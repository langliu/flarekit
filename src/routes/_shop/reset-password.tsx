import { Link, createFileRoute } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { authClient } from '#/lib/auth-client'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/_shop/reset-password')({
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
    <section className='page-wrap flex justify-center py-16'>
      <Card className='w-full max-w-md'>
        <CardHeader>
          <CardTitle>{t('reset.title')}</CardTitle>
          {done && <CardDescription>{t('reset.done')}</CardDescription>}
        </CardHeader>
        <CardContent>
          {done ? (
            <>
              <div className='bg-brand-soft text-ink mb-4 flex items-start gap-3 rounded-lg p-4 text-sm'>
                <Check className='text-brand mt-1 size-4 shrink-0' aria-hidden='true' />
                <p className='m-0'>{t('reset.done')}</p>
              </div>
              <Button render={<Link to='/login' />} className='w-full' size='lg'>
                {t('reset.goLogin')}
              </Button>
            </>
          ) : !token ? (
            <p role='alert' className='bg-danger-soft text-danger m-0 rounded-lg p-4 text-sm'>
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
                <p role='alert' className='text-danger m-0 text-sm'>
                  {error}
                </p>
              )}
              <Button type='submit' className='w-full' size='lg' disabled={pending}>
                {pending ? t('reset.saving') : t('reset.submit')}
              </Button>
            </form>
          )}
          <p className='mt-6 text-sm'>
            <Link to='/login' className='text-link'>
              {t('forgot.back')}
            </Link>
          </p>
        </CardContent>
      </Card>
    </section>
  )
}
