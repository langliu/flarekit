import { createFileRoute } from '@tanstack/react-router'

import { SITE_NAME } from '../../lib/site'

export const Route = createFileRoute('/_shop/')({ component: Home })

function Home() {
  return (
    <section className='page-wrap px-4 py-16 sm:py-24'>
      <h1 className='m-0 max-w-3xl text-4xl leading-tight font-bold tracking-tight text-[var(--sea-ink)] sm:text-6xl'>
        {SITE_NAME}
      </h1>
      <p className='mt-4 max-w-2xl text-base text-[var(--sea-ink-soft)] sm:text-lg'>
        Products are coming soon.
      </p>
    </section>
  )
}
