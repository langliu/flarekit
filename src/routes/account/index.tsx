import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { deleteAccount } from '../../lib/account'
import { authClient } from '../../lib/auth-client'
import { fetchMyOrders } from '../../lib/checkout'
import { formatMoney } from '../../lib/format'
import { useT } from '../../lib/prefs-context'
import { SITE_NAME } from '../../lib/site'

export const Route = createFileRoute('/account/')({
  loader: () => fetchMyOrders(),
  head: () => ({ meta: [{ title: `Your account · ${SITE_NAME}` }] }),
  component: AccountHome,
})

function AccountHome() {
  const { session } = Route.useRouteContext()
  const orders = Route.useLoaderData()
  const t = useT()

  return (
    <>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>{t('account.title')}</h1>
      <p className='mt-2 text-[var(--sea-ink-soft)]'>
        {t('account.signedInAs')}{' '}
        <strong className='font-semibold text-[var(--sea-ink)]'>{session.user.email}</strong>
      </p>
      {session.isAdmin && (
        <p className='mt-4'>
          <Link to='/admin' className='underline'>
            {t('account.openAdmin')}
          </Link>
        </p>
      )}

      {session.user.image && (
        <img
          src={session.user.image}
          alt={session.user.name}
          className='mt-4 h-20 w-20 rounded-full border border-[var(--line)] object-cover'
        />
      )}

      <ProfileNameForm initialName={session.user.name} />
      <AvatarForm initialImage={session.user.image} />
      <ChangePasswordForm />
      <VerifyEmailSection email={session.user.email} />

      <p className='mt-4'>
        <Link to='/account/addresses' className='underline'>
          {t('addresses.title')}
        </Link>
      </p>

      <h2 className='mt-10 text-xl font-bold tracking-tight'>{t('account.orders')}</h2>
      {orders.length === 0 ? (
        <p className='mt-3 text-[var(--sea-ink-soft)]'>
          {t('account.noOrders')}{' '}
          <Link to='/products' className='underline'>
            {t('account.startShopping')}
          </Link>
        </p>
      ) : (
        <ul className='mt-4 grid gap-4'>
          {orders.map((order) => (
            <li key={order.id} className='rounded-2xl border border-[var(--line)] p-4'>
              <div className='flex flex-wrap items-baseline justify-between gap-2'>
                <Link
                  to='/account/orders/$id'
                  params={{ id: order.id }}
                  className='font-mono text-sm text-[var(--sea-ink-soft)] underline'
                >
                  {order.id}
                </Link>
                <span className='text-sm text-[var(--sea-ink-soft)]'>
                  {new Date(order.createdAt).toLocaleString()}
                </span>
              </div>
              <ul className='mt-3 grid gap-1 text-sm'>
                {order.items.map((item, index) => (
                  <li key={index}>
                    <Link
                      to='/products/$slug'
                      params={{ slug: item.productSlug }}
                      className='text-[var(--sea-ink)] underline-offset-4 hover:underline'
                    >
                      {item.productName}
                    </Link>{' '}
                    — {item.variantName} × {item.quantity}
                  </li>
                ))}
              </ul>
              <div className='mt-3 flex flex-wrap items-center justify-between gap-2'>
                <span
                  className={`text-sm font-semibold ${
                    ['paid', 'shipped', 'delivered'].includes(order.status)
                      ? 'text-[var(--sea-ink)]'
                      : ['failed', 'cancelled'].includes(order.status)
                        ? 'text-destructive'
                        : 'text-[var(--sea-ink-soft)]'
                  }`}
                >
                  {order.status}
                </span>
                <span className='font-semibold'>
                  {formatMoney(order.totalCents, order.currency)}
                </span>
              </div>
              {order.status === 'pending' && order.paypalOrderId && (
                <p className='mt-2 text-sm text-[var(--sea-ink-soft)]'>
                  {t('account.paymentNotCompleted')}{' '}
                  <Link
                    to='/checkout/success'
                    search={{ token: order.paypalOrderId }}
                    className='underline'
                  >
                    {t('account.checkPayment')}
                  </Link>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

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
    <form onSubmit={saveName} className='mt-6 flex flex-wrap items-center gap-3'>
      <label className='flex items-center gap-2 text-sm'>
        {t('account.displayName')}
        <Input value={name} onChange={(event) => setName(event.target.value)} className='w-auto' />
      </label>
      <Button type='submit' disabled={saving}>
        {saving ? t('account.saving') : t('account.save')}
      </Button>
      {message && <span className='text-sm text-[var(--sea-ink-soft)]'>{message}</span>}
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
    <form onSubmit={saveAvatar} className='mt-4 flex flex-wrap items-center gap-3'>
      <label className='flex items-center gap-2 text-sm'>
        {t('account.avatar')}
        <Input
          type='url'
          value={image}
          placeholder='https://…'
          onChange={(event) => setImage(event.target.value)}
          className='w-64'
        />
      </label>
      <Button type='submit' disabled={saving}>
        {saving ? t('account.saving') : t('account.avatarSave')}
      </Button>
      {message && <span className='text-sm text-[var(--sea-ink-soft)]'>{message}</span>}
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
    <form onSubmit={savePassword} className='mt-10 grid max-w-sm gap-3'>
      <h2 className='m-0 text-xl font-bold tracking-tight'>{t('account.passwordTitle')}</h2>
      <Input
        name='currentPassword'
        type='password'
        autoComplete='current-password'
        placeholder={t('account.currentPassword')}
        required
      />
      <Input
        name='newPassword'
        type='password'
        autoComplete='new-password'
        minLength={8}
        placeholder={t('account.newPassword')}
        required
      />
      <div className='flex items-center gap-3'>
        <Button type='submit' disabled={saving}>
          {saving ? t('account.saving') : t('account.passwordSave')}
        </Button>
        {message && <span className='text-sm text-[var(--sea-ink-soft)]'>{message}</span>}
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
    <div className='mt-10 flex flex-wrap items-center gap-3'>
      <h2 className='m-0 text-xl font-bold tracking-tight'>{t('account.verifyTitle')}</h2>
      <Button type='button' variant='outline' disabled={pending} onClick={resend}>
        {t('account.verifyResend')}
      </Button>
      {message && <span className='text-sm text-[var(--sea-ink-soft)]'>{message}</span>}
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
    <form onSubmit={onDelete} className='mt-12 grid max-w-sm gap-3'>
      <h2 className='m-0 text-xl font-bold tracking-tight'>{t('account.deleteTitle')}</h2>
      <p className='m-0 text-sm text-[var(--sea-ink-soft)]'>{t('account.deleteHint')}</p>
      <Input
        name='password'
        type='password'
        autoComplete='current-password'
        placeholder={t('account.deletePassword')}
        required
      />
      <Button type='submit' variant='destructive' disabled={pending}>
        {pending ? t('account.saving') : t('account.deleteSubmit')}
      </Button>
      {error && <p className='text-destructive m-0 text-sm'>{error}</p>}
    </form>
  )
}
