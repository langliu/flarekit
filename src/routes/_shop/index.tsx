import { Link, createFileRoute } from '@tanstack/react-router'

import ProductCard from '../../components/ProductCard'
import { fetchHome } from '../../lib/catalog'
import { useLocalized, useT } from '../../lib/prefs-context'
import { SITE_NAME } from '../../lib/site'

export const Route = createFileRoute('/_shop/')({
  loader: () => fetchHome(),
  component: Home,
})

function Home() {
  const { categories, featured } = Route.useLoaderData()
  const t = useT()
  const localized = useLocalized()

  return (
    <>
      <section className='page-wrap px-4 py-16 sm:py-24'>
        <h1 className='m-0 max-w-3xl text-4xl leading-tight font-bold tracking-tight text-[var(--sea-ink)] sm:text-6xl'>
          {SITE_NAME}
        </h1>
        <p className='mt-4 max-w-2xl text-base text-[var(--sea-ink-soft)] sm:text-lg'>
          {t('home.tagline')}
        </p>
        <nav className='mt-8 flex flex-wrap gap-2' aria-label='Categories'>
          {categories.map((item) => (
            <Link
              key={item.id}
              to='/products'
              search={{ category: item.slug }}
              className='rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-4 py-1.5 text-sm font-semibold text-[var(--sea-ink)] no-underline'
            >
              {localized({ en: item.nameEn, zh: item.nameZh })}
            </Link>
          ))}
          <Link
            to='/products'
            className='rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-4 py-1.5 text-sm font-semibold text-[var(--sea-ink)] no-underline'
          >
            {t('home.allProducts')}
          </Link>
        </nav>
      </section>

      {featured.length > 0 && (
        <section className='page-wrap px-4 pb-16'>
          <h2 className='m-0 text-xl font-bold tracking-tight text-[var(--sea-ink)]'>
            {t('home.featured')}
          </h2>
          <div className='mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3'>
            {featured.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
