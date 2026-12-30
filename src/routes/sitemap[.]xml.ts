import { createFileRoute } from '@tanstack/react-router'
import { eq } from 'void/db'
import { db } from 'void/db'

import { page, product } from '#/db/schema'

const escapeXml = (value: string) => value.replace(/[<>&'"]/g, (char) => `&#${char.charCodeAt(0)};`)

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin
        const [products, pages] = await Promise.all([
          db
            .select({ slug: product.slug, updatedAt: product.updatedAt })
            .from(product)
            .where(eq(product.status, 'active')),
          db
            .select({ slug: page.slug, updatedAt: page.updatedAt })
            .from(page)
            .where(eq(page.published, true)),
        ])
        const entries = [
          { loc: `${origin}/`, lastmod: undefined },
          { loc: `${origin}/products`, lastmod: undefined },
          ...products.map((row) => ({
            loc: `${origin}/products/${row.slug}`,
            lastmod: row.updatedAt,
          })),
          ...pages.map((row) => ({ loc: `${origin}/pages/${row.slug}`, lastmod: row.updatedAt })),
        ]
        const xml = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...entries.map(
            (entry) =>
              `  <url><loc>${escapeXml(entry.loc)}</loc>${
                entry.lastmod ? `<lastmod>${escapeXml(entry.lastmod)}</lastmod>` : ''
              }</url>`,
          ),
          '</urlset>',
          '',
        ].join('\n')
        return new Response(xml, {
          headers: { 'Content-Type': 'application/xml; charset=utf-8' },
        })
      },
    },
  },
})
