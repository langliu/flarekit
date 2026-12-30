import { and, desc, eq } from 'void/db'
import { db } from 'void/db'

import { address } from '#/db/schema'
import type { AddressFields } from '#/lib/address'

export async function saveUserAddress(
  userId: string,
  fields: AddressFields,
  options: { id?: string; label?: string; isDefault?: boolean },
) {
  const now = new Date().toISOString()
  const existing = await db.select().from(address).where(eq(address.userId, userId))
  const makeDefault = options.isDefault === true || existing.length === 0
  if (makeDefault && existing.some((row) => row.isDefault)) {
    await db
      .update(address)
      .set({ isDefault: false })
      .where(and(eq(address.userId, userId), eq(address.isDefault, true)))
  }
  const target = options.id ? existing.find((row) => row.id === options.id) : undefined
  if (options.id && !target) throw new Error('Address not found.')
  if (target) {
    await db
      .update(address)
      .set({
        label: options.label ?? target.label,
        ...fields,
        isDefault: makeDefault ? true : target.isDefault,
      })
      .where(eq(address.id, target.id))
    return target.id
  }
  const id = crypto.randomUUID()
  await db.insert(address).values({
    id,
    userId,
    label: options.label ?? '',
    ...fields,
    isDefault: makeDefault,
    createdAt: now,
  })
  return id
}

export async function listUserAddresses(userId: string) {
  return db
    .select()
    .from(address)
    .where(eq(address.userId, userId))
    .orderBy(desc(address.isDefault), desc(address.createdAt))
}
