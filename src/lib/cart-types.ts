export const MAX_CART_QUANTITY = 99

export type CartItem = { variantId: string; quantity: number }

export type CartLine = {
  variantId: string
  productName: string
  productSlug: string
  variantName: string
  sku: string
  unitPriceCents: number
  quantity: number
  stock: number
  lineTotalCents: number
  imageUrl: string | null
}

export type CartSummary = {
  lines: CartLine[]
  subtotalCents: number
  itemCount: number
}
