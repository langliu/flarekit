import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '../../../components/ui/button'
import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/table'
import { deleteCategory, fetchAdminCategories, saveCategory } from '../../../lib/admin-categories'
import { SITE_NAME } from '../../../lib/site'

export const Route = createFileRoute('/admin/categories/')({
  head: () => ({ meta: [{ title: `Categories · Admin · ${SITE_NAME}` }] }),
  loader: () => fetchAdminCategories(),
  component: AdminCategories,
})

type CategoryRow = Awaited<ReturnType<typeof fetchAdminCategories>>[number]

function AdminCategories() {
  const categories = Route.useLoaderData()
  const router = useRouter()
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
      setError(cause instanceof Error ? cause.message : 'Could not save the category.')
    } finally {
      setPending(false)
    }
  }

  async function onDelete(item: CategoryRow) {
    if (!window.confirm(`Delete category "${item.slug}"?`)) return
    try {
      await deleteCategory({ data: { id: item.id } })
      if (editing?.id === item.id) resetForm()
      await router.invalidate()
    } catch (cause) {
      window.alert(cause instanceof Error ? cause.message : 'Could not delete the category.')
    }
  }

  return (
    <section>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>Categories</h1>

      <form onSubmit={onSubmit} className='mt-6 grid max-w-xl gap-4'>
        <h2 className='m-0 text-lg font-semibold'>{editing ? 'Edit category' : 'New category'}</h2>
        <div className='grid gap-2'>
          <Label htmlFor='category-slug'>Slug</Label>
          <Input
            id='category-slug'
            value={slug}
            required
            pattern='[a-z0-9]+(-[a-z0-9]+)*'
            onChange={(event) => setSlug(event.target.value)}
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='category-name-en'>Name (English)</Label>
          <Input
            id='category-name-en'
            value={nameEn}
            required
            onChange={(event) => setNameEn(event.target.value)}
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='category-name-zh'>Name (中文)</Label>
          <Input
            id='category-name-zh'
            value={nameZh}
            required
            onChange={(event) => setNameZh(event.target.value)}
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='category-position'>Position</Label>
          <Input
            id='category-position'
            type='number'
            min={0}
            max={10000}
            value={position}
            onChange={(event) => setPosition(event.target.value)}
          />
        </div>
        {error && <p className='text-destructive m-0 text-sm'>{error}</p>}
        <div className='flex gap-2'>
          <Button type='submit' disabled={pending}>
            {pending ? 'Saving…' : editing ? 'Save changes' : 'Create category'}
          </Button>
          {editing && (
            <Button type='button' variant='outline' onClick={resetForm}>
              Cancel
            </Button>
          )}
        </div>
      </form>

      <Table className='mt-8 w-full border-collapse text-sm'>
        <TableHeader>
          <TableRow className='border-b border-[var(--line)] text-left text-[var(--sea-ink-soft)]'>
            <TableHead className='py-2 font-medium'>Slug</TableHead>
            <TableHead className='py-2 font-medium'>English</TableHead>
            <TableHead className='py-2 font-medium'>中文</TableHead>
            <TableHead className='py-2 font-medium'>Position</TableHead>
            <TableHead className='py-2 font-medium'>Products</TableHead>
            <TableHead className='py-2 font-medium'> </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categories.map((item) => (
            <TableRow key={item.id} className='border-b border-[var(--line)]'>
              <TableCell className='py-2 font-mono'>{item.slug}</TableCell>
              <TableCell className='py-2'>{item.nameEn}</TableCell>
              <TableCell className='py-2'>{item.nameZh}</TableCell>
              <TableCell className='py-2'>{item.position}</TableCell>
              <TableCell className='py-2'>{item.productCount}</TableCell>
              <TableCell className='py-2 text-right'>
                <div className='flex justify-end gap-2'>
                  <Button type='button' variant='outline' size='sm' onClick={() => startEdit(item)}>
                    Edit
                  </Button>
                  <Button
                    type='button'
                    variant='destructive'
                    size='sm'
                    onClick={() => onDelete(item)}
                  >
                    Delete
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {categories.length === 0 && <p className='mt-4 text-sm'>No categories yet.</p>}
    </section>
  )
}
