import { Link, createFileRoute } from '@tanstack/react-router'

import ProductCard from '../../../components/ProductCard'
import { fetchProducts } from '../../../lib/catalog'
import { useLocalized, useT } from '../../../lib/prefs-context'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/_shop/products/')({
  head: () => ({ meta: [{ title: `Shop · ${SITE_NAME}` }] }),
  validateSearch: (search): { category?: string } =>
    typeof search.category === 'string' && search.category ? { category: search.category } : {},
  loaderDeps: ({ search }) => ({ category: search.category }),
  loader: ({ deps }) => fetchProducts({ data: { categorySlug: deps.category } }),
  component: ProductsPage,
})

function ProductsPage() {
  const { categories, items } = Route.useLoaderData()
  const { category } = Route.useSearch()
  const t = useT()
  const localized = useLocalized()

  const chipClass = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-semibold no-underline ${
      active
        ? 'border-[var(--sea-ink)] bg-[var(--sea-ink)] text-[var(--bg)]'
        : 'border-[var(--chip-line)] bg-[var(--chip-bg)] text-[var(--sea-ink)]'
    }`

  return (
    <section className='page-wrap px-4 py-10'>
      <h1 className='m-0 text-3xl font-bold tracking-tight text-[var(--sea-ink)]'>
        {t('shop.title')}
      </h1>

      <nav className='mt-6 flex flex-wrap gap-2' aria-label='Categories'>
        <Link to='/products' className={chipClass(!category)}>
          {t('shop.all')}
        </Link>
        {categories.map((item) => (
          <Link
            key={item.id}
            to='/products'
            search={{ category: item.slug }}
            className={chipClass(category === item.slug)}
          >
            {localized({ en: item.nameEn, zh: item.nameZh })} ({item.productCount})
          </Link>
        ))}
      </nav>

      {items.length === 0 ? (
        <p className='mt-10 text-[var(--sea-ink-soft)]'>{t('shop.empty')}</p>
      ) : (
        <div className='mt-8 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4'>
          {items.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      )}
    </section>
  )
}
