import { createFileRoute } from '@tanstack/react-router'

import { ProductForm } from '#/components/admin/ProductForm'
import { fetchAdminProduct } from '#/lib/admin-products'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/admin/products/new')({
  head: () => ({ meta: [{ title: `New product · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminProduct({ data: { id: null } }),
  component: NewProduct,
})

function NewProduct() {
  const { categories } = Route.useLoaderData()
  const t = useT()

  return (
    <section>
      <h1 className='page-title m-0 mb-6'>{t('admin.products.new')}</h1>
      <ProductForm categories={categories} product={null} />
    </section>
  )
}
