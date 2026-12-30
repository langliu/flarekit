import { createFileRoute } from '@tanstack/react-router'

import { PageForm } from '#/components/admin/PageForm'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/admin/pages/new')({
  head: () => ({ meta: [{ title: `New page · Admin · ${SITE_NAME}` }] }),
  component: NewPage,
})

function NewPage() {
  const t = useT()
  return (
    <section>
      <h1 className='page-title m-0 mb-6'>{t('admin.pages.new')}</h1>
      <PageForm page={null} />
    </section>
  )
}
