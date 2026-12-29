import { Link, createFileRoute, notFound, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import ProductCard from '../../../components/ProductCard'
import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select'
import { Textarea } from '../../../components/ui/textarea'
import { useCart } from '../../../lib/cart-store'
import { fetchProduct } from '../../../lib/catalog'
import { useLocalized, usePrice, useT } from '../../../lib/prefs-context'
import { fetchProductReviews, submitReview } from '../../../lib/reviews'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/_shop/products/$slug')({
  loader: async ({ params }) => {
    const product = await fetchProduct({ data: { slug: params.slug } })
    if (!product) throw notFound()
    const reviews = await fetchProductReviews({ data: { productId: product.id } })
    return { product, reviews }
  },
  head: ({ loaderData }) => {
    const title = `${loaderData?.product.nameEn ?? 'Product'} · ${SITE_NAME}`
    const description = loaderData?.product.descriptionEn.slice(0, 160)
    return {
      meta: [
        { title },
        ...(description
          ? [
              { name: 'description', content: description },
              { property: 'og:title', content: title },
              { property: 'og:description', content: description },
              { property: 'og:type', content: 'product' },
            ]
          : []),
      ],
    }
  },
  component: ProductDetail,
})

function Stars({ rating }: { rating: number }) {
  return (
    <span aria-hidden='true' className='text-[var(--star, #e0a800)]'>
      {'★'.repeat(rating)}
      {'☆'.repeat(Math.max(0, 5 - rating))}
    </span>
  )
}

function ProductDetail() {
  const { product, reviews } = Route.useLoaderData()
  const { session } = Route.useRouteContext()
  const router = useRouter()
  const [imageIndex, setImageIndex] = useState(0)
  const [variantId, setVariantId] = useState(
    () =>
      product.variants.find((variant) => variant.stock > 0)?.id ?? product.variants[0]?.id ?? '',
  )
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const [rating, setRating] = useState('5')
  const [reviewBody, setReviewBody] = useState('')
  const [reviewPending, setReviewPending] = useState(false)
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewError, setReviewError] = useState<string | null>(null)
  const { addItem } = useCart()
  const t = useT()
  const localized = useLocalized()
  const price = usePrice()
  const activeImage = product.images[imageIndex] ?? product.images[0]
  const selectedVariant = product.variants.find((variant) => variant.id === variantId)
  const priceCents = selectedVariant?.priceCents ?? product.priceCents
  const canAdd = Boolean(selectedVariant && selectedVariant.stock > 0)

  function addToCart() {
    if (!canAdd || !selectedVariant) return
    addItem(selectedVariant.id, quantity)
    setAdded(true)
  }

  async function onReviewSubmit(event: React.FormEvent) {
    event.preventDefault()
    setReviewError(null)
    setReviewSubmitting(true)
    try {
      await submitReview({
        data: { productId: product.id, rating: Number(rating), body: reviewBody },
      })
      setReviewPending(true)
      setReviewBody('')
      await router.invalidate()
    } catch (cause) {
      setReviewError(cause instanceof Error ? cause.message : t('product.reviewFailed'))
    } finally {
      setReviewSubmitting(false)
    }
  }

  return (
    <section className='page-wrap px-4 py-10'>
      <p className='m-0 text-sm'>
        <Link
          to='/products'
          search={{ category: product.categorySlug }}
          className='text-[var(--sea-ink-soft)]'
        >
          {t('product.related', {
            category: localized({ en: product.categoryNameEn, zh: product.categoryNameZh }),
          })}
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
                <Button
                  key={image.id}
                  type='button'
                  variant='ghost'
                  onClick={() => setImageIndex(index)}
                  aria-label={t('product.showImage', { index: index + 1 })}
                  className={`h-20 w-20 overflow-hidden rounded-xl border-2 p-0 ${
                    index === imageIndex ? 'border-[var(--sea-ink)]' : 'border-transparent'
                  }`}
                >
                  <img src={image.url} alt='' className='h-20 w-20 object-cover' />
                </Button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className='m-0 text-3xl font-bold tracking-tight text-[var(--sea-ink)]'>
            {localized({ en: product.nameEn, zh: product.nameZh })}
          </h1>
          <p className='m-0 mt-3 flex items-baseline gap-3'>
            <span className='text-2xl font-semibold text-[var(--sea-ink)]'>
              {price(priceCents)}
            </span>
            {product.compareAtCents ? (
              <span className='text-base text-[var(--sea-ink-soft)] line-through'>
                {price(product.compareAtCents)}
              </span>
            ) : null}
          </p>

          <div className='mt-6'>
            <p className='m-0 text-sm font-semibold text-[var(--sea-ink)]'>
              {t('product.options')}
            </p>
            <div className='mt-3 grid gap-2' role='radiogroup' aria-label={t('product.options')}>
              {product.variants.map((variant) => {
                const selected = variant.id === variantId
                return (
                  <Button
                    key={variant.id}
                    type='button'
                    variant='ghost'
                    role='radio'
                    aria-checked={selected}
                    disabled={variant.stock <= 0}
                    onClick={() => {
                      setVariantId(variant.id)
                      setQuantity(1)
                      setAdded(false)
                    }}
                    className={`h-auto w-full items-center justify-between rounded-xl border px-4 py-3 whitespace-normal ${
                      selected
                        ? 'border-[var(--sea-ink)] bg-[var(--chip-bg)]'
                        : 'border-[var(--line)] bg-[var(--chip-bg)]'
                    }`}
                  >
                    <span className='text-[var(--sea-ink)]'>{variant.name}</span>
                    <span className='flex items-center gap-3 text-sm'>
                      {variant.priceCents != null && (
                        <span className='font-semibold text-[var(--sea-ink)]'>
                          {price(variant.priceCents)}
                        </span>
                      )}
                      <span
                        className={
                          variant.stock > 0 ? 'text-[var(--sea-ink-soft)]' : 'text-destructive'
                        }
                      >
                        {variant.stock > 0
                          ? t('product.inStock', { count: variant.stock })
                          : t('product.soldOut')}
                      </span>
                    </span>
                  </Button>
                )
              })}
            </div>
          </div>

          <div className='mt-6 flex flex-wrap items-center gap-3'>
            <label className='flex items-center gap-2 text-sm text-[var(--sea-ink-soft)]'>
              {t('product.qty')}
              <Input
                type='number'
                min={1}
                max={Math.max(1, selectedVariant?.stock ?? 1)}
                value={String(quantity)}
                onChange={(event) =>
                  setQuantity(
                    Math.min(
                      Math.max(1, selectedVariant?.stock ?? 1),
                      Math.max(1, Math.trunc(Number(event.target.value) || 1)),
                    ),
                  )
                }
                className='w-16 px-2'
              />
            </label>
            <Button type='button' disabled={!canAdd} onClick={addToCart}>
              {canAdd ? t('product.addToCart') : t('product.soldOut')}
            </Button>
            {added && (
              <Link to='/cart' className='text-sm underline'>
                {t('product.viewCart')}
              </Link>
            )}
          </div>

          <p className='mt-6 whitespace-pre-line text-[var(--sea-ink-soft)]'>
            {localized({ en: product.descriptionEn, zh: product.descriptionZh })}
          </p>
        </div>
      </div>

      <div className='mt-12 grid gap-10 md:grid-cols-2'>
        <div>
          <h2 className='m-0 text-2xl font-bold tracking-tight text-[var(--sea-ink)]'>
            {t('product.reviews')}
          </h2>
          {reviews.length === 0 ? (
            <p className='mt-4 text-sm text-[var(--sea-ink-soft)]'>{t('product.noReviews')}</p>
          ) : (
            <ul className='mt-4 grid list-none gap-5 p-0'>
              {reviews.map((item) => (
                <li key={item.id} className='border-b border-[var(--line)] pb-4'>
                  <div className='flex items-center justify-between gap-3 text-sm'>
                    <span className='font-semibold text-[var(--sea-ink)]'>{item.authorName}</span>
                    <span className='text-[var(--sea-ink-soft)]'>
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div
                    className='mt-1 text-sm'
                    aria-label={t('product.stars', { rating: item.rating })}
                  >
                    <Stars rating={item.rating} />
                  </div>
                  <p className='m-0 mt-2 text-sm whitespace-pre-line text-[var(--sea-ink-soft)]'>
                    {item.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h2 className='m-0 text-2xl font-bold tracking-tight text-[var(--sea-ink)]'>
            {t('product.writeReview')}
          </h2>
          {session ? (
            <form onSubmit={onReviewSubmit} className='mt-4 grid gap-4'>
              <div className='grid gap-2'>
                <Label htmlFor='review-rating'>{t('product.rating')}</Label>
                <Select value={rating} onValueChange={(value) => setRating(value ?? '5')}>
                  <SelectTrigger id='review-rating' className='w-40'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['5', '4', '3', '2', '1'].map((value) => (
                      <SelectItem key={value} value={value}>
                        <Stars rating={Number(value)} />
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='grid gap-2'>
                <Label htmlFor='review-body'>{t('product.reviewBody')}</Label>
                <Textarea
                  id='review-body'
                  value={reviewBody}
                  minLength={3}
                  maxLength={1000}
                  required
                  onChange={(event) => setReviewBody(event.target.value)}
                  rows={4}
                />
              </div>
              {reviewError && <p className='text-destructive m-0 text-sm'>{reviewError}</p>}
              {reviewPending && (
                <p className='m-0 text-sm text-[var(--sea-ink-soft)]'>
                  {t('product.reviewPending')}
                </p>
              )}
              <Button type='submit' disabled={reviewSubmitting}>
                {reviewSubmitting ? t('product.submitting') : t('product.submitReview')}
              </Button>
            </form>
          ) : (
            <p className='mt-4 text-sm text-[var(--sea-ink-soft)]'>
              <Link
                to='/login'
                search={{ redirect: `/products/${product.slug}` }}
                className='underline'
              >
                {t('checkout.signIn')}
              </Link>{' '}
              {t('product.reviewSignIn')}
            </p>
          )}
        </div>
      </div>

      {product.related.length > 0 && (
        <div className='mt-12'>
          <h2 className='m-0 text-2xl font-bold tracking-tight text-[var(--sea-ink)]'>
            {t('product.relatedTitle')}
          </h2>
          <div className='mt-6 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4'>
            {product.related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
