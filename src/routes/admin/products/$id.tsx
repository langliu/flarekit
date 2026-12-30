import { createFileRoute, notFound } from '@tanstack/react-router'

import { ProductForm } from '#/components/admin/ProductForm'
import { fetchAdminProduct } from '#/lib/admin-products'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/admin/products/$id')({
  loader: async ({ params }) => {
    const result = await fetchAdminProduct({ data: { id: params.id } })
    if (!result.product) throw notFound()
    return { categories: result.categories, product: result.product }
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.product.nameEn ?? 'Product'} · Admin · ${SITE_NAME}` }],
  }),
  component: EditProduct,
})

function EditProduct() {
  const { categories, product } = Route.useLoaderData()
  const t = useT()

  return (
    <section>
      <h1 className='page-title m-0 mb-6'>{t('admin.products.edit')}</h1>
      <ProductForm categories={categories} product={product} />
    </section>
  )
}
