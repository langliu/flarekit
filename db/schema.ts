import { integer, sqliteTable, text } from 'void/schema-d1'

// Better Auth tables. Property names are Better Auth field names (the adapter
// looks columns up by property name); only the SQL column names are snake_case.

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
  image: text('image'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  // admin plugin
  role: text('role'),
  banned: integer('banned', { mode: 'boolean' }).notNull().default(false),
  banReason: text('ban_reason'),
  banExpires: text('ban_expires'),
})

export const session = sqliteTable('session', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  token: text('token').notNull().unique(),
  expiresAt: text('expires_at').notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  impersonatedBy: text('impersonated_by'), // admin plugin
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const account = sqliteTable('account', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: text('access_token_expires_at'),
  refreshTokenExpiresAt: text('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const verification = sqliteTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: text('expires_at').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

// Catalog. Prices are integer USD cents (display currency conversion comes later).
// Copy lives in en/zh columns because the shop only ships those two locales.

export const category = sqliteTable('category', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameEn: text('name_en').notNull(),
  nameZh: text('name_zh').notNull(),
  position: integer('position').notNull().default(0),
})

export const product = sqliteTable('product', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  categoryId: text('category_id')
    .notNull()
    .references(() => category.id),
  status: text('status', { enum: ['draft', 'active'] })
    .notNull()
    .default('draft'),
  featured: integer('featured', { mode: 'boolean' }).notNull().default(false),
  priceCents: integer('price_cents').notNull(),
  compareAtCents: integer('compare_at_cents'),
  nameEn: text('name_en').notNull(),
  nameZh: text('name_zh').notNull(),
  descriptionEn: text('description_en').notNull(),
  descriptionZh: text('description_zh').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const productImage = sqliteTable('product_image', {
  id: text('id').primaryKey(),
  productId: text('product_id')
    .notNull()
    .references(() => product.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  alt: text('alt').notNull().default(''),
  position: integer('position').notNull().default(0),
})

export const productVariant = sqliteTable('product_variant', {
  id: text('id').primaryKey(),
  productId: text('product_id')
    .notNull()
    .references(() => product.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  sku: text('sku').notNull().unique(),
  priceCents: integer('price_cents'),
  stock: integer('stock').notNull().default(0),
  position: integer('position').notNull().default(0),
})

export const order = sqliteTable('order', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
  email: text('email'),
  status: text('status', {
    enum: ['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'failed'],
  })
    .notNull()
    .default('pending'),
  currency: text('currency').notNull().default('USD'),
  subtotalCents: integer('subtotal_cents').notNull(),
  discountCents: integer('discount_cents').notNull().default(0),
  couponCode: text('coupon_code'),
  totalCents: integer('total_cents').notNull(),
  paypalOrderId: text('paypal_order_id').unique(),
  paypalCaptureId: text('paypal_capture_id'),
  shippingAddress: text('shipping_address'),
  createdAt: text('created_at').notNull(),
  paidAt: text('paid_at'),
})

export const orderItem = sqliteTable('order_item', {
  id: text('id').primaryKey(),
  orderId: text('order_id')
    .notNull()
    .references(() => order.id, { onDelete: 'cascade' }),
  variantId: text('variant_id').references(() => productVariant.id, { onDelete: 'set null' }),
  productName: text('product_name').notNull(),
  productSlug: text('product_slug').notNull(),
  variantName: text('variant_name').notNull(),
  sku: text('sku').notNull(),
  unitPriceCents: integer('unit_price_cents').notNull(),
  quantity: integer('quantity').notNull(),
  lineTotalCents: integer('line_total_cents').notNull(),
})

export const coupon = sqliteTable('coupon', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  type: text('type', { enum: ['percent', 'fixed'] }).notNull(),
  // percent: 1-100; fixed: USD cents
  value: integer('value').notNull(),
  minSubtotalCents: integer('min_subtotal_cents').notNull().default(0),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  expiresAt: text('expires_at'),
  createdAt: text('created_at').notNull(),
})

export const page = sqliteTable('page', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titleEn: text('title_en').notNull(),
  titleZh: text('title_zh').notNull(),
  bodyEn: text('body_en').notNull(),
  bodyZh: text('body_zh').notNull(),
  published: integer('published', { mode: 'boolean' }).notNull().default(false),
  updatedAt: text('updated_at').notNull(),
})

export const setting = sqliteTable('setting', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
})
