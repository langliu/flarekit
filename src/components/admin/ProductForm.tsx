import { useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/checkbox'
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
import { saveProduct } from '#/lib/admin-products'
import { useErrorMessage, useT } from '#/lib/prefs-context'
import type { AdminProductData, ProductCategoryOption, ProductInput } from '#/lib/product-input'
import { uploadProductImage } from '#/lib/uploads'

type VariantRow = { id?: string; name: string; sku: string; price: string; stock: string }

const toCents = (value: string): number => {
  const amount = Number(value)
  return Number.isFinite(amount) && amount >= 0 ? Math.round(amount * 100) : NaN
}
const toDollars = (cents: number | null) => (cents === null ? '' : (cents / 100).toFixed(2))

function Field(props: { label: string; children: React.ReactNode }) {
  return (
    <div className='grid gap-2'>
      <Label>{props.label}</Label>
      {props.children}
    </div>
  )
}

export function ProductForm(props: {
  categories: ProductCategoryOption[]
  product: AdminProductData | null
}) {
  const { categories, product } = props
  const navigate = useNavigate()
  const router = useRouter()
  const t = useT()
  const errorMessage = useErrorMessage()
  const [slug, setSlug] = useState(product?.slug ?? '')
  const [categoryId, setCategoryId] = useState(product?.categoryId ?? categories[0]?.id ?? '')
  const [status, setStatus] = useState<'draft' | 'active'>(product?.status ?? 'draft')
  const [featured, setFeatured] = useState(product?.featured ?? false)
  const [price, setPrice] = useState(product ? toDollars(product.priceCents) : '')
  const [compareAt, setCompareAt] = useState(toDollars(product?.compareAtCents ?? null))
  const [nameEn, setNameEn] = useState(product?.nameEn ?? '')
  const [nameZh, setNameZh] = useState(product?.nameZh ?? '')
  const [descriptionEn, setDescriptionEn] = useState(product?.descriptionEn ?? '')
  const [descriptionZh, setDescriptionZh] = useState(product?.descriptionZh ?? '')
  const [images, setImages] = useState((product?.images ?? []).join('\n'))
  const [uploading, setUploading] = useState(false)
  const [variants, setVariants] = useState<VariantRow[]>(
    product?.variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      sku: variant.sku,
      price: toDollars(variant.priceCents),
      stock: String(variant.stock),
    })) ?? [{ name: t('admin.products.defaultVariant'), sku: '', price: '', stock: '0' }],
  )
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (categories.length === 0) {
    return <p className='text-sm'>{t('admin.products.addCategoryFirst')}</p>
  }

  const updateVariant = (index: number, patch: Partial<VariantRow>) => {
    setVariants((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  async function onUploadImages(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0) return
    setUploading(true)
    setError(null)
    try {
      for (const file of files) {
        const contentType = file.type as 'image/jpeg'
        const dataBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
          reader.onerror = () => reject(new Error(`admin.products.imageReadFailed|${file.name}`))
          reader.readAsDataURL(file)
        })
        const { url } = await uploadProductImage({ data: { contentType, dataBase64 } })
        setImages((current) => (current.trim() ? `${current.trim()}\n${url}` : url))
      }
    } catch (cause) {
      setError(errorMessage(cause, 'admin.products.saveFailed'))
    } finally {
      setUploading(false)
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const priceCents = toCents(price)
    const compareAtCents = compareAt.trim() === '' ? null : toCents(compareAt)
    if (Number.isNaN(priceCents)) return setError(t('admin.products.priceInvalid'))
    if (compareAtCents !== null && Number.isNaN(compareAtCents)) {
      return setError(t('admin.products.compareAtInvalid'))
    }

    const parsedVariants: ProductInput['variants'] = []
    for (const row of variants) {
      const variantPrice = row.price.trim() === '' ? null : toCents(row.price)
      const stock = Number(row.stock)
      if (variantPrice !== null && Number.isNaN(variantPrice)) {
        return setError(t('admin.products.variantPriceInvalid', { name: row.name || row.sku }))
      }
      if (!Number.isInteger(stock) || stock < 0) {
        return setError(t('admin.products.variantStockInvalid', { name: row.name || row.sku }))
      }
      parsedVariants.push({
        id: row.id,
        name: row.name,
        sku: row.sku,
        priceCents: variantPrice,
        stock,
      })
    }

    const input: ProductInput = {
      id: product?.id ?? null,
      slug,
      categoryId,
      status,
      featured,
      priceCents,
      compareAtCents,
      nameEn,
      nameZh,
      descriptionEn,
      descriptionZh,
      images: images
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      variants: parsedVariants,
    }

    setPending(true)
    setError(null)
    try {
      await saveProduct({ data: input })
      await router.invalidate()
      navigate({ to: '/admin/products' })
    } catch (cause) {
      setError(errorMessage(cause, 'admin.products.saveFailed'))
    } finally {
      setPending(false)
    }
  }

  return (
    <form className='surface grid max-w-2xl gap-4 p-6' onSubmit={onSubmit}>
      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label={t('admin.common.nameEn')}>
          <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
        </Field>
        <Field label={t('admin.common.nameZh')}>
          <Input value={nameZh} onChange={(e) => setNameZh(e.target.value)} required />
        </Field>
      </div>
      <Field label={t('admin.common.slug')}>
        <Input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          pattern='[a-z0-9]+(-[a-z0-9]+)*'
          placeholder='tide-ceramic-mug'
          required
        />
      </Field>
      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label={t('admin.products.category')}>
          <Select
            items={categories.map((option) => ({ value: option.id, label: option.nameEn }))}
            value={categoryId}
            onValueChange={(value) => value && setCategoryId(value)}
          >
            <SelectTrigger className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categories.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.nameEn}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label={t('admin.common.status')}>
          <Select
            items={[
              { value: 'draft', label: t('admin.products.draft') },
              { value: 'active', label: t('admin.products.active') },
            ]}
            value={status}
            onValueChange={(value) => value && setStatus(value as 'draft' | 'active')}
          >
            <SelectTrigger className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='draft'>{t('admin.products.draft')}</SelectItem>
              <SelectItem value='active'>{t('admin.products.active')}</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label={t('admin.products.priceUsd')}>
          <Input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            inputMode='decimal'
            placeholder='78.00'
            required
          />
        </Field>
        <Field label={t('admin.products.compareAt')}>
          <Input
            value={compareAt}
            onChange={(e) => setCompareAt(e.target.value)}
            inputMode='decimal'
            placeholder='92.00'
          />
        </Field>
      </div>
      <label className='flex items-center gap-2 text-sm'>
        <Checkbox checked={featured} onCheckedChange={(checked) => setFeatured(checked === true)} />
        {t('admin.products.featuredHome')}
      </label>
      <Field label={t('admin.common.descriptionEn')}>
        <Textarea
          className='min-h-24'
          value={descriptionEn}
          onChange={(e) => setDescriptionEn(e.target.value)}
        />
      </Field>
      <Field label={t('admin.common.descriptionZh')}>
        <Textarea
          className='min-h-24'
          value={descriptionZh}
          onChange={(e) => setDescriptionZh(e.target.value)}
        />
      </Field>
      <Field label={t('admin.products.images')}>
        <Textarea
          className='min-h-24 font-mono'
          value={images}
          onChange={(e) => setImages(e.target.value)}
          placeholder='https://…/front.jpg'
        />
        <label className='flex items-center gap-2 text-sm'>
          <Input
            type='file'
            accept='image/jpeg,image/png,image/webp,image/gif,image/avif'
            multiple
            disabled={uploading}
            onChange={onUploadImages}
            className='w-auto'
          />
          {uploading && <span>{t('admin.products.uploading')}</span>}
        </label>
      </Field>

      <fieldset className='grid gap-3'>
        <legend className='mb-1 text-sm font-medium'>{t('admin.products.variants')}</legend>
        {variants.map((row, index) => (
          <div
            key={row.id ?? `new-${index}`}
            className='grid gap-2 sm:grid-cols-[1fr_1fr_100px_80px_auto]'
          >
            <Input
              aria-label={t('admin.products.variantAriaName', { index: index + 1 })}
              placeholder={t('admin.products.variantName')}
              value={row.name}
              onChange={(e) => updateVariant(index, { name: e.target.value })}
              required
            />
            <Input
              aria-label={t('admin.products.variantAriaSku', { index: index + 1 })}
              placeholder={t('admin.products.variantSku')}
              value={row.sku}
              onChange={(e) => updateVariant(index, { sku: e.target.value })}
              required
            />
            <Input
              aria-label={t('admin.products.variantAriaPrice', { index: index + 1 })}
              placeholder={t('admin.products.variantPrice')}
              inputMode='decimal'
              value={row.price}
              onChange={(e) => updateVariant(index, { price: e.target.value })}
            />
            <Input
              aria-label={t('admin.products.variantAriaStock', { index: index + 1 })}
              placeholder={t('admin.products.variantStock')}
              type='number'
              min={0}
              value={row.stock}
              onChange={(e) => updateVariant(index, { stock: e.target.value })}
              required
            />
            <Button
              type='button'
              variant='outline'
              size='sm'
              disabled={variants.length === 1}
              onClick={() => setVariants((rows) => rows.filter((_, i) => i !== index))}
            >
              {t('admin.products.removeVariant')}
            </Button>
          </div>
        ))}
        <div>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() =>
              setVariants((rows) => [...rows, { name: '', sku: '', price: '', stock: '0' }])
            }
          >
            {t('admin.products.addVariant')}
          </Button>
        </div>
      </fieldset>

      {error && (
        <p role='alert' className='text-danger m-0 text-sm'>
          {error}
        </p>
      )}
      <div className='flex gap-2'>
        <Button type='submit' disabled={pending}>
          {product ? t('admin.common.saveChanges') : t('admin.products.create')}
        </Button>
        <Button type='button' variant='outline' onClick={() => navigate({ to: '/admin/products' })}>
          {t('admin.common.cancel')}
        </Button>
      </div>
    </form>
  )
}
