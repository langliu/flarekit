import { Link } from '@tanstack/react-router'

import type { ProductCardData } from '../lib/catalog'
import { formatUsd } from '../lib/format'

export default function ProductCard({ product }: { product: ProductCardData }) {
  return (
    <Link to='/products/$slug' params={{ slug: product.slug }} className='group block no-underline'>
      <div className='overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--chip-bg)]'>
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.imageAlt}
            loading='lazy'
            className='aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105'
          />
        ) : (
          <div className='aspect-square w-full bg-[var(--line)]' />
        )}
      </div>
      <div className='mt-3 flex items-start justify-between gap-3'>
        <div>
          <p className='m-0 font-semibold text-[var(--sea-ink)]'>{product.nameEn}</p>
          <p className='m-0 text-sm text-[var(--sea-ink-soft)]'>{product.categoryNameEn}</p>
        </div>
        <p className='m-0 flex flex-col items-end font-semibold text-[var(--sea-ink)]'>
          <span>{formatUsd(product.priceCents)}</span>
          {product.compareAtCents ? (
            <span className='text-xs font-normal text-[var(--sea-ink-soft)] line-through'>
              {formatUsd(product.compareAtCents)}
            </span>
          ) : null}
        </p>
      </div>
    </Link>
  )
}
