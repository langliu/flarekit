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
import { deleteProduct, fetchAdminProducts } from '../../../lib/admin-products'
import { formatUsd } from '../../../lib/format'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/admin/products/')({
  head: () => ({ meta: [{ title: `Products · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminProducts(),
  component: AdminProducts,
})

function AdminProducts() {
  const products = Route.useLoaderData()
  const router = useRouter()

  async function onDelete(id: string, name: string) {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return
    await deleteProduct({ data: { id } })
    await router.invalidate()
  }

  return (
    <section>
      <div className='flex items-center justify-between gap-4'>
        <h1 className='m-0 text-2xl font-bold tracking-tight'>Products</h1>
        <Button render={<Link to='/admin/products/new' />}>New product</Button>
      </div>
      <Table className='mt-6 w-full border-collapse text-sm'>
        <TableHeader>
          <TableRow className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <TableHead className='py-2 font-medium'> </TableHead>
            <TableHead className='py-2 font-medium'>Name</TableHead>
            <TableHead className='py-2 font-medium'>Status</TableHead>
            <TableHead className='py-2 font-medium'>Category</TableHead>
            <TableHead className='py-2 font-medium'>Price</TableHead>
            <TableHead className='py-2 font-medium'>Stock</TableHead>
            <TableHead className='py-2 font-medium'> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => (
            <TableRow key={product.id} className='border-b border-[var(--line)]'>
              <TableCell className='py-2'>
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt='' className='size-10 rounded object-cover' />
                ) : (
                  <div className='bg-muted size-10 rounded' />
                )}
              </TableCell>
              <TableCell className='py-2'>
                <Link to='/admin/products/$id' params={{ id: product.id }} className='underline'>
                  {product.nameEn}
                </Link>
                {product.featured && (
                  <span className='ml-2 text-xs text-[var(--sea-ink-soft)]'>Featured</span>
                )}
              </TableCell>
              <TableCell className='py-2 capitalize'>{product.status}</TableCell>
              <TableCell className='py-2'>{product.categoryNameEn}</TableCell>
              <TableCell className='py-2'>{formatUsd(product.priceCents)}</TableCell>
              <TableCell className='py-2'>{product.stock}</TableCell>
              <TableCell className='py-2 text-right'>
                <Button
                  type='button'
                  variant='destructive'
                  size='sm'
                  onClick={() => onDelete(product.id, product.nameEn)}
                >
                  Delete
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {products.length === 0 && <p className='mt-4 text-sm'>No products yet.</p>}
    </section>
  )
}
