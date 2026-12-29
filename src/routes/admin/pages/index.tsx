import { Link, createFileRoute, useRouter } from '@tanstack/react-router'

import { Button } from '../../../components/ui/button'
import { deletePage, fetchAdminPages } from '../../../lib/admin-pages'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/admin/pages/')({
  head: () => ({ meta: [{ title: `Pages · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminPages(),
  component: AdminPages,
})

function AdminPages() {
  const pages = Route.useLoaderData()
  const router = useRouter()

  async function onDelete(id: string, slug: string) {
    if (!window.confirm(`Delete page "${slug}"? This cannot be undone.`)) return
    await deletePage({ data: { id } })
    await router.invalidate()
  }

  return (
    <section>
      <div className='flex items-center justify-between gap-4'>
        <h1 className='m-0 text-2xl font-bold tracking-tight'>Pages</h1>
        <Button render={<Link to='/admin/pages/new' />}>New page</Button>
      </div>
      <table className='mt-6 w-full border-collapse text-sm'>
        <thead>
          <tr className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <th className='py-2 font-medium'>Slug</th>
            <th className='py-2 font-medium'>Title</th>
            <th className='py-2 font-medium'>Status</th>
            <th className='py-2 font-medium'>Updated</th>
            <th className='py-2 font-medium'> </th>
          </tr>
        </thead>
        <tbody>
          {pages.map((item) => (
            <tr key={item.id} className='border-b border-[var(--line)]'>
              <td className='py-2 font-mono'>
                <Link to='/admin/pages/$id' params={{ id: item.id }} className='underline'>
                  {item.slug}
                </Link>
              </td>
              <td className='py-2'>{item.titleEn}</td>
              <td className='py-2'>{item.published ? 'Published' : 'Draft'}</td>
              <td className='py-2'>{new Date(item.updatedAt).toLocaleString()}</td>
              <td className='py-2 text-right'>
                <Button
                  type='button'
                  variant='destructive'
                  size='sm'
                  onClick={() => onDelete(item.id, item.slug)}
                >
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {pages.length === 0 && <p className='mt-4 text-sm'>No pages yet.</p>}
    </section>
  )
}
