import { useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Checkbox } from '#/components/ui/checkbox'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import { savePage } from '#/lib/admin-pages'
import type { PageInput } from '#/lib/page-input'
import { useErrorMessage, useT } from '#/lib/prefs-context'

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
  const t = useT()
  const errorMessage = useErrorMessage()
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
      setError(errorMessage(cause, 'admin.pages.saveFailed'))
    } finally {
      setPending(false)
    }
  }

  return (
    <form className='surface grid max-w-2xl gap-4 p-6' onSubmit={onSubmit}>
      <Field label={t('admin.common.slug')}>
        <Input
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          pattern='[a-z0-9]+(-[a-z0-9]+)*'
          placeholder='about'
          required
        />
      </Field>
      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label={t('admin.common.titleEn')}>
          <Input value={titleEn} onChange={(event) => setTitleEn(event.target.value)} required />
        </Field>
        <Field label={t('admin.common.titleZh')}>
          <Input value={titleZh} onChange={(event) => setTitleZh(event.target.value)} required />
        </Field>
      </div>
      <Field label={t('admin.common.bodyEn')}>
        <Textarea
          className='min-h-40'
          value={bodyEn}
          onChange={(event) => setBodyEn(event.target.value)}
          required
        />
      </Field>
      <Field label={t('admin.common.bodyZh')}>
        <Textarea
          className='min-h-40'
          value={bodyZh}
          onChange={(event) => setBodyZh(event.target.value)}
          required
        />
      </Field>
      <label className='flex items-center gap-2 text-sm'>
        <Checkbox
          checked={published}
          onCheckedChange={(checked) => setPublished(checked === true)}
        />
        {t('admin.pages.published')}
      </label>
      {error && (
        <p role='alert' className='text-danger m-0 text-sm'>
          {error}
        </p>
      )}
      <div className='flex gap-2'>
        <Button type='submit' disabled={pending}>
          {page?.id ? t('admin.common.saveChanges') : t('admin.pages.create')}
        </Button>
        <Button type='button' variant='outline' onClick={() => navigate({ to: '/admin/pages' })}>
          {t('admin.common.cancel')}
        </Button>
      </div>
    </form>
  )
}
