import { Link, createFileRoute, notFound, useRouter } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { useState } from 'react'

import ProductCard from '#/components/ProductCard'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Textarea } from '#/components/ui/textarea'
import { useCart } from '#/lib/cart-store'
import { fetchProduct } from '#/lib/catalog'
import { useLocalized, usePrice, useT } from '#/lib/prefs-context'
import { fetchProductReviews, submitReview } from '#/lib/reviews'
import { SITE_NAME } from '#/lib/site'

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
    <span aria-hidden='true' className='text-warning tracking-wide'>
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
    <section className='page-wrap py-12'>
      <p className='m-0 text-sm'>
        <Link
          to='/products'
          search={{ category: product.categorySlug }}
          className='text-ink-soft hover:text-ink'
        >
          {t('product.related', {
            category: localized({ en: product.categoryNameEn, zh: product.categoryNameZh }),
          })}
        </Link>
      </p>

      <div className='mt-6 grid gap-8 md:grid-cols-2 md:gap-12'>
        <div>
          {activeImage ? (
            <img
              src={activeImage.url}
              alt={activeImage.alt}
              className='bg-surface-2 border-line aspect-square w-full rounded-xl border object-cover'
            />
          ) : (
            <div className='bg-surface-2 aspect-square w-full rounded-xl' />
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
                  className={`size-20 overflow-hidden rounded-lg border-2 p-0 ${
                    index === imageIndex
                      ? 'border-brand'
                      : 'hover:border-line-strong border-transparent'
                  }`}
                >
                  <img src={image.url} alt='' className='size-20 object-cover' />
                </Button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className='page-title text-ink'>
            {localized({ en: product.nameEn, zh: product.nameZh })}
          </h1>
          <p className='price mt-4 flex items-baseline gap-3'>
            <span className='text-ink text-xl leading-8 font-semibold'>{price(priceCents)}</span>
            {product.compareAtCents ? (
              <span className='text-ink-faint text-sm line-through'>
                {price(product.compareAtCents)}
              </span>
            ) : null}
          </p>

          <div className='mt-6'>
            <p className='text-ink m-0 text-sm leading-5 font-medium'>{t('product.options')}</p>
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
                    className={`h-auto w-full items-center justify-between gap-4 rounded-lg border px-4 py-3 whitespace-normal ${
                      selected
                        ? 'border-brand bg-brand-soft hover:bg-brand-soft'
                        : 'border-line bg-surface hover:border-line-strong hover:bg-surface-2'
                    }`}
                  >
                    <span className='flex items-center gap-3'>
                      <span
                        aria-hidden
                        className={`grid size-4 place-items-center rounded-full border ${
                          selected ? 'border-brand' : 'border-line-strong'
                        }`}
                      >
                        {selected && <span className='bg-brand size-2 rounded-full' />}
                      </span>
                      <span className='text-ink font-medium'>{variant.name}</span>
                    </span>
                    <span className='flex items-center gap-3 text-sm'>
                      {variant.priceCents != null && (
                        <span className='price text-ink font-medium'>
                          {price(variant.priceCents)}
                        </span>
                      )}
                      <span
                        className={
                          variant.stock > 0 ? 'text-ink-soft text-xs' : 'text-danger text-xs'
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
            <Input
              type='number'
              aria-label={t('product.qty')}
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
              className='price w-20 text-center'
            />
            <Button
              type='button'
              size='lg'
              disabled={!canAdd}
              onClick={addToCart}
              className='flex-1'
            >
              {canAdd ? t('product.addToCart') : t('product.soldOut')}
            </Button>
            {added && (
              <Link to='/cart' className='text-link inline-flex items-center gap-2 text-sm'>
                <Check aria-hidden className='size-4' />
                {t('product.viewCart')}
              </Link>
            )}
          </div>

          <p className='text-ink-soft border-line mt-6 border-t pt-6 whitespace-pre-line'>
            {localized({ en: product.descriptionEn, zh: product.descriptionZh })}
          </p>
        </div>
      </div>

      <div className='border-line mt-12 grid gap-8 border-t pt-12 md:grid-cols-2'>
        <div>
          <h2 className='section-title text-ink'>{t('product.reviews')}</h2>
          {reviews.length === 0 ? (
            <p className='text-ink-soft mt-4 text-sm'>{t('product.noReviews')}</p>
          ) : (
            <ul className='mt-6 grid list-none gap-4 p-0'>
              {reviews.map((item) => (
                <li key={item.id} className='bg-surface border-line rounded-lg border p-4'>
                  <div className='flex items-center justify-between gap-4 text-sm'>
                    <span className='text-ink font-medium'>{item.authorName}</span>
                    <span className='text-ink-faint text-xs'>
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div
                    className='mt-2 text-sm'
                    aria-label={t('product.stars', { rating: item.rating })}
                  >
                    <Stars rating={item.rating} />
                  </div>
                  <p className='text-ink-soft m-0 mt-2 text-sm whitespace-pre-line'>{item.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h2 className='section-title text-ink'>{t('product.writeReview')}</h2>
          {session ? (
            <form
              onSubmit={onReviewSubmit}
              className='bg-surface border-line mt-6 grid gap-4 rounded-xl border p-6'
            >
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
              {reviewError && <p className='text-danger m-0 text-sm'>{reviewError}</p>}
              {reviewPending && (
                <p className='text-ink-soft m-0 text-sm'>{t('product.reviewPending')}</p>
              )}
              <Button type='submit' disabled={reviewSubmitting}>
                {reviewSubmitting ? t('product.submitting') : t('product.submitReview')}
              </Button>
            </form>
          ) : (
            <p className='text-ink-soft mt-4 text-sm'>
              <Link
                to='/login'
                search={{ redirect: `/products/${product.slug}` }}
                className='text-link'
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
          <h2 className='section-title text-ink'>{t('product.relatedTitle')}</h2>
          <div className='mt-6 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4'>
            {product.related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
