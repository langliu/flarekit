import { defineSeed } from 'void/seed'

type SeedProduct = {
  slug: string
  categoryId: string
  featured?: boolean
  status?: 'draft' | 'active'
  priceCents: number
  compareAtCents?: number
  nameEn: string
  nameZh: string
  descriptionEn: string
  descriptionZh: string
  variants: { name: string; sku: string; stock: number; priceCents?: number }[]
}

const categories = [
  { id: 'cat-apparel', slug: 'apparel', nameEn: 'Apparel', nameZh: '服饰', position: 0 },
  { id: 'cat-home', slug: 'home', nameEn: 'Home & Living', nameZh: '家居生活', position: 1 },
  {
    id: 'cat-accessories',
    slug: 'accessories',
    nameEn: 'Accessories',
    nameZh: '配饰',
    position: 2,
  },
]

const products: SeedProduct[] = [
  {
    slug: 'harbor-linen-shirt',
    categoryId: 'cat-apparel',
    featured: true,
    priceCents: 7800,
    compareAtCents: 9200,
    nameEn: 'Harbor Linen Shirt',
    nameZh: '港湾亚麻衬衫',
    descriptionEn:
      'A breathable 100% linen shirt cut for warm days. Pre-washed for softness, with a relaxed collar and natural shell buttons.',
    descriptionZh:
      '透气纯亚麻衬衫，适合温暖天气穿着。经预洗处理更加柔软，宽松领口搭配天然贝壳纽扣。',
    variants: [
      { name: 'S', sku: 'SHIRT-LINEN-S', stock: 12 },
      { name: 'M', sku: 'SHIRT-LINEN-M', stock: 8 },
      { name: 'L', sku: 'SHIRT-LINEN-L', stock: 5 },
    ],
  },
  {
    slug: 'drift-cotton-tee',
    categoryId: 'cat-apparel',
    priceCents: 3200,
    nameEn: 'Drift Cotton Tee',
    nameZh: '漂流纯棉T恤',
    descriptionEn:
      'Heavyweight organic cotton tee with a clean neckline that holds its shape wash after wash.',
    descriptionZh: '重磅有机棉T恤，领口挺括，多次水洗不易变形。',
    variants: [
      { name: 'S', sku: 'TEE-DRIFT-S', stock: 20 },
      { name: 'M', sku: 'TEE-DRIFT-M', stock: 18 },
      { name: 'L', sku: 'TEE-DRIFT-L', stock: 10 },
      { name: 'XL', sku: 'TEE-DRIFT-XL', stock: 4 },
    ],
  },
  {
    slug: 'tide-ceramic-mug',
    categoryId: 'cat-home',
    featured: true,
    priceCents: 2400,
    nameEn: 'Tide Ceramic Mug',
    nameZh: '潮汐陶瓷杯',
    descriptionEn:
      'Hand-glazed stoneware mug, 350 ml. Dishwasher and microwave safe. Each glaze pattern is slightly unique.',
    descriptionZh: '手工釉面粗陶杯，350 毫升，可用洗碗机和微波炉，每只釉色略有不同。',
    variants: [
      { name: 'Natural', sku: 'MUG-TIDE-NAT', stock: 30 },
      { name: 'Slate', sku: 'MUG-TIDE-SLATE', stock: 0 },
    ],
  },
  {
    slug: 'cove-linen-throw',
    categoryId: 'cat-home',
    featured: true,
    priceCents: 9600,
    compareAtCents: 12000,
    nameEn: 'Cove Linen Throw',
    nameZh: '海湾亚麻毯',
    descriptionEn:
      'Washed linen throw with hand-stitched edges. Softens with every use and layers well on a sofa or bed.',
    descriptionZh: '水洗亚麻盖毯，手缝滚边，越用越柔软，适合沙发或床尾。',
    variants: [{ name: '140 × 200 cm', sku: 'THROW-COVE-STD', stock: 7 }],
  },
  {
    slug: 'salt-canvas-tote',
    categoryId: 'cat-accessories',
    priceCents: 4800,
    nameEn: 'Salt Canvas Tote',
    nameZh: '盐系帆布托特包',
    descriptionEn:
      'Sturdy 16 oz canvas tote with an inner pocket and reinforced straps, made for daily errands.',
    descriptionZh: '厚实 16 盎司帆布托特包，内置口袋与加固提手，适合日常出行。',
    variants: [
      { name: 'Natural', sku: 'TOTE-SALT-NAT', stock: 15 },
      { name: 'Black', sku: 'TOTE-SALT-BLK', stock: 9 },
    ],
  },
  {
    slug: 'anchor-brass-keyring',
    categoryId: 'cat-accessories',
    priceCents: 1800,
    nameEn: 'Anchor Brass Keyring',
    nameZh: '船锚黄铜钥匙扣',
    descriptionEn: 'Solid brass anchor charm on a split ring. Develops a warm patina over time.',
    descriptionZh: '实心黄铜船锚吊坠搭配钥匙圈，日久会形成温润包浆。',
    variants: [{ name: 'One size', sku: 'KEY-ANCHOR-STD', stock: 40 }],
  },
  {
    slug: 'sample-draft',
    categoryId: 'cat-home',
    status: 'draft',
    priceCents: 1000,
    nameEn: 'Sample Draft',
    nameZh: '示例草稿',
    descriptionEn: 'Draft product that never shows up in the storefront.',
    descriptionZh: '草稿商品，不会出现在前台。',
    variants: [{ name: 'One size', sku: 'DRAFT-SAMPLE', stock: 1 }],
  },
]

export default defineSeed<typeof import('#/db/schema')>(async ({ db, schema }) => {
  const now = new Date().toISOString()

  await db.insert(schema.category).values(categories)

  for (const item of products) {
    const productId = crypto.randomUUID()
    await db.insert(schema.product).values({
      id: productId,
      slug: item.slug,
      categoryId: item.categoryId,
      status: item.status ?? 'active',
      featured: item.featured ?? false,
      priceCents: item.priceCents,
      compareAtCents: item.compareAtCents ?? null,
      nameEn: item.nameEn,
      nameZh: item.nameZh,
      descriptionEn: item.descriptionEn,
      descriptionZh: item.descriptionZh,
      createdAt: now,
      updatedAt: now,
    })

    await db.insert(schema.productImage).values(
      [1, 2].map((n) => ({
        id: crypto.randomUUID(),
        productId,
        url: `https://picsum.photos/seed/${item.slug}-${n}/800/800`,
        alt: item.nameEn,
        position: n - 1,
      })),
    )

    await db.insert(schema.productVariant).values(
      item.variants.map((variant, index) => ({
        id: crypto.randomUUID(),
        productId,
        name: variant.name,
        sku: variant.sku,
        priceCents: variant.priceCents ?? null,
        stock: variant.stock,
        position: index,
      })),
    )
  }
})
