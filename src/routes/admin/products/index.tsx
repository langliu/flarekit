import { Link, createFileRoute, useRouter } from '@tanstack/react-router'

import { Button } from '../../../components/ui/button'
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
      <table className='mt-6 w-full border-collapse text-sm'>
        <thead>
          <tr className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <th className='py-2 font-medium'> </th>
            <th className='py-2 font-medium'>Name</th>
            <th className='py-2 font-medium'>Status</th>
            <th className='py-2 font-medium'>Category</th>
            <th className='py-2 font-medium'>Price</th>
            <th className='py-2 font-medium'>Stock</th>
            <th className='py-2 font-medium'> </th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id} className='border-b border-[var(--line)]'>
              <td className='py-2'>
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt='' className='size-10 rounded object-cover' />
                ) : (
                  <div className='bg-muted size-10 rounded' />
                )}
              </td>
              <td className='py-2'>
                <Link to='/admin/products/$id' params={{ id: product.id }} className='underline'>
                  {product.nameEn}
                </Link>
                {product.featured && (
                  <span className='ml-2 text-xs text-[var(--sea-ink-soft)]'>Featured</span>
                )}
              </td>
              <td className='py-2 capitalize'>{product.status}</td>
              <td className='py-2'>{product.categoryNameEn}</td>
              <td className='py-2'>{formatUsd(product.priceCents)}</td>
              <td className='py-2'>{product.stock}</td>
              <td className='py-2 text-right'>
                <Button
                  type='button'
                  variant='destructive'
                  size='sm'
                  onClick={() => onDelete(product.id, product.nameEn)}
                >
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {products.length === 0 && <p className='mt-4 text-sm'>No products yet.</p>}
    </section>
  )
}
