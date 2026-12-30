import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { deleteCategory, fetchAdminCategories, saveCategory } from '#/lib/admin-categories'
import { useErrorMessage, useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/admin/categories/')({
  head: () => ({ meta: [{ title: `Categories · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminCategories(),
  component: AdminCategories,
})

type CategoryRow = Awaited<ReturnType<typeof fetchAdminCategories>>[number]

function AdminCategories() {
  const categories = Route.useLoaderData()
  const router = useRouter()
  const t = useT()
  const errorMessage = useErrorMessage()
  const [editing, setEditing] = useState<CategoryRow | null>(null)
  const [slug, setSlug] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [nameZh, setNameZh] = useState('')
  const [position, setPosition] = useState('0')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  function startEdit(item: CategoryRow) {
    setEditing(item)
    setSlug(item.slug)
    setNameEn(item.nameEn)
    setNameZh(item.nameZh)
    setPosition(String(item.position))
    setError(null)
  }

  function resetForm() {
    setEditing(null)
    setSlug('')
    setNameEn('')
    setNameZh('')
    setPosition('0')
    setError(null)
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      await saveCategory({
        data: {
          id: editing?.id,
          slug: slug.trim(),
          nameEn: nameEn.trim(),
          nameZh: nameZh.trim(),
          position: Number(position) || 0,
        },
      })
      resetForm()
      await router.invalidate()
    } catch (cause) {
      setError(errorMessage(cause, 'admin.categories.saveFailed'))
    } finally {
      setPending(false)
    }
  }

  async function onDelete(item: CategoryRow) {
    const message = t('admin.categories.deleteConfirm', { slug: item.slug })
    if (!window.confirm(message)) return
    try {
      await deleteCategory({ data: { id: item.id } })
      if (editing?.id === item.id) resetForm()
      await router.invalidate()
    } catch (cause) {
      window.alert(errorMessage(cause, 'admin.categories.deleteFailed'))
    }
  }

  return (
    <section>
      <h1 className='page-title m-0'>{t('admin.categories.title')}</h1>

      <form onSubmit={onSubmit} className='surface mt-6 grid max-w-xl gap-4 p-6'>
        <h2 className='subsection-title m-0'>
          {editing ? t('admin.categories.edit') : t('admin.categories.new')}
        </h2>
        <div className='grid gap-2'>
          <Label htmlFor='category-slug'>{t('admin.common.slug')}</Label>
          <Input
            id='category-slug'
            value={slug}
            required
            pattern='[a-z0-9]+(-[a-z0-9]+)*'
            onChange={(event) => setSlug(event.target.value)}
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='category-name-en'>{t('admin.common.nameEn')}</Label>
          <Input
            id='category-name-en'
            value={nameEn}
            required
            onChange={(event) => setNameEn(event.target.value)}
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='category-name-zh'>{t('admin.common.nameZh')}</Label>
          <Input
            id='category-name-zh'
            value={nameZh}
            required
            onChange={(event) => setNameZh(event.target.value)}
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='category-position'>{t('admin.categories.position')}</Label>
          <Input
            id='category-position'
            type='number'
            min={0}
            max={10000}
            value={position}
            onChange={(event) => setPosition(event.target.value)}
          />
        </div>
        {error && <p className='text-danger m-0 text-sm'>{error}</p>}
        <div className='flex gap-2'>
          <Button type='submit' disabled={pending}>
            {pending
              ? t('admin.common.saving')
              : editing
                ? t('admin.common.saveChanges')
                : t('admin.categories.create')}
          </Button>
          {editing && (
            <Button type='button' variant='outline' onClick={resetForm}>
              {t('admin.common.cancel')}
            </Button>
          )}
        </div>
      </form>

      <Table className='mt-8'>
        <TableHeader>
          <TableRow className='text-left'>
            <TableHead>{t('admin.common.slug')}</TableHead>
            <TableHead>{t('admin.categories.english')}</TableHead>
            <TableHead>{t('admin.categories.zh')}</TableHead>
            <TableHead>{t('admin.categories.position')}</TableHead>
            <TableHead>{t('admin.common.products')}</TableHead>
            <TableHead> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.map((item) => (
            <TableRow key={item.id}>
              <TableCell className='font-mono'>{item.slug}</TableCell>
              <TableCell>{item.nameEn}</TableCell>
              <TableCell>{item.nameZh}</TableCell>
              <TableCell>{item.position}</TableCell>
              <TableCell>{item.productCount}</TableCell>
              <TableCell className='text-right'>
                <div className='flex justify-end gap-2'>
                  <Button type='button' variant='outline' size='sm' onClick={() => startEdit(item)}>
                    {t('admin.common.edit')}
                  </Button>
                  <Button
                    type='button'
                    variant='destructive'
                    size='sm'
                    onClick={() => onDelete(item)}
                  >
                    {t('admin.common.delete')}
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {categories.length === 0 && (
        <p className='muted mt-4 text-sm'>{t('admin.categories.noCategories')}</p>
      )}
    </section>
  )
}
