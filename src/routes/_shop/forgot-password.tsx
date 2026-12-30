import { Link, createFileRoute } from '@tanstack/react-router'
import { MailCheck } from 'lucide-react'
import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { authClient } from '#/lib/auth-client'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/_shop/forgot-password')({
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
    <section className='page-wrap flex justify-center py-16'>
      <Card className='w-full max-w-md'>
        <CardHeader>
          <CardTitle>{t('forgot.title')}</CardTitle>
          <CardDescription>{t('forgot.hint')}</CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className='bg-brand-soft text-ink flex items-start gap-3 rounded-lg p-4 text-sm'>
              <MailCheck className='text-brand mt-1 size-4 shrink-0' aria-hidden='true' />
              <p className='m-0'>{t('forgot.sent')}</p>
            </div>
          ) : (
            <form className='grid gap-4' onSubmit={onSubmit}>
              <div className='grid gap-2'>
                <Label htmlFor='email'>{t('login.email')}</Label>
                <Input id='email' name='email' type='email' autoComplete='email' required />
              </div>
              {error && (
                <p role='alert' className='text-danger m-0 text-sm'>
                  {error}
                </p>
              )}
              <Button type='submit' className='w-full' size='lg' disabled={pending}>
                {pending ? t('forgot.sending') : t('forgot.submit')}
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
