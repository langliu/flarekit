import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { cartItemsSchema } from './cart'
import { resolveCart } from './cart-server'
import { applyCouponRule } from './coupon-server'
import { getServerPrefs } from './prefs-server'

export const applyCoupon = createServerFn({ method: 'GET' })
  .validator(z.object({ items: cartItemsSchema, code: z.string().trim().min(1).max(50) }))
  .handler(async ({ data }) => {
    const prefs = await getServerPrefs()
    const summary = await resolveCart(data.items, prefs)
    if (summary.lines.length === 0) throw new Error('Your cart is empty.')
    const applied = await applyCouponRule(
      data.code,
      summary.subtotalBaseCents,
      summary.subtotalCents,
      prefs,
    )
    return {
      code: applied.code,
      subtotalCents: summary.subtotalCents,
      discountCents: applied.discountCents,
      totalCents: summary.subtotalCents - applied.discountCents,
      currency: summary.currency,
    }
  })
