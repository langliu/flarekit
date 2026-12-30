import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { cartItemsSchema } from '#/lib/cart'
import { resolveCart } from '#/lib/cart-server'
import { applyCouponRule } from '#/lib/coupon-server'
import { getServerPrefs } from '#/lib/prefs-server'
import { withSession } from '#/lib/session'

export const applyCoupon = createServerFn({ method: 'GET' })
  .middleware([withSession])
  .validator(z.object({ items: cartItemsSchema, code: z.string().trim().min(1).max(50) }))
  .handler(async ({ data, context }) => {
    const prefs = await getServerPrefs()
    const summary = await resolveCart(data.items, prefs)
    if (summary.lines.length === 0) throw new Error('Your cart is empty.')
    const applied = await applyCouponRule(
      data.code,
      summary.subtotalBaseCents,
      summary.subtotalCents,
      prefs,
      context.session?.user.id,
    )
    return {
      code: applied.code,
      subtotalCents: summary.subtotalCents,
      discountCents: applied.discountCents,
      totalCents: summary.subtotalCents - applied.discountCents,
      currency: summary.currency,
    }
  })
