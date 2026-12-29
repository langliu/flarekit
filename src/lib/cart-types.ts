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
  currency: string
  // Amounts below are in `currency` minor units.
  subtotalCents: number
  // Base currency (USD cents) subtotal, used for coupons and reporting.
  subtotalBaseCents: number
  // Flat shipping fee in `currency` minor units for this cart.
  shippingCents: number
  // Shop tax percentage, so the browser can preview tax as coupons change.
  taxRatePercent: number
  itemCount: number
}
