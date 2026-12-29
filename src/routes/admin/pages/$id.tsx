import { createFileRoute, notFound } from '@tanstack/react-router'

import { PageForm } from '../../../components/admin/PageForm'
import { fetchAdminPage } from '../../../lib/admin-pages'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/admin/pages/$id')({
  loader: async ({ params }) => {
    const page = await fetchAdminPage({ data: { id: params.id } })
    if (!page) throw notFound()
    return page
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.titleEn ?? 'Page'} · Admin · ${SITE_NAME}` }],
  }),
  component: EditPage,
})

function EditPage() {
  const page = Route.useLoaderData()
  return (
    <section>
      <h1 className='m-0 mb-6 text-2xl font-bold tracking-tight'>Edit page</h1>
      <PageForm page={page} />
    </section>
  )
}
