import { useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { saveProduct } from '../../lib/admin-products'
import type { AdminProductData, ProductCategoryOption, ProductInput } from '../../lib/product-input'
import { uploadProductImage } from '../../lib/uploads'
import { Button } from '../ui/button'
import { Checkbox } from '../ui/checkbox'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { Textarea } from '../ui/textarea'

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

// Server-function validator errors arrive as a JSON array of zod issues.
function saveErrorMessage(cause: unknown): string {
  if (!(cause instanceof Error)) return 'Could not save the product.'
  if (!cause.message.startsWith('[')) return cause.message
  try {
    const issues: { path?: (string | number)[]; message: string }[] = JSON.parse(cause.message)
    return issues
      .map((issue) =>
        issue.path?.length ? `${issue.path.join('.')}: ${issue.message}` : issue.message,
      )
      .join('; ')
  } catch {
    return cause.message
  }
}

export function ProductForm(props: {
  categories: ProductCategoryOption[]
  product: AdminProductData | null
}) {
  const { categories, product } = props
  const navigate = useNavigate()
  const router = useRouter()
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
    })) ?? [{ name: 'Default', sku: '', price: '', stock: '0' }],
  )
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (categories.length === 0) {
    return <p className='text-sm'>Add a category to the database before creating products.</p>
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
          reader.onerror = () => reject(new Error(`Could not read ${file.name}.`))
          reader.readAsDataURL(file)
        })
        const { url } = await uploadProductImage({ data: { contentType, dataBase64 } })
        setImages((current) => (current.trim() ? `${current.trim()}\n${url}` : url))
      }
    } catch (cause) {
      setError(saveErrorMessage(cause))
    } finally {
      setUploading(false)
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const priceCents = toCents(price)
    const compareAtCents = compareAt.trim() === '' ? null : toCents(compareAt)
    if (Number.isNaN(priceCents)) return setError('Price must be a non-negative dollar amount.')
    if (compareAtCents !== null && Number.isNaN(compareAtCents)) {
      return setError('Compare-at price must be empty or a non-negative dollar amount.')
    }

    const parsedVariants: ProductInput['variants'] = []
    for (const row of variants) {
      const variantPrice = row.price.trim() === '' ? null : toCents(row.price)
      const stock = Number(row.stock)
      if (variantPrice !== null && Number.isNaN(variantPrice)) {
        return setError(`Variant "${row.name || row.sku}": price must be empty or a dollar amount.`)
      }
      if (!Number.isInteger(stock) || stock < 0) {
        return setError(`Variant "${row.name || row.sku}": stock must be a whole number.`)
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
      setError(saveErrorMessage(cause))
    } finally {
      setPending(false)
    }
  }

  return (
    <form className='grid max-w-2xl gap-4' onSubmit={onSubmit}>
      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label='Name (English)'>
          <Input value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
        </Field>
        <Field label='Name (中文)'>
          <Input value={nameZh} onChange={(e) => setNameZh(e.target.value)} required />
        </Field>
      </div>
      <Field label='Slug'>
        <Input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          pattern='[a-z0-9]+(-[a-z0-9]+)*'
          placeholder='tide-ceramic-mug'
          required
        />
      </Field>
      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label='Category'>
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
        <Field label='Status'>
          <Select
            items={[
              { value: 'draft', label: 'Draft' },
              { value: 'active', label: 'Active' },
            ]}
            value={status}
            onValueChange={(value) => value && setStatus(value as 'draft' | 'active')}
          >
            <SelectTrigger className='w-full'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='draft'>Draft</SelectItem>
              <SelectItem value='active'>Active</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label='Price (USD)'>
          <Input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            inputMode='decimal'
            placeholder='78.00'
            required
          />
        </Field>
        <Field label='Compare-at price (USD, optional)'>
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
        Featured on the home page
      </label>
      <Field label='Description (English)'>
        <Textarea
          className='min-h-24'
          value={descriptionEn}
          onChange={(e) => setDescriptionEn(e.target.value)}
        />
      </Field>
      <Field label='Description (中文)'>
        <Textarea
          className='min-h-24'
          value={descriptionZh}
          onChange={(e) => setDescriptionZh(e.target.value)}
        />
      </Field>
      <Field label='Image URLs (one per line)'>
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
          {uploading && <span>Uploading…</span>}
        </label>
      </Field>

      <fieldset className='grid gap-3'>
        <legend className='mb-1 text-sm font-medium'>Variants</legend>
        {variants.map((row, index) => (
          <div
            key={row.id ?? `new-${index}`}
            className='grid gap-2 sm:grid-cols-[1fr_1fr_100px_80px_auto]'
          >
            <Input
              aria-label={`Variant ${index + 1} name`}
              placeholder='Name'
              value={row.name}
              onChange={(e) => updateVariant(index, { name: e.target.value })}
              required
            />
            <Input
              aria-label={`Variant ${index + 1} SKU`}
              placeholder='SKU'
              value={row.sku}
              onChange={(e) => updateVariant(index, { sku: e.target.value })}
              required
            />
            <Input
              aria-label={`Variant ${index + 1} price`}
              placeholder='Price'
              inputMode='decimal'
              value={row.price}
              onChange={(e) => updateVariant(index, { price: e.target.value })}
            />
            <Input
              aria-label={`Variant ${index + 1} stock`}
              placeholder='Stock'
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
              Remove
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
            Add variant
          </Button>
        </div>
      </fieldset>

      {error && (
        <p role='alert' className='text-destructive m-0 text-sm'>
          {error}
        </p>
      )}
      <div className='flex gap-2'>
        <Button type='submit' disabled={pending}>
          {product ? 'Save changes' : 'Create product'}
        </Button>
        <Button type='button' variant='outline' onClick={() => navigate({ to: '/admin/products' })}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
