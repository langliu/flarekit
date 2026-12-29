import { createFileRoute, useRouter } from '@tanstack/react-router'

import { Button } from '../../../components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table'
import { deleteReview, fetchAdminReviews, setReviewApproved } from '../../../lib/reviews'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/admin/reviews/')({
  head: () => ({ meta: [{ title: `Reviews · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminReviews(),
  component: AdminReviews,
})

function AdminReviews() {
  const reviews = Route.useLoaderData()
  const router = useRouter()

  async function toggleApproved(id: string, approved: boolean) {
    await setReviewApproved({ data: { id, approved } })
    await router.invalidate()
  }

  async function onDelete(id: string) {
    if (!window.confirm('Delete this review? This cannot be undone.')) return
    await deleteReview({ data: { id } })
    await router.invalidate()
  }

  return (
    <section>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>Reviews</h1>
      <Table className='mt-6 w-full border-collapse text-sm'>
        <TableHeader>
          <TableRow className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <TableHead className='py-2 font-medium'>Product</TableHead>
            <TableHead className='py-2 font-medium'>Author</TableHead>
            <TableHead className='py-2 font-medium'>Rating</TableHead>
            <TableHead className='py-2 font-medium'>Review</TableHead>
            <TableHead className='py-2 font-medium'>Status</TableHead>
            <TableHead className='py-2 font-medium'> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reviews.map((item) => (
            <TableRow key={item.id} className='border-b border-[var(--line)]'>
              <TableCell className='py-2'>{item.productName}</TableCell>
              <TableCell className='py-2'>{item.authorName}</TableCell>
              <TableCell className='py-2'>{item.rating} / 5</TableCell>
              <TableCell className='max-w-md py-2 whitespace-pre-line'>{item.body}</TableCell>
              <TableCell className='py-2'>{item.approved ? 'Approved' : 'Pending'}</TableCell>
              <TableCell className='py-2 text-right'>
                <div className='flex justify-end gap-2'>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={() => toggleApproved(item.id, !item.approved)}
                  >
                    {item.approved ? 'Unapprove' : 'Approve'}
                  </Button>
                  <Button
                    type='button'
                    variant='destructive'
                    size='sm'
                    onClick={() => onDelete(item.id)}
                  >
                    Delete
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {reviews.length === 0 && <p className='mt-4 text-sm'>No reviews yet.</p>}
    </section>
  )
}
