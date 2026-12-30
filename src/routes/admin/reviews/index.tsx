import { createFileRoute, useRouter } from '@tanstack/react-router'

import { Button } from '#/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { useT } from '#/lib/prefs-context'
import { deleteReview, fetchAdminReviews, setReviewApproved } from '#/lib/reviews'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/admin/reviews/')({
  head: () => ({ meta: [{ title: `Reviews · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminReviews(),
  component: AdminReviews,
})

function AdminReviews() {
  const reviews = Route.useLoaderData()
  const router = useRouter()
  const t = useT()

  async function toggleApproved(id: string, approved: boolean) {
    await setReviewApproved({ data: { id, approved } })
    await router.invalidate()
  }

  async function onDelete(id: string) {
    if (!window.confirm(t('admin.reviews.deleteConfirm'))) return
    await deleteReview({ data: { id } })
    await router.invalidate()
  }

  return (
    <section>
      <h1 className='page-title m-0'>{t('admin.reviews.title')}</h1>
      <Table className='mt-6'>
        <TableHeader>
          <TableRow className='text-left'>
            <TableHead>{t('admin.dashboard.product')}</TableHead>
            <TableHead>{t('admin.reviews.author')}</TableHead>
            <TableHead>{t('admin.reviews.rating')}</TableHead>
            <TableHead>{t('admin.reviews.review')}</TableHead>
            <TableHead>{t('admin.common.status')}</TableHead>
            <TableHead> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reviews.map((item) => (
            <TableRow key={item.id}>
              <TableCell>{item.productName}</TableCell>
              <TableCell>{item.authorName}</TableCell>
              <TableCell>{item.rating} / 5</TableCell>
              <TableCell className='max-w-md whitespace-pre-line'>{item.body}</TableCell>
              <TableCell>
                {item.approved ? t('admin.reviews.approved') : t('admin.reviews.pending')}
              </TableCell>
              <TableCell className='text-right'>
                <div className='flex justify-end gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={() => toggleApproved(item.id, !item.approved)}
                  >
                    {item.approved ? t('admin.reviews.unapprove') : t('admin.reviews.approve')}
                  </Button>
                  <Button
                    type='button'
                    variant='destructive'
                    size='sm'
                    onClick={() => onDelete(item.id)}
                  >
                    {t('admin.common.delete')}
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {reviews.length === 0 && <p className='muted mt-4 text-sm'>{t('admin.reviews.noReviews')}</p>}
    </section>
  )
}
