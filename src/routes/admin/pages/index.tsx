import { Link, createFileRoute, useRouter } from '@tanstack/react-router'

import { Button } from '../../../components/ui/button'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '../../../components/ui/table'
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
      <Table className='mt-6 w-full border-collapse text-sm'>
        <TableHeader>
          <TableRow className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <TableHead className='py-2 font-medium'>Slug</TableHead>
            <TableHead className='py-2 font-medium'>Title</TableHead>
            <TableHead className='py-2 font-medium'>Status</TableHead>
            <TableHead className='py-2 font-medium'>Updated</TableHead>
            <TableHead className='py-2 font-medium'> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pages.map((item) => (
            <TableRow key={item.id} className='border-b border-[var(--line)]'>
              <TableCell className='py-2 font-mono'>
                <Link to='/admin/pages/$id' params={{ id: item.id }} className='underline'>
                  {item.slug}
                </Link>
              </TableCell>
              <TableCell className='py-2'>{item.titleEn}</TableCell>
              <TableCell className='py-2'>{item.published ? 'Published' : 'Draft'}</TableCell>
              <TableCell className='py-2'>{new Date(item.updatedAt).toLocaleString()}</TableCell>
              <TableCell className='py-2 text-right'>
                <Button
                  type='button'
                  variant='destructive'
                  size='sm'
                  onClick={() => onDelete(item.id, item.slug)}
                >
                  Delete
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {pages.length === 0 && <p className='mt-4 text-sm'>No pages yet.</p>}
    </section>
  )
}
