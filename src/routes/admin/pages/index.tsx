import { Link, createFileRoute, useRouter } from '@tanstack/react-router'

import { Button } from '#/components/ui/button'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '#/components/ui/table'
import { deletePage, fetchAdminPages } from '#/lib/admin-pages'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/admin/pages/')({
  head: () => ({ meta: [{ title: `Pages · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminPages(),
  component: AdminPages,
})

function AdminPages() {
  const pages = Route.useLoaderData()
  const router = useRouter()
  const t = useT()

  async function onDelete(id: string, slug: string) {
    if (!window.confirm(t('admin.pages.deleteConfirm', { slug }))) return
    await deletePage({ data: { id } })
    await router.invalidate()
  }

  return (
    <section>
      <div className='flex items-center justify-between gap-4'>
        <h1 className='page-title m-0'>{t('admin.pages.title')}</h1>
        <Button render={<Link to='/admin/pages/new' />}>{t('admin.pages.new')}</Button>
      </div>
      <Table className='mt-6'>
        <TableHeader>
          <TableRow className='text-left'>
            <TableHead>{t('admin.common.slug')}</TableHead>
            <TableHead>{t('admin.pages.titleCol')}</TableHead>
            <TableHead>{t('admin.common.status')}</TableHead>
            <TableHead>{t('admin.pages.updated')}</TableHead>
            <TableHead> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pages.map((item) => (
            <TableRow key={item.id}>
              <TableCell className='font-mono'>
                <Link to='/admin/pages/$id' params={{ id: item.id }} className='text-link'>
                  {item.slug}
                </Link>
              </TableCell>
              <TableCell>{item.titleEn}</TableCell>
              <TableCell>
                {item.published ? t('admin.pages.published') : t('admin.pages.draft')}
              </TableCell>
              <TableCell>{new Date(item.updatedAt).toLocaleString()}</TableCell>
              <TableCell className='text-right'>
                <Button
                  type='button'
                  variant='destructive'
                  size='sm'
                  onClick={() => onDelete(item.id, item.slug)}
                >
                  {t('admin.common.delete')}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {pages.length === 0 && <p className='muted mt-4 text-sm'>{t('admin.pages.noPages')}</p>}
    </section>
  )
}
