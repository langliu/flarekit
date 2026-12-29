import { createFileRoute } from '@tanstack/react-router'

import { PageForm } from '../../../components/admin/PageForm'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/admin/pages/new')({
  head: () => ({ meta: [{ title: `New page · Admin · ${SITE_NAME}` }] }),
  component: NewPage,
})

function NewPage() {
  return (
    <section>
      <h1 className='m-0 mb-6 text-2xl font-bold tracking-tight'>New page</h1>
      <PageForm page={null} />
    </section>
  )
}
