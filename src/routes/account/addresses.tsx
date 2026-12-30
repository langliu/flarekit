import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useState } from 'react'

import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { EMPTY_ADDRESS, type AddressFields } from '#/lib/address'
import { deleteAddress, fetchAddresses, saveAddress, setDefaultAddress } from '#/lib/addresses'
import { useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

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
      <div className='flex flex-wrap items-end justify-between gap-4'>
        <h1 className='page-title m-0'>{t('addresses.title')}</h1>
        {!editing && (
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={() => setEditing({ label: '', fields: EMPTY_ADDRESS })}
          >
            <Plus aria-hidden className='size-4' />
            {t('addresses.newTitle')}
          </Button>
        )}
      </div>

      {addresses.length === 0 && (
        <p className='surface muted m-0 mt-8 p-6 text-sm'>{t('addresses.empty')}</p>
      )}
      <ul className='m-0 mt-8 grid list-none gap-4 p-0 md:grid-cols-2'>
        {addresses.map((item) => (
          <li key={item.id} className='surface flex flex-col justify-between gap-4 p-6 text-sm'>
            <div>
              <p className='text-ink m-0 flex items-center gap-2 font-medium'>
                {item.label || item.fullName}
                {item.isDefault && (
                  <span className='bg-brand-soft text-brand rounded-full px-2 py-1 text-xs font-medium'>
                    {t('addresses.default')}
                  </span>
                )}
              </p>
              <p className='muted m-0 mt-2 leading-6 whitespace-pre-line'>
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
            <div className='border-line flex flex-wrap items-center gap-2 border-t pt-4'>
              <Button
                type='button'
                variant='outline'
                size='sm'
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
              {!item.isDefault && (
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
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
                variant='ghost'
                size='sm'
                className='text-danger hover:bg-danger-soft ml-auto'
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

      {editing && (
        <form onSubmit={onSubmit} className='surface mt-8 grid max-w-xl gap-4 p-6'>
          <h2 className='subsection-title m-0'>
            {editing.id ? t('addresses.editTitle') : t('addresses.newTitle')}
          </h2>
          <div className='grid gap-2'>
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
          <div className='grid gap-2'>
            <Label htmlFor='addr-name'>{t('checkout.fullName')}</Label>
            <Input id='addr-name' value={editing.fields.fullName} onChange={setField('fullName')} />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='addr-line1'>{t('checkout.address1')}</Label>
            <Input id='addr-line1' value={editing.fields.line1} onChange={setField('line1')} />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='addr-line2'>{t('checkout.address2')}</Label>
            <Input id='addr-line2' value={editing.fields.line2} onChange={setField('line2')} />
          </div>
          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='grid gap-2'>
              <Label htmlFor='addr-city'>{t('checkout.city')}</Label>
              <Input id='addr-city' value={editing.fields.city} onChange={setField('city')} />
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='addr-region'>{t('checkout.region')}</Label>
              <Input id='addr-region' value={editing.fields.region} onChange={setField('region')} />
            </div>
            <div className='grid gap-2'>
              <Label htmlFor='addr-postal'>{t('checkout.postalCode')}</Label>
              <Input
                id='addr-postal'
                value={editing.fields.postalCode}
                onChange={setField('postalCode')}
              />
            </div>
            <div className='grid gap-2'>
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
              {t('common.cancel')}
            </Button>
          </div>
        </form>
      )}
      {error && <p className='text-danger mt-3 text-sm'>{error}</p>}

      <p className='mt-8 text-sm'>
        <Link to='/account' className='text-link'>
          {t('addresses.back')}
        </Link>
      </p>
    </section>
  )
}
