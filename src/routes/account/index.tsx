import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { deleteAccount } from '#/lib/account'
import { authClient } from '#/lib/auth-client'
import { fetchMyOrders } from '#/lib/checkout'
import { formatMoney } from '#/lib/format'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/account/')({
  loader: () => fetchMyOrders(),
  head: () => ({ meta: [{ title: `Your account · ${SITE_NAME}` }] }),
  component: AccountHome,
})

function statusClass(status: string) {
  if (['paid', 'shipped', 'delivered'].includes(status)) return 'bg-brand-soft text-brand'
  if (['failed', 'cancelled'].includes(status)) return 'bg-danger-soft text-danger'
  return 'bg-surface-2 text-ink-soft'
}

function AccountHome() {
  const { session } = Route.useRouteContext()
  const orders = Route.useLoaderData()
  const t = useT()

  return (
    <>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div>
          <h1 className='page-title m-0'>{t('account.title')}</h1>
          <p className='muted m-0 mt-2 text-sm'>
            {t('account.signedInAs')}{' '}
            <strong className='text-ink font-medium'>{session.user.email}</strong>
          </p>
        </div>
        {session.isAdmin && (
          <Button variant='outline' size='sm' render={<Link to='/admin' />}>
            {t('account.openAdmin')}
          </Button>
        )}
      </div>

      <section className='surface mt-8 p-6'>
        <h2 className='section-title m-0'>{t('account.orders')}</h2>
        {orders.length === 0 ? (
          <p className='muted m-0 mt-4 text-sm'>
            {t('account.noOrders')}{' '}
            <Link to='/products' className='text-link'>
              {t('account.startShopping')}
            </Link>
          </p>
        ) : (
          <ul className='divide-line m-0 mt-4 list-none divide-y p-0'>
            {orders.map((order) => (
              <li key={order.id} className='py-6 first:pt-0 last:pb-0'>
                <div className='flex flex-wrap items-start justify-between gap-4'>
                  <div className='min-w-0'>
                    <div className='flex flex-wrap items-baseline gap-3'>
                      <Link
                        to='/account/orders/$id'
                        params={{ id: order.id }}
                        className='text-ink hover:text-brand font-mono text-sm font-medium'
                      >
                        #{order.id.slice(0, 8)}
                      </Link>
                      <span className='muted text-xs'>
                        {new Date(order.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <ul className='muted m-0 mt-2 list-none p-0 text-sm'>
                      {order.items.map((item, index) => (
                        <li key={index}>
                          <Link
                            to='/products/$slug'
                            params={{ slug: item.productSlug }}
                            className='text-ink hover:text-brand'
                          >
                            {item.productName}
                          </Link>{' '}
                          — {item.variantName} × {item.quantity}
                        </li>
                      ))}
                    </ul>
                    {order.status === 'pending' && order.paypalOrderId && (
                      <p className='muted m-0 mt-2 text-sm'>
                        {t('account.paymentNotCompleted')}{' '}
                        <Link
                          to='/checkout/success'
                          search={{ token: order.paypalOrderId }}
                          className='text-link'
                        >
                          {t('account.checkPayment')}
                        </Link>
                      </p>
                    )}
                  </div>
                  <div className='flex flex-col items-end gap-2'>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${statusClass(order.status)}`}
                    >
                      {order.status}
                    </span>
                    <span className='price text-sm font-semibold'>
                      {formatMoney(order.totalCents, order.currency)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className='surface mt-6 p-6'>
        <h2 className='section-title m-0'>{t('account.profileTitle')}</h2>
        <div className='mt-6 flex items-center gap-4'>
          {session.user.image ? (
            <img
              src={session.user.image}
              alt={session.user.name}
              className='border-line size-16 rounded-full border object-cover'
            />
          ) : (
            <span className='bg-brand-soft text-brand flex size-16 shrink-0 items-center justify-center rounded-full text-xl font-semibold'>
              {session.user.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className='min-w-0'>
            <p className='text-ink m-0 font-medium'>{session.user.name}</p>
            <p className='muted m-0 truncate text-sm'>{session.user.email}</p>
          </div>
        </div>
        <ProfileNameForm initialName={session.user.name} />
        <AvatarForm initialImage={session.user.image} />
      </section>

      <section className='surface mt-6 p-6'>
        <h2 className='section-title m-0'>{t('account.securityTitle')}</h2>
        <ChangePasswordForm />
        <VerifyEmailSection email={session.user.email} />
      </section>

      <DeleteAccountForm />
    </>
  )
}

function ProfileNameForm({ initialName }: { initialName: string }) {
  const router = useRouter()
  const t = useT()
  const [name, setName] = useState(initialName)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function saveName(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setMessage(t('account.nameEmpty'))
      return
    }
    setSaving(true)
    setMessage(null)
    const { error } = await authClient.updateUser({ name: trimmed })
    setSaving(false)
    if (error) {
      setMessage(error.message ?? t('account.nameFailed'))
      return
    }
    setMessage(t('account.saved'))
    await router.invalidate()
  }

  return (
    <form onSubmit={saveName} className='mt-6 grid max-w-md gap-2'>
      <Label htmlFor='account-name'>{t('account.displayName')}</Label>
      <div className='flex gap-2'>
        <Input id='account-name' value={name} onChange={(event) => setName(event.target.value)} />
        <Button type='submit' disabled={saving}>
          {saving ? t('account.saving') : t('account.save')}
        </Button>
      </div>
      {message && <span className='muted text-sm'>{message}</span>}
    </form>
  )
}

function AvatarForm({ initialImage }: { initialImage: string | null }) {
  const router = useRouter()
  const t = useT()
  const [image, setImage] = useState(initialImage ?? '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function saveAvatar(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setMessage(null)
    const { error } = await authClient.updateUser({ image: image.trim() || null })
    setSaving(false)
    if (error) {
      setMessage(error.message ?? t('account.avatarFailed'))
      return
    }
    setMessage(t('account.saved'))
    await router.invalidate()
  }

  return (
    <form onSubmit={saveAvatar} className='mt-6 grid max-w-md gap-2'>
      <Label htmlFor='account-avatar'>{t('account.avatar')}</Label>
      <div className='flex gap-2'>
        <Input
          id='account-avatar'
          type='url'
          value={image}
          placeholder='https://…'
          onChange={(event) => setImage(event.target.value)}
        />
        <Button type='submit' disabled={saving}>
          {saving ? t('account.saving') : t('account.avatarSave')}
        </Button>
      </div>
      {message && <span className='muted text-sm'>{message}</span>}
    </form>
  )
}

function ChangePasswordForm() {
  const t = useT()
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function savePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaving(true)
    setMessage(null)
    const { error } = await authClient.changePassword({
      currentPassword: String(form.get('currentPassword')),
      newPassword: String(form.get('newPassword')),
      revokeOtherSessions: true,
    })
    setSaving(false)
    if (error) {
      setMessage(error.message ?? t('account.passwordFailed'))
      return
    }
    event.currentTarget.reset()
    setMessage(t('account.passwordChanged'))
  }

  return (
    <form onSubmit={savePassword} className='mt-6 grid max-w-md gap-4'>
      <div className='grid gap-2'>
        <Label htmlFor='account-current-password'>{t('account.currentPassword')}</Label>
        <Input
          id='account-current-password'
          name='currentPassword'
          type='password'
          autoComplete='current-password'
          required
        />
      </div>
      <div className='grid gap-2'>
        <Label htmlFor='account-new-password'>{t('account.newPassword')}</Label>
        <Input
          id='account-new-password'
          name='newPassword'
          type='password'
          autoComplete='new-password'
          minLength={8}
          required
        />
      </div>
      <div className='flex items-center gap-3'>
        <Button type='submit' disabled={saving}>
          {saving ? t('account.saving') : t('account.passwordSave')}
        </Button>
        {message && <span className='muted text-sm'>{message}</span>}
      </div>
    </form>
  )
}

function VerifyEmailSection({ email }: { email: string }) {
  const t = useT()
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function resend() {
    setPending(true)
    setMessage(null)
    const { error } = await authClient.sendVerificationEmail({
      email,
      callbackURL: '/account',
    })
    setPending(false)
    setMessage(error ? (error.message ?? t('account.verifyFailed')) : t('account.verifySent'))
  }

  return (
    <div className='border-line mt-6 border-t pt-6'>
      <h3 className='subsection-title m-0'>{t('account.verifyTitle')}</h3>
      <div className='mt-4 flex flex-wrap items-center gap-3'>
        <Button type='button' variant='outline' size='sm' disabled={pending} onClick={resend}>
          {t('account.verifyResend')}
        </Button>
        {message && <span className='muted text-sm'>{message}</span>}
      </div>
    </div>
  )
}

function DeleteAccountForm() {
  const t = useT()
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onDelete(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    if (!window.confirm(t('account.deleteHint'))) return
    setPending(true)
    setError(null)
    try {
      await deleteAccount({ data: { password: String(form.get('password')) } })
      await authClient.signOut()
      await router.navigate({ to: '/' })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('account.deleteFailed'))
    } finally {
      setPending(false)
    }
  }

  return (
    <section className='surface mt-6 p-6'>
      <h2 className='section-title m-0'>{t('account.dangerZone')}</h2>
      <form onSubmit={onDelete} className='mt-4 grid max-w-md gap-4'>
        <h3 className='subsection-title text-danger m-0'>{t('account.deleteTitle')}</h3>
        <p className='muted m-0 text-sm'>{t('account.deleteHint')}</p>
        <div className='grid gap-2'>
          <Label htmlFor='account-delete-password'>{t('account.deletePassword')}</Label>
          <Input
            id='account-delete-password'
            name='password'
            type='password'
            autoComplete='current-password'
            required
          />
        </div>
        <div className='flex items-center gap-3'>
          <Button type='submit' variant='destructive' disabled={pending}>
            {pending ? t('account.saving') : t('account.deleteSubmit')}
          </Button>
          {error && <p className='text-danger m-0 text-sm'>{error}</p>}
        </div>
      </form>
    </section>
  )
}
