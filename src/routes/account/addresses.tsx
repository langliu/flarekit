import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { EMPTY_ADDRESS, type AddressFields } from '../../lib/address'
import { deleteAddress, fetchAddresses, saveAddress, setDefaultAddress } from '../../lib/addresses'
import { useT } from '../../lib/prefs-context'
import { SITE_NAME } from '../../lib/site'

export const Route = createFileRoute('/account/addresses')({
  loader: () => fetchAddresses(),
  head: () => ({ meta: [{ title: `Addresses · ${SITE_NAME}` }] }),
  component: AddressesPage,
})

type Editing = { id?: string; label: string; fields: AddressFields } | null

function AddressesPage() {
  const addresses = Route.useLoaderData()
  const router = useRouter()
  const t = useT()
  const [editing, setEditing] = useState<Editing>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setField = (field: keyof AddressFields) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setEditing((current) =>
      current
        ? { ...current, fields: { ...current.fields, [field]: event.target.value } }
        : current,
    )

  async function run(action: () => Promise<unknown>, fallback: string) {
    setPending(true)
    setError(null)
    try {
      await action()
      await router.invalidate()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fallback)
    } finally {
      setPending(false)
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!editing) return
    await run(async () => {
      await saveAddress({
        data: { ...editing.fields, label: editing.label, id: editing.id, isDefault: false },
      })
      setEditing(null)
    }, 'Could not save the address.')
  }

  return (
    <section>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>{t('addresses.title')}</h1>

      {addresses.length === 0 && (
        <p className='mt-3 text-[var(--sea-ink-soft)]'>{t('addresses.empty')}</p>
      )}
      <ul className='mt-4 grid gap-3'>
        {addresses.map((item) => (
          <li
            key={item.id}
            className='flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[var(--line)] p-4 text-sm'
          >
            <div>
              <p className='m-0 font-semibold'>
                {item.label || item.fullName}
                {item.isDefault && (
                  <span className='ml-2 rounded bg-[var(--line)] px-2 py-0.5 text-xs font-normal'>
                    {t('addresses.default')}
                  </span>
                )}
              </p>
              <p className='m-0 mt-1 whitespace-pre-line text-[var(--sea-ink-soft)]'>
                {[
                  item.fullName,
                  item.line1,
                  item.line2,
                  [item.city, item.region, item.postalCode].filter(Boolean).join(', '),
                  item.country,
                ]
                  .filter(Boolean)
                  .join('\n')}
              </p>
            </div>
            <div className='flex gap-3 text-sm'>
              {!item.isDefault && (
                <Button
                  type='button'
                  variant='link'
                  size='xs'
                  className='h-auto p-0 underline'
                  disabled={pending}
                  onClick={() =>
                    run(() => setDefaultAddress({ data: { id: item.id } }), 'Could not update.')
                  }
                >
                  {t('addresses.setDefault')}
                </Button>
              )}
              <Button
                type='button'
                variant='link'
                size='xs'
                className='h-auto p-0 underline'
                onClick={() =>
                  setEditing({
                    id: item.id,
                    label: item.label,
                    fields: {
                      fullName: item.fullName,
                      line1: item.line1,
                      line2: item.line2,
                      city: item.city,
                      region: item.region,
                      postalCode: item.postalCode,
                      country: item.country,
                    },
                  })
                }
              >
                {t('addresses.edit')}
              </Button>
              <Button
                type='button'
                variant='link'
                size='xs'
                className='text-destructive h-auto p-0 underline'
                disabled={pending}
                onClick={() => {
                  if (!window.confirm('Delete this address?')) return
                  run(() => deleteAddress({ data: { id: item.id } }), 'Could not delete.')
                }}
              >
                {t('addresses.delete')}
              </Button>
            </div>
          </li>
        ))}
      </ul>

      {!editing ? (
        <div className='mt-6'>
          <Button type='button' onClick={() => setEditing({ label: '', fields: EMPTY_ADDRESS })}>
            {t('addresses.newTitle')}
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className='mt-6 grid max-w-xl gap-3'>
          <h2 className='m-0 text-lg font-semibold'>
            {editing.id ? t('addresses.editTitle') : t('addresses.newTitle')}
          </h2>
          <div className='grid gap-1'>
            <Label htmlFor='addr-label'>{t('addresses.label')}</Label>
            <Input
              id='addr-label'
              value={editing.label}
              onChange={(event) =>
                setEditing((current) =>
                  current ? { ...current, label: event.target.value } : current,
                )
              }
            />
          </div>
          <div className='grid gap-1'>
            <Label htmlFor='addr-name'>{t('checkout.fullName')}</Label>
            <Input id='addr-name' value={editing.fields.fullName} onChange={setField('fullName')} />
          </div>
          <div className='grid gap-1'>
            <Label htmlFor='addr-line1'>{t('checkout.address1')}</Label>
            <Input id='addr-line1' value={editing.fields.line1} onChange={setField('line1')} />
          </div>
          <div className='grid gap-1'>
            <Label htmlFor='addr-line2'>{t('checkout.address2')}</Label>
            <Input id='addr-line2' value={editing.fields.line2} onChange={setField('line2')} />
          </div>
          <div className='grid gap-3 sm:grid-cols-2'>
            <div className='grid gap-1'>
              <Label htmlFor='addr-city'>{t('checkout.city')}</Label>
              <Input id='addr-city' value={editing.fields.city} onChange={setField('city')} />
            </div>
            <div className='grid gap-1'>
              <Label htmlFor='addr-region'>{t('checkout.region')}</Label>
              <Input id='addr-region' value={editing.fields.region} onChange={setField('region')} />
            </div>
            <div className='grid gap-1'>
              <Label htmlFor='addr-postal'>{t('checkout.postalCode')}</Label>
              <Input
                id='addr-postal'
                value={editing.fields.postalCode}
                onChange={setField('postalCode')}
              />
            </div>
            <div className='grid gap-1'>
              <Label htmlFor='addr-country'>{t('checkout.country')}</Label>
              <Input
                id='addr-country'
                value={editing.fields.country}
                onChange={setField('country')}
              />
            </div>
          </div>
          <div className='flex items-center gap-3'>
            <Button type='submit' disabled={pending}>
              {pending ? t('account.saving') : t('account.save')}
            </Button>
            <Button type='button' variant='outline' onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
      {error && <p className='text-destructive mt-3 text-sm'>{error}</p>}

      <p className='mt-8 text-sm'>
        <Link to='/account' className='underline'>
          {t('addresses.back')}
        </Link>
      </p>
    </section>
  )
}
