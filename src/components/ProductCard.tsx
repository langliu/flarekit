import { Link } from '@tanstack/react-router'

import type { ProductCardData } from '#/lib/catalog'
import { useLocalized, usePrice } from '#/lib/prefs-context'

export default function ProductCard({ product }: { product: ProductCardData }) {
  const localized = useLocalized()
  const price = usePrice()

  return (
    <Link to='/products/$slug' params={{ slug: product.slug }} className='group block'>
      <div className='bg-surface-2 border-line overflow-hidden rounded-xl border'>
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.imageAlt}
            loading='lazy'
            className='aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105'
          />
        ) : (
          <div className='aspect-square w-full' />
        )}
      </div>
      <div className='flex items-start justify-between gap-2 pt-3 sm:gap-4'>
        <div className='min-w-0'>
          <p className='text-ink m-0 text-sm leading-5 font-medium'>
            {localized({ en: product.nameEn, zh: product.nameZh })}
          </p>
          <p className='text-ink-faint m-0 pt-1 text-xs leading-4'>
            {localized({ en: product.categoryNameEn, zh: product.categoryNameZh })}
          </p>
        </div>
        <p className='price text-ink m-0 flex flex-col items-end gap-1 text-sm leading-5 font-medium'>
          <span>{price(product.priceCents)}</span>
          {product.compareAtCents && (
            <span className='text-ink-faint text-xs leading-4 font-normal line-through'>
              {price(product.compareAtCents)}
            </span>
          )}
        </p>
      </div>
    </Link>
  )
}
