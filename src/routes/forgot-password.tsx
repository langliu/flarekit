import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { authClient } from '../lib/auth-client'
import { useT } from '../lib/prefs-context'
import { SITE_NAME } from '../lib/site'

export const Route = createFileRoute('/forgot-password')({
  head: () => ({ meta: [{ title: `Reset password · ${SITE_NAME}` }] }),
  component: ForgotPassword,
})

function ForgotPassword() {
  const t = useT()
  const [sent, setSent] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email'))
    setPending(true)
    setError(null)
    const { error: resetError } = await authClient.requestPasswordReset({
      email,
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setPending(false)
    if (resetError) {
      setError(resetError.message ?? t('login.genericError'))
      return
    }
    setSent(true)
  }

  return (
    <main className='page-wrap flex justify-center px-4 py-16'>
      <Card className='w-full max-w-sm'>
        <CardHeader>
          <CardTitle>{t('forgot.title')}</CardTitle>
          <CardDescription>{sent ? t('forgot.sent') : t('forgot.hint')}</CardDescription>
        </CardHeader>
        <CardContent>
          {!sent && (
            <form className='grid gap-4' onSubmit={onSubmit}>
              <div className='grid gap-2'>
                <Label htmlFor='email'>{t('login.email')}</Label>
                <Input id='email' name='email' type='email' autoComplete='email' required />
              </div>
              {error && (
                <p role='alert' className='text-destructive m-0 text-sm'>
                  {error}
                </p>
              )}
              <Button type='submit' className='w-full' disabled={pending}>
                {pending ? t('forgot.sending') : t('forgot.submit')}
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
