import { Link, createFileRoute } from '@tanstack/react-router'

import { SITE_NAME } from '../../lib/site'

export const Route = createFileRoute('/account/')({
  head: () => ({ meta: [{ title: `Your account · ${SITE_NAME}` }] }),
  component: AccountHome,
})

function AccountHome() {
  const { session } = Route.useRouteContext()

  return (
    <>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>Your account</h1>
      <p className='mt-2 text-[var(--sea-ink-soft)]'>
        Signed in as{' '}
        <strong className='font-semibold text-[var(--sea-ink)]'>{session.user.email}</strong>
      </p>
      {session.isAdmin && (
        <p className='mt-4'>
          <Link to='/admin' className='underline'>
            Open the admin panel
          </Link>
        </p>
      )}
    </>
  )
}
