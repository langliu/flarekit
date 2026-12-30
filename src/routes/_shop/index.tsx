import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'

import ProductCard from '#/components/ProductCard'
import { fetchHome } from '#/lib/catalog'
import { useLocalized, useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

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
      <section className='page-wrap py-12 md:py-16'>
        <h1 className='display-title text-ink max-w-3xl'>{SITE_NAME}</h1>
        <p className='text-ink-soft mt-4 max-w-xl text-lg leading-7'>{t('home.tagline')}</p>
        <nav className='mt-8 flex flex-wrap gap-2' aria-label='Categories'>
          {categories.map((item) => (
            <Link
              key={item.id}
              to='/products'
              search={{ category: item.slug }}
              className='border-line bg-surface text-ink hover:border-line-strong rounded-full border px-4 py-2 text-sm leading-5 font-medium'
            >
              {localized({ en: item.nameEn, zh: item.nameZh })}
            </Link>
          ))}
          <Link
            to='/products'
            className='border-line bg-surface text-ink hover:border-line-strong rounded-full border px-4 py-2 text-sm leading-5 font-medium'
          >
            {t('home.allProducts')}
          </Link>
        </nav>
      </section>

      {featured.length > 0 && (
        <section className='page-wrap pb-12'>
          <div className='flex items-end justify-between gap-4'>
            <h2 className='section-title text-ink'>{t('home.featured')}</h2>
            <Link to='/products' className='text-link inline-flex items-center gap-2 text-sm'>
              {t('home.allProducts')}
              <ArrowRight aria-hidden className='size-4' />
            </Link>
          </div>
          <div className='mt-6 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3'>
            {featured.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </>
  )
}
