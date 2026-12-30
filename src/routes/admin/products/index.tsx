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
import { deleteProduct, fetchAdminProducts } from '#/lib/admin-products'
import { formatUsd } from '#/lib/format'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/admin/products/')({
  head: () => ({ meta: [{ title: `Products · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminProducts(),
  component: AdminProducts,
})

function AdminProducts() {
  const products = Route.useLoaderData()
  const router = useRouter()
  const t = useT()

  async function onDelete(id: string, name: string) {
    if (!window.confirm(t('admin.products.deleteConfirm', { name }))) return
    await deleteProduct({ data: { id } })
    await router.invalidate()
  }

  return (
    <section>
      <div className='flex items-center justify-between gap-4'>
        <h1 className='page-title m-0'>{t('admin.products.title')}</h1>
        <Button render={<Link to='/admin/products/new' />}>{t('admin.products.new')}</Button>
      </div>
      <Table className='mt-6'>
        <TableHeader>
          <TableRow className='text-left'>
            <TableHead> </TableHead>
            <TableHead>{t('admin.products.name')}</TableHead>
            <TableHead>{t('admin.common.status')}</TableHead>
            <TableHead>{t('admin.products.category')}</TableHead>
            <TableHead>{t('admin.products.price')}</TableHead>
            <TableHead>{t('admin.dashboard.stock')}</TableHead>
            <TableHead> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => (
            <TableRow key={product.id}>
              <TableCell>
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt='' className='size-10 rounded object-cover' />
                ) : (
                  <div className='bg-muted size-10 rounded' />
                )}
              </TableCell>
              <TableCell>
                <Link to='/admin/products/$id' params={{ id: product.id }} className='text-link'>
                  {product.nameEn}
                </Link>
                {product.featured && (
                  <span className='text-ink-soft ml-2 text-xs'>{t('admin.products.featured')}</span>
                )}
              </TableCell>
              <TableCell className='capitalize'>{product.status}</TableCell>
              <TableCell>{product.categoryNameEn}</TableCell>
              <TableCell>{formatUsd(product.priceCents)}</TableCell>
              <TableCell>{product.stock}</TableCell>
              <TableCell className='text-right'>
                <Button
                  type='button'
                  variant='destructive'
                  size='sm'
                  onClick={() => onDelete(product.id, product.nameEn)}
                >
                  {t('admin.common.delete')}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {products.length === 0 && (
        <p className='muted mt-4 text-sm'>{t('admin.products.noProducts')}</p>
      )}
    </section>
  )
}
