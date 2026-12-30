import { createServerFn } from '@tanstack/react-start'
import { and, eq } from 'void/db'
import { db } from 'void/db'
import { z } from 'zod'

import { address } from '#/db/schema'
import { addressFieldsSchema } from '#/lib/address'
import { listUserAddresses, saveUserAddress } from '#/lib/address-server'
import { requireUser, withSession } from '#/lib/session'

export const fetchAddresses = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .handler(async ({ context }) => {
    const session = requireUser(context.session)
    return listUserAddresses(session.user.id)
  })

export const saveAddress = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(
    addressFieldsSchema.extend({
      id: z.string().min(1).optional(),
      label: z.string().trim().max(60).default(''),
      isDefault: z.boolean().default(false),
    }),
  )
  .handler(async ({ data, context }) => {
    const session = requireUser(context.session)
    const { id, label, isDefault, ...fields } = data
    return { id: await saveUserAddress(session.user.id, fields, { id, label, isDefault }) }
  })

export const deleteAddress = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const session = requireUser(context.session)
    const [target] = await db
      .select()
      .from(address)
      .where(and(eq(address.id, data.id), eq(address.userId, session.user.id)))
      .limit(1)
    if (!target) throw new Error('Address not found.')
    await db.delete(address).where(eq(address.id, target.id))
    if (target.isDefault) {
      const [next] = await listUserAddresses(session.user.id)
      if (next) {
        await db.update(address).set({ isDefault: true }).where(eq(address.id, next.id))
      }
    }
    return { id: target.id }
  })

export const setDefaultAddress = createServerFn({ method: 'POST' })
  .middleware([withSession])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const session = requireUser(context.session)
    const [target] = await db
      .select()
      .from(address)
      .where(and(eq(address.id, data.id), eq(address.userId, session.user.id)))
      .limit(1)
    if (!target) throw new Error('Address not found.')
    await db.update(address).set({ isDefault: false }).where(eq(address.userId, session.user.id))
    await db.update(address).set({ isDefault: true }).where(eq(address.id, target.id))
    return { id: target.id }
  })
