import { useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { savePage } from '../../lib/admin-pages'
import type { PageInput } from '../../lib/page-input'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'

function Field(props: { label: string; children: React.ReactNode }) {
  return (
    <div className='grid gap-2'>
      <Label>{props.label}</Label>
      {props.children}
    </div>
  )
}

export function PageForm(props: { page: PageInput | null }) {
  const { page } = props
  const navigate = useNavigate()
  const router = useRouter()
  const [slug, setSlug] = useState(page?.slug ?? '')
  const [titleEn, setTitleEn] = useState(page?.titleEn ?? '')
  const [titleZh, setTitleZh] = useState(page?.titleZh ?? '')
  const [bodyEn, setBodyEn] = useState(page?.bodyEn ?? '')
  const [bodyZh, setBodyZh] = useState(page?.bodyZh ?? '')
  const [published, setPublished] = useState(page?.published ?? false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(null)
    try {
      await savePage({
        data: {
          id: page?.id ?? null,
          slug,
          titleEn,
          titleZh,
          bodyEn,
          bodyZh,
          published,
        },
      })
      await router.invalidate()
      navigate({ to: '/admin/pages' })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the page.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className='grid max-w-2xl gap-4' onSubmit={onSubmit}>
      <Field label='Slug'>
        <Input
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          pattern='[a-z0-9]+(-[a-z0-9]+)*'
          placeholder='about'
          required
        />
      </Field>
      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label='Title (English)'>
          <Input value={titleEn} onChange={(event) => setTitleEn(event.target.value)} required />
        </Field>
        <Field label='Title (中文)'>
          <Input value={titleZh} onChange={(event) => setTitleZh(event.target.value)} required />
        </Field>
      </div>
      <Field label='Body (English)'>
        <textarea
          className='border-input min-h-40 w-full rounded-lg border bg-transparent px-2.5 py-1.5 text-sm outline-none'
          value={bodyEn}
          onChange={(event) => setBodyEn(event.target.value)}
          required
        />
      </Field>
      <Field label='Body (中文)'>
        <textarea
          className='border-input min-h-40 w-full rounded-lg border bg-transparent px-2.5 py-1.5 text-sm outline-none'
          value={bodyZh}
          onChange={(event) => setBodyZh(event.target.value)}
          required
        />
      </Field>
      <label className='flex items-center gap-2 text-sm'>
        <input
          type='checkbox'
          checked={published}
          onChange={(event) => setPublished(event.target.checked)}
        />
        Published
      </label>
      {error && (
        <p role='alert' className='text-destructive m-0 text-sm'>
          {error}
        </p>
      )}
      <div className='flex gap-2'>
        <Button type='submit' disabled={pending}>
          {page?.id ? 'Save changes' : 'Create page'}
        </Button>
        <Button type='button' variant='outline' onClick={() => navigate({ to: '/admin/pages' })}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
