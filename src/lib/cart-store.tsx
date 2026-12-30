import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react'

import { MAX_CART_QUANTITY, type CartItem } from '#/lib/cart-types'

const STORAGE_KEY = 'flarekit-cart'
const EMPTY: CartItem[] = []

let items = EMPTY
let initialized = false
const listeners = new Set<() => void>()

function clampQuantity(quantity: number) {
  return Math.min(MAX_CART_QUANTITY, Math.max(1, Math.trunc(quantity)))
}

function readStoredItems(): CartItem[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(
        (item): item is CartItem =>
          typeof item?.variantId === 'string' &&
          Number.isInteger(item?.quantity) &&
          item.quantity > 0,
      )
      .map((item) => ({ variantId: item.variantId, quantity: clampQuantity(item.quantity) }))
  } catch {
    return []
  }
}

function writeStoredItems(next: CartItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage unavailable (private mode): the cart still works, it just does not persist.
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback)
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return
    items = readStoredItems()
    callback()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(callback)
    window.removeEventListener('storage', onStorage)
  }
}

// The first client read loads localStorage; the server snapshot stays EMPTY so hydration matches.
function getSnapshot(): CartItem[] {
  if (!initialized) {
    items = readStoredItems()
    initialized = true
  }
  return items
}

function getServerSnapshot(): CartItem[] {
  return EMPTY
}

function update(updater: (current: CartItem[]) => CartItem[]) {
  items = updater(getSnapshot())
  writeStoredItems(items)
  for (const listener of listeners) listener()
}

const subscribeNoop = () => () => {}

type CartContextValue = {
  items: CartItem[]
  count: number
  loaded: boolean
  addItem: (variantId: string, quantity?: number) => void
  setQuantity: (variantId: string, quantity: number) => void
  removeItem: (variantId: string) => void
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  // False during SSR and hydration, true once the browser snapshot is live.
  const loaded = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  )

  const addItem = useCallback((variantId: string, quantity = 1) => {
    update((current) => {
      const existing = current.find((item) => item.variantId === variantId)
      if (!existing) return [...current, { variantId, quantity: clampQuantity(quantity) }]
      return current.map((item) =>
        item.variantId === variantId
          ? { ...item, quantity: clampQuantity(item.quantity + quantity) }
          : item,
      )
    })
  }, [])

  const setQuantity = useCallback((variantId: string, quantity: number) => {
    update((current) =>
      current.map((item) =>
        item.variantId === variantId ? { ...item, quantity: clampQuantity(quantity) } : item,
      ),
    )
  }, [])

  const removeItem = useCallback((variantId: string) => {
    update((current) => current.filter((item) => item.variantId !== variantId))
  }, [])

  const clear = useCallback(() => update(() => []), [])

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((total, item) => total + item.quantity, 0),
      loaded,
      addItem,
      setQuantity,
      removeItem,
      clear,
    }),
    [items, loaded, addItem, setQuantity, removeItem, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside <CartProvider>')
  return context
}
