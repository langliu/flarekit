import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { useState } from 'react'

import { fetchProduct } from '../../../lib/catalog'
import { formatUsd } from '../../../lib/format'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/_shop/products/$slug')({
  loader: async ({ params }) => {
    const product = await fetchProduct({ data: { slug: params.slug } })
    if (!product) throw notFound()
    return product
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.nameEn ?? 'Product'} · ${SITE_NAME}` }],
  }),
  component: ProductDetail,
})

function ProductDetail() {
  const product = Route.useLoaderData()
  const [imageIndex, setImageIndex] = useState(0)
  const activeImage = product.images[imageIndex] ?? product.images[0]

  return (
    <section className='page-wrap px-4 py-10'>
      <p className='m-0 text-sm'>
        <Link
          to='/products'
          search={{ category: product.categorySlug }}
          className='text-[var(--sea-ink-soft)]'
        >
          ← {product.categoryNameEn}
        </Link>
      </p>

      <div className='mt-6 grid gap-10 md:grid-cols-2'>
        <div>
          {activeImage ? (
            <img
              src={activeImage.url}
              alt={activeImage.alt}
              className='aspect-square w-full rounded-2xl border border-[var(--line)] object-cover'
            />
          ) : (
            <div className='aspect-square w-full rounded-2xl bg-[var(--line)]' />
          )}
          {product.images.length > 1 && (
            <div className='mt-3 flex gap-3'>
              {product.images.map((image, index) => (
                <button
                  key={image.id}
                  type='button'
                  onClick={() => setImageIndex(index)}
                  aria-label={`Show image ${index + 1}`}
                  className={`cursor-pointer overflow-hidden rounded-xl border-2 p-0 ${
                    index === imageIndex ? 'border-[var(--sea-ink)]' : 'border-transparent'
                  }`}
                >
                  <img src={image.url} alt='' className='h-20 w-20 object-cover' />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className='m-0 text-3xl font-bold tracking-tight text-[var(--sea-ink)]'>
            {product.nameEn}
          </h1>
          <p className='m-0 mt-3 flex items-baseline gap-3'>
            <span className='text-2xl font-semibold text-[var(--sea-ink)]'>
              {formatUsd(product.priceCents)}
            </span>
            {product.compareAtCents ? (
              <span className='text-base text-[var(--sea-ink-soft)] line-through'>
                {formatUsd(product.compareAtCents)}
              </span>
            ) : null}
          </p>

          <div className='mt-6'>
            <p className='m-0 text-sm font-semibold text-[var(--sea-ink)]'>Options</p>
            <ul className='mt-3 grid gap-2'>
              {product.variants.map((variant) => (
                <li
                  key={variant.id}
                  className='flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--chip-bg)] px-4 py-3'
                >
                  <span className='text-[var(--sea-ink)]'>{variant.name}</span>
                  <span className='flex items-center gap-3 text-sm'>
                    {variant.priceCents != null && (
                      <span className='font-semibold text-[var(--sea-ink)]'>
                        {formatUsd(variant.priceCents)}
                      </span>
                    )}
                    <span
                      className={
                        variant.stock > 0 ? 'text-[var(--sea-ink-soft)]' : 'text-destructive'
                      }
                    >
                      {variant.stock > 0 ? 'In stock' : 'Sold out'}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className='mt-6 whitespace-pre-line text-[var(--sea-ink-soft)]'>
            {product.descriptionEn}
          </p>
        </div>
      </div>
    </section>
  )
}
