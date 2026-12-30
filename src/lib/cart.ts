import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { resolveCart } from '#/lib/cart-server'
import { MAX_CART_QUANTITY } from '#/lib/cart-types'
import { getServerPrefs } from '#/lib/prefs-server'

export const cartItemsSchema = z
  .array(
    z.object({
      variantId: z.string().min(1).max(100),
      quantity: z.number().int().min(1).max(MAX_CART_QUANTITY),
    }),
  )
  .max(50)

export const fetchCart = createServerFn({ method: 'GET' })
  .validator(z.object({ items: cartItemsSchema }))
  .handler(async ({ data }) => resolveCart(data.items, await getServerPrefs()))
