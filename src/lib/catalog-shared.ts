export const PRODUCT_SORTS = ['newest', 'price-asc', 'price-desc', 'name'] as const
export type ProductSort = (typeof PRODUCT_SORTS)[number]
export const isProductSort = (value: string | undefined): value is ProductSort =>
  PRODUCT_SORTS.includes(value as ProductSort)
export const CATALOG_PAGE_SIZE = 12
