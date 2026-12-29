import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import ProductCard from '../../../components/ProductCard'
import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select'
import { fetchProducts } from '../../../lib/catalog'
import { isProductSort, type ProductSort } from '../../../lib/catalog-shared'
import { useLocalized, useT } from '../../../lib/prefs-context'
import { SITE_NAME } from '../../../lib/site'

type ProductsSearch = {
  category?: string
  q?: string
  sort?: ProductSort
  page?: number
}

export const Route = createFileRoute('/_shop/products/')({
  head: () => ({ meta: [{ title: `Shop · ${SITE_NAME}` }] }),
  validateSearch: (search): ProductsSearch => {
    const result: ProductsSearch = {}
    if (typeof search.category === 'string' && search.category) result.category = search.category
    if (typeof search.q === 'string' && search.q) result.q = search.q
    if (typeof search.sort === 'string' && isProductSort(search.sort)) result.sort = search.sort
    if (typeof search.page === 'number' && Number.isInteger(search.page) && search.page > 1) {
      result.page = search.page
    }
    return result
  },
  loaderDeps: ({ search }) => ({
    category: search.category,
    q: search.q,
    sort: search.sort,
    page: search.page,
  }),
  loader: ({ deps }) =>
    fetchProducts({
      data: {
        categorySlug: deps.category,
        search: deps.q,
        sort: deps.sort,
        page: deps.page,
      },
    }),
  component: ProductsPage,
})

function ProductsPage() {
  const { categories, items, total, page, pageSize, sort, search } = Route.useLoaderData()
  const routeSearch = Route.useSearch()
  const navigate = useNavigate()
  const [query, setQuery] = useState(search)
  const t = useT()
  const localized = useLocalized()

  const sortOptions: { value: ProductSort; label: string }[] = [
    { value: 'newest', label: t('shop.sortNewest') },
    { value: 'price-asc', label: t('shop.sortPriceAsc') },
    { value: 'price-desc', label: t('shop.sortPriceDesc') },
    { value: 'name', label: t('shop.sortName') },
  ]

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  const chipClass = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-semibold no-underline ${
      active
        ? 'border-[var(--sea-ink)] bg-[var(--sea-ink)] text-[var(--bg)]'
        : 'border-[var(--chip-line)] bg-[var(--chip-bg)] text-[var(--sea-ink)]'
    }`

  function submitSearch(event: React.FormEvent) {
    event.preventDefault()
    navigate({
      to: '/products',
      search: (prev) => ({
        ...prev,
        q: query.trim() || undefined,
        page: undefined,
      }),
    })
  }

  function setPage(nextPage: number) {
    navigate({
      to: '/products',
      search: (prev) => ({
        ...prev,
        page: nextPage > 1 ? nextPage : undefined,
      }),
    })
  }

  return (
    <section className='page-wrap px-4 py-10'>
      <h1 className='m-0 text-3xl font-bold tracking-tight text-[var(--sea-ink)]'>
        {t('shop.title')}
      </h1>

      <nav className='mt-6 flex flex-wrap gap-2' aria-label='Categories'>
        <Link
          to='/products'
          search={{ q: routeSearch.q, sort: routeSearch.sort }}
          className={chipClass(!routeSearch.category)}
        >
          {t('shop.all')}
        </Link>
        {categories.map((item) => (
          <Link
            key={item.id}
            to='/products'
            search={{ category: item.slug, q: routeSearch.q, sort: routeSearch.sort }}
            className={chipClass(routeSearch.category === item.slug)}
          >
            {localized({ en: item.nameEn, zh: item.nameZh })} ({item.productCount})
          </Link>
        ))}
      </nav>

      <div className='mt-6 flex flex-wrap items-center gap-3'>
        <form onSubmit={submitSearch} className='flex flex-1 items-center gap-2 sm:max-w-md'>
          <Input
            type='search'
            value={query}
            placeholder={t('shop.search')}
            aria-label={t('shop.search')}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Button type='submit' variant='secondary'>
            {t('shop.searchButton')}
          </Button>
        </form>
        <label className='flex items-center gap-2 text-sm text-[var(--sea-ink-soft)]'>
          {t('shop.sort')}
          <Select
            value={sort}
            onValueChange={(value) =>
              navigate({
                to: '/products',
                search: (prev) => ({
                  ...prev,
                  sort: value && isProductSort(value) ? value : undefined,
                  page: undefined,
                }),
              })
            }
          >
            <SelectTrigger className='w-44' aria-label={t('shop.sort')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>

      {items.length === 0 ? (
        <p className='mt-10 text-[var(--sea-ink-soft)]'>
          {search.trim() ? t('shop.noResults') : t('shop.empty')}
        </p>
      ) : (
        <div className='mt-8 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4'>
          {items.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav className='mt-10 flex items-center justify-center gap-4' aria-label='Pagination'>
          <Button
            type='button'
            variant='outline'
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {t('shop.prev')}
          </Button>
          <span className='text-sm text-[var(--sea-ink-soft)]'>
            {t('shop.page', { page, total: totalPages })}
          </span>
          <Button
            type='button'
            variant='outline'
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            {t('shop.next')}
          </Button>
        </nav>
      )}
    </section>
  )
}
